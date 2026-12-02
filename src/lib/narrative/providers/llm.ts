/**
 * LLM providers (configured via env). Plain fetch – no SDK lock-in.
 *   LLM_PROVIDER=gemini|anthropic|openai|template   LLM_MODEL=...   GEMINI_API_KEY / ANTHROPIC_API_KEY / OPENAI_API_KEY
 *   LLM_TEMPERATURE (default 0.5, clamped 0.4–0.6)   LLM_TIMEOUT_MS (default 45000)
 *
 * Works the same on Vercel and on an own server (Oracle Cloud, VPS, your computer):
 *  - env values are cleaned (stray quotes, spaces and Windows "\r" line endings from a copied .env file are removed),
 *  - Gemini falls back to newer models when the configured one is retired / not available for the key,
 *  - Gemini "thinking" models get a small thinking budget so short replies are not empty,
 *  - errors carry the provider's own message (e.g. "API key not valid") or the network cause (e.g. ENETUNREACH).
 */

export interface LlmRequest {
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  maxTokens: number;
}

export interface LlmProvider {
  readonly id: string;
  readonly model: string;
  complete(req: LlmRequest): Promise<string>;
}

export interface LlmConfig {
  provider: 'gemini' | 'anthropic' | 'openai' | 'template';
  model: string;
  apiKey?: string;
  temperature: number;
  timeoutMs: number;
  baseUrl?: string;
}

/** Gemini models tried, in order, after the configured one (real, fast models first). */
export const GEMINI_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'];
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const PROVIDERS = ['gemini', 'anthropic', 'openai', 'template'] as const;

const BAD_MODEL_TTL_MS = 15 * 60_000;
const badGeminiModels = new Map<string, number>();
let preferredGeminiModel: string | null = null;

export function markGeminiModelBad(model: string) {
  badGeminiModels.set(model, Date.now() + BAD_MODEL_TTL_MS);
  if (preferredGeminiModel === model) preferredGeminiModel = null;
}

export function markGeminiModelGood(model: string) {
  badGeminiModels.delete(model);
  preferredGeminiModel = model;
}

/** Orders Gemini candidate models with known-working sticky model first and known-bad (404/unavailable) models skipped unless all failed. */
export function orderGeminiCandidates(requested: string): string[] {
  const now = Date.now();
  const base = [preferredGeminiModel, requested, ...GEMINI_FALLBACK_MODELS].filter((m): m is string => Boolean(m));
  const unique = [...new Set(base)];
  const fresh = unique.filter((m) => (badGeminiModels.get(m) ?? 0) <= now);
  return fresh.length ? fresh : unique;
}

/** Removes surrounding quotes, spaces and \r (Windows line endings) that break keys and model names on Linux servers. */
export function cleanEnv(v: string | undefined): string | undefined {
  if (v == null) return undefined;
  const s = v.replace(/\r/g, '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
  return s || undefined;
}

export function configFromEnv(env: Record<string, string | undefined> = process.env): LlmConfig {
  const geminiKey = cleanEnv(env.GEMINI_API_KEY) || cleanEnv(env.GOOGLE_API_KEY);
  const anthropicKey = cleanEnv(env.ANTHROPIC_API_KEY);
  const openaiKey = cleanEnv(env.OPENAI_API_KEY);
  const requested = cleanEnv(env.LLM_PROVIDER)?.toLowerCase();
  const auto: LlmConfig['provider'] = geminiKey ? 'gemini' : anthropicKey ? 'anthropic' : openaiKey ? 'openai' : 'template';
  // Unknown / empty LLM_PROVIDER → pick from whichever key is set (an empty "LLM_PROVIDER=" line used to switch AI off).
  const provider = (requested && (PROVIDERS as readonly string[]).includes(requested) ? requested : auto) as LlmConfig['provider'];
  const t = Number(cleanEnv(env.LLM_TEMPERATURE) ?? 0.5);
  const timeout = Number(cleanEnv(env.LLM_TIMEOUT_MS) ?? 24000);
  return {
    provider,
    model: cleanEnv(env.LLM_MODEL) || (provider === 'gemini' ? DEFAULT_GEMINI_MODEL : ''),
    apiKey: provider === 'gemini' ? geminiKey : provider === 'anthropic' ? anthropicKey : provider === 'openai' ? openaiKey : undefined,
    temperature: Math.min(0.6, Math.max(0.4, Number.isFinite(t) ? t : 0.5)),
    timeoutMs: Number.isFinite(timeout) && timeout >= 5000 ? timeout : 24000,
    baseUrl: cleanEnv(env.LLM_BASE_URL)?.replace(/\/+$/, '') || undefined,
  };
}

/** HTTP error from a provider, with its own explanation. */
export class LlmHttpError extends Error {
  constructor(public status: number, public apiMessage: string) {
    super(`LLM HTTP ${status}${apiMessage ? `: ${apiMessage}` : ''}`);
    this.name = 'LlmHttpError';
  }
}

/** Hides API keys that providers sometimes echo back. */
const maskKeys = (s: string) => s.replace(/(key=)[^&\s"]+/gi, '$1***').replace(/\b(AIza|sk-ant-|sk-)[A-Za-z0-9_-]{8,}/g, '$1***');

async function readApiMessage(res: Response): Promise<string> {
  try {
    const text = await res.text();
    try {
      const j = JSON.parse(text);
      const m = j?.error?.message ?? j?.error?.type ?? j?.message ?? '';
      return maskKeys(String(m)).slice(0, 240);
    } catch { return maskKeys(text).replace(/\s+/g, ' ').slice(0, 240); }
  } catch { return ''; }
}

/** "fetch failed" says nothing – show the real network reason (DNS, IPv6 route, firewall, TLS). */
function networkError(e: unknown, timeoutMs: number): Error {
  const err = e as Error & { cause?: { code?: string; message?: string } };
  if (err?.name === 'AbortError') return new Error(`LLM timeout after ${Math.round(timeoutMs / 1000)}s (no reply from the AI provider)`);
  const cause = err?.cause?.code || err?.cause?.message;
  return new Error(`LLM network error: ${err?.message ?? String(e)}${cause ? ` (${cause})` : ''} – check the server can reach the AI provider over HTTPS (DNS / IPv4 / firewall)`);
}

async function postJson(url: string, headers: Record<string, string>, body: unknown, timeoutMs: number, fetchImpl: typeof fetch) {
  const maxAttempts = 2;
  let last: Error = new Error('LLM HTTP 429');
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctrl.signal });
    } catch (e) {
      clearTimeout(timer);
      last = networkError(e, timeoutMs);
      if (attempt < maxAttempts) { await new Promise((r) => setTimeout(r, 350 * attempt)); continue; }
      throw last;
    }
    try {
      if ((res.status === 429 || res.status === 500 || res.status === 503) && attempt < maxAttempts) {
        const retryHdr = Number(res.headers.get('retry-after') ?? 0);
        const waitMs = Math.min(2000, retryHdr > 0 ? retryHdr * 1000 : 350 * attempt + Math.floor(Math.random() * 250));
        last = new LlmHttpError(res.status, await readApiMessage(res));
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      if (!res.ok) throw new LlmHttpError(res.status, await readApiMessage(res));
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }
  throw last;
}

export class AnthropicProvider implements LlmProvider {
  readonly id = 'anthropic';
  constructor(private cfg: LlmConfig, private fetchImpl: typeof fetch = fetch) {
    if (!cfg.apiKey) throw new Error('ANTHROPIC_API_KEY missing');
    if (!cfg.model) throw new Error('LLM_MODEL missing');
  }
  get model() { return this.cfg.model; }
  async complete(req: LlmRequest): Promise<string> {
    const json = await postJson(`${this.cfg.baseUrl || 'https://api.anthropic.com'}/v1/messages`,
      { 'x-api-key': this.cfg.apiKey!, 'anthropic-version': '2023-06-01' },
      { model: this.cfg.model, max_tokens: req.maxTokens, temperature: this.cfg.temperature, system: req.system, messages: req.messages },
      this.cfg.timeoutMs, this.fetchImpl);
    return (json.content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('\n').trim();
  }
}

export class OpenAIProvider implements LlmProvider {
  readonly id = 'openai';
  constructor(private cfg: LlmConfig, private fetchImpl: typeof fetch = fetch) {
    if (!cfg.apiKey) throw new Error('OPENAI_API_KEY missing');
    if (!cfg.model) throw new Error('LLM_MODEL missing');
  }
  get model() { return this.cfg.model; }
  async complete(req: LlmRequest): Promise<string> {
    const json = await postJson(`${this.cfg.baseUrl || 'https://api.openai.com'}/v1/chat/completions`,
      { authorization: `Bearer ${this.cfg.apiKey}` },
      { model: this.cfg.model, max_tokens: req.maxTokens, temperature: this.cfg.temperature, messages: [{ role: 'system', content: req.system }, ...req.messages] },
      this.cfg.timeoutMs, this.fetchImpl);
    return String(json.choices?.[0]?.message?.content ?? '').trim();
  }
}

/** Thinking settings per Gemini family: thinking tokens count against maxOutputTokens, so keep them small. */
function geminiThinking(model: string): Record<string, unknown> | undefined {
  if (/^gemini-2\.5-flash/.test(model)) return { thinkingBudget: 0 };
  if (/^gemini-2\.5-pro/.test(model)) return { thinkingBudget: 128 };
  if (/^gemini-(3|flash-latest)/.test(model)) return { thinkingLevel: 'low' };
  return undefined;
}

/** Model is retired, unknown, overloaded (429/503 after retries), or not offered to this key → try the next model. */
const isModelUnavailable = (e: unknown) => e instanceof LlmHttpError && (e.status === 404 || e.status === 429 || e.status === 503 || ((e.status === 400 || e.status === 403) && /model|not (found|supported|available)/i.test(e.apiMessage) && !/api key/i.test(e.apiMessage)));
const isThinkingRejected = (e: unknown) => e instanceof LlmHttpError && e.status === 400 && /thinking/i.test(e.apiMessage);

export class GeminiProvider implements LlmProvider {
  readonly id = 'gemini';
  private active: string;
  constructor(private cfg: LlmConfig, private fetchImpl: typeof fetch = fetch) {
    if (!cfg.apiKey) throw new Error('GEMINI_API_KEY missing');
    if (!cfg.model) throw new Error('LLM_MODEL missing');
    this.active = cfg.model;
  }
  /** The model that last answered (may be a fallback when the configured one is not available). */
  get model() { return this.active; }

  private async call(model: string, req: LlmRequest, thinking: boolean) {
    const url = `${this.cfg.baseUrl || 'https://generativelanguage.googleapis.com'}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${this.cfg.apiKey}`;
    const thinkingConfig = thinking ? geminiThinking(model) : undefined;
    // Thinking models need head-room: a tiny maxOutputTokens leaves nothing for the visible answer.
    const maxOutputTokens = Math.max(req.maxTokens, thinkingConfig ? 512 : 64);
    return postJson(url,
      {},
      {
        contents: req.messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        systemInstruction: req.system ? { parts: [{ text: req.system }] } : undefined,
        generationConfig: { temperature: this.cfg.temperature, maxOutputTokens, ...(thinkingConfig ? { thinkingConfig } : {}) },
      },
      this.cfg.timeoutMs, this.fetchImpl);
  }

  async complete(req: LlmRequest): Promise<string> {
    const models = orderGeminiCandidates(this.active || this.cfg.model);
    let lastErr: unknown;
    for (const model of models) {
      try {
        let json;
        try { json = await this.call(model, req, true); }
        catch (e) { if (isThinkingRejected(e)) json = await this.call(model, req, false); else throw e; }
        const cand = json.candidates?.[0];
        const text = (cand?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? '').join('\n').trim();
        if (!text) {
          const why = json.promptFeedback?.blockReason || cand?.finishReason || 'no text';
          throw new Error(`Gemini returned an empty reply (${why})`);
        }
        this.active = model;
        markGeminiModelGood(model);
        return text;
      } catch (e) {
        lastErr = e;
        if (isModelUnavailable(e)) {
          markGeminiModelBad(model);
          console.warn(`[llm] Gemini model "${model}" unavailable – trying the next one`);
          continue;
        }
        throw e;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error('No Gemini model is available for this API key');
  }
}

export function providerFromConfig(cfg: LlmConfig, fetchImpl?: typeof fetch): LlmProvider | null {
  if (cfg.provider === 'gemini') return new GeminiProvider(cfg, fetchImpl);
  if (cfg.provider === 'anthropic') return new AnthropicProvider(cfg, fetchImpl);
  if (cfg.provider === 'openai') return new OpenAIProvider(cfg, fetchImpl);
  return null; // template writer
}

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
  /** Secondary configured providers tried automatically if the primary hits quota/auth limits. */
  fallbacks?: Omit<LlmConfig, 'fallbacks'>[];
}

/** Gemini models tried, in order, after the configured one (real, fast models first). */
export const GEMINI_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'];
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const DEFAULT_ANTHROPIC_MODEL = 'claude-3-5-haiku-latest';
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';
const PROVIDERS = ['gemini', 'anthropic', 'openai', 'template'] as const;

const BAD_MODEL_TTL_MS = 15 * 60_000;
const QUOTA_COOLDOWN_MS = 90_000;
const badGeminiModels = new Map<string, number>();
const providerCooldowns = new Map<string, { until: number; error: LlmHttpError }>();
let preferredGeminiModel: string | null = null;

export function markGeminiModelBad(model: string) {
  badGeminiModels.set(model, Date.now() + BAD_MODEL_TTL_MS);
  if (preferredGeminiModel === model) preferredGeminiModel = null;
}

export function markGeminiModelGood(model: string) {
  badGeminiModels.delete(model);
  preferredGeminiModel = model;
}

export function clearLlmCooldowns() {
  badGeminiModels.clear();
  providerCooldowns.clear();
  preferredGeminiModel = null;
}

function cooldownKey(provider: string, apiKey?: string): string {
  return `${provider}:${(apiKey ?? '').slice(-8)}`;
}

export function getProviderCooldownError(provider: string, apiKey?: string): LlmHttpError | null {
  const entry = providerCooldowns.get(cooldownKey(provider, apiKey));
  if (!entry) return null;
  if (entry.until <= Date.now()) {
    providerCooldowns.delete(cooldownKey(provider, apiKey));
    return null;
  }
  return entry.error;
}

export function markProviderCooldown(provider: string, apiKey: string | undefined, error: LlmHttpError) {
  providerCooldowns.set(cooldownKey(provider, apiKey), { until: Date.now() + QUOTA_COOLDOWN_MS, error });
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

function defaultModelFor(provider: 'gemini' | 'anthropic' | 'openai' | 'template', env: Record<string, string | undefined>, isPrimary: boolean): string {
  const primaryModel = isPrimary ? cleanEnv(env.LLM_MODEL) : undefined;
  if (provider === 'gemini') return primaryModel || cleanEnv(env.GEMINI_MODEL) || DEFAULT_GEMINI_MODEL;
  if (provider === 'anthropic') return primaryModel || cleanEnv(env.ANTHROPIC_MODEL) || DEFAULT_ANTHROPIC_MODEL;
  if (provider === 'openai') return primaryModel || cleanEnv(env.OPENAI_MODEL) || DEFAULT_OPENAI_MODEL;
  return '';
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
  const temperature = Math.min(0.6, Math.max(0.4, Number.isFinite(t) ? t : 0.5));
  const timeoutMs = Number.isFinite(timeout) && timeout >= 5000 ? timeout : 24000;
  const baseUrl = cleanEnv(env.LLM_BASE_URL)?.replace(/\/+$/, '') || undefined;
  const keyFor = (p: 'gemini' | 'anthropic' | 'openai' | 'template') => (p === 'gemini' ? geminiKey : p === 'anthropic' ? anthropicKey : p === 'openai' ? openaiKey : undefined);

  const fallbacks: Omit<LlmConfig, 'fallbacks'>[] = [];
  if (provider !== 'template') {
    for (const alt of ['gemini', 'anthropic', 'openai'] as const) {
      const altKey = keyFor(alt);
      if (alt !== provider && altKey) {
        fallbacks.push({ provider: alt, model: defaultModelFor(alt, env, false), apiKey: altKey, temperature, timeoutMs });
      }
    }
  }

  return {
    provider,
    model: defaultModelFor(provider, env, true),
    apiKey: keyFor(provider),
    temperature,
    timeoutMs,
    baseUrl,
    ...(fallbacks.length ? { fallbacks } : {}),
  };
}

/** HTTP error from a provider, with its own explanation. */
export class LlmHttpError extends Error {
  constructor(public status: number, public apiMessage: string) {
    super(`LLM HTTP ${status}${apiMessage ? `: ${apiMessage}` : ''}`);
    this.name = 'LlmHttpError';
  }
}

const QUOTA_BILLING_RE = /exceeded your current quota|plan and billing|insufficient_quota|credit balance|limit:\s*0|billing/i;

/** Quota/billing exhaustion on a key/project where retrying the same provider or sibling models is futile. */
export const isHardQuotaOrBillingError = (e: unknown): e is LlmHttpError => e instanceof LlmHttpError
  && (e.status === 402 || (e.status === 429 && QUOTA_BILLING_RE.test(e.apiMessage)));

/** Fatal per-report provider failure (401/402/403/429) – stop hitting this provider for remaining sections. */
export const isProviderQuotaOrAuthError = (e: unknown): e is LlmHttpError => e instanceof LlmHttpError
  && (e.status === 401 || e.status === 402 || e.status === 403 || e.status === 429);

/** Human-friendly single-line summary safe to display in admin UI (strips third-party URLs and quota walls). */
export function summarizeLlmError(e: unknown): string {
  if (e instanceof LlmHttpError) {
    if (e.status === 429) {
      return isHardQuotaOrBillingError(e)
        ? 'AI provider quota limit reached – generated using the offline template writer.'
        : 'AI provider rate limit reached – generated using the offline template writer.';
    }
    if (e.status === 401 || e.status === 403) return 'AI provider authentication failed – generated using the offline template writer.';
    if (e.status === 402) return 'AI provider billing/credits required – generated using the offline template writer.';
    return `AI provider returned HTTP ${e.status} – generated using the offline template writer.`;
  }
  const msg = e instanceof Error ? e.message : String(e);
  if (/timeout|abort/i.test(msg)) return 'AI provider timed out – generated using the offline template writer.';
  return 'AI provider unavailable – generated using the offline template writer.';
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
      if (!res.ok) {
        const msg = await readApiMessage(res);
        const err = new LlmHttpError(res.status, msg);
        // Hard quota / billing limits will not clear in 500ms; fail immediately without retry delay.
        if (res.status === 429 && QUOTA_BILLING_RE.test(msg)) throw err;
        if ((res.status === 429 || res.status === 500 || res.status === 503) && attempt < maxAttempts) {
          const retryHdr = Number(res.headers.get('retry-after') ?? 0);
          const waitMs = Math.min(2000, retryHdr > 0 ? retryHdr * 1000 : 350 * attempt + Math.floor(Math.random() * 250));
          last = err;
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        throw err;
      }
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
    const cooled = getProviderCooldownError(this.id, this.cfg.apiKey);
    if (cooled) throw cooled;
    try {
      const json = await postJson(`${this.cfg.baseUrl || 'https://api.anthropic.com'}/v1/messages`,
        { 'x-api-key': this.cfg.apiKey!, 'anthropic-version': '2023-06-01' },
        { model: this.cfg.model, max_tokens: req.maxTokens, temperature: this.cfg.temperature, system: req.system, messages: req.messages },
        this.cfg.timeoutMs, this.fetchImpl);
      return (json.content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('\n').trim();
    } catch (e) {
      if (isProviderQuotaOrAuthError(e)) markProviderCooldown(this.id, this.cfg.apiKey, e);
      throw e;
    }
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
    const cooled = getProviderCooldownError(this.id, this.cfg.apiKey);
    if (cooled) throw cooled;
    try {
      const json = await postJson(`${this.cfg.baseUrl || 'https://api.openai.com'}/v1/chat/completions`,
        { authorization: `Bearer ${this.cfg.apiKey}` },
        { model: this.cfg.model, max_tokens: req.maxTokens, temperature: this.cfg.temperature, messages: [{ role: 'system', content: req.system }, ...req.messages] },
        this.cfg.timeoutMs, this.fetchImpl);
      return String(json.choices?.[0]?.message?.content ?? '').trim();
    } catch (e) {
      if (isProviderQuotaOrAuthError(e)) markProviderCooldown(this.id, this.cfg.apiKey, e);
      throw e;
    }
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
    const cooled = getProviderCooldownError(this.id, this.cfg.apiKey);
    if (cooled) throw cooled;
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
        if (isHardQuotaOrBillingError(e)) {
          markProviderCooldown(this.id, this.cfg.apiKey, e);
          throw e;
        }
        if (isModelUnavailable(e)) {
          markGeminiModelBad(model);
          console.warn(`[llm] Gemini model "${model}" unavailable – trying the next one`);
          continue;
        }
        if (isProviderQuotaOrAuthError(e)) markProviderCooldown(this.id, this.cfg.apiKey, e);
        throw e;
      }
    }
    if (isProviderQuotaOrAuthError(lastErr)) markProviderCooldown(this.id, this.cfg.apiKey, lastErr);
    throw lastErr instanceof Error ? lastErr : new Error('No Gemini model is available for this API key');
  }
}

class FallbackLlmProvider implements LlmProvider {
  private activeIdx = 0;
  constructor(private providers: LlmProvider[]) {}
  get id() { return this.providers[this.activeIdx]?.id ?? 'template'; }
  get model() { return this.providers[this.activeIdx]?.model ?? 'template'; }
  async complete(req: LlmRequest): Promise<string> {
    let lastErr: unknown;
    for (let i = this.activeIdx; i < this.providers.length; i++) {
      const p = this.providers[i];
      try {
        const text = await p.complete(req);
        this.activeIdx = i;
        return text;
      } catch (e) {
        lastErr = e;
        if (i + 1 < this.providers.length) {
          console.warn(`[llm] Provider "${p.id}" failed (${summarizeLlmError(e)}) – switching to "${this.providers[i + 1].id}"`);
          this.activeIdx = i + 1;
          continue;
        }
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error('All configured AI providers failed');
  }
}

function buildSingleProvider(cfg: Omit<LlmConfig, 'fallbacks'>, fetchImpl?: typeof fetch): LlmProvider | null {
  if (cfg.provider === 'gemini') return new GeminiProvider(cfg, fetchImpl);
  if (cfg.provider === 'anthropic') return new AnthropicProvider(cfg, fetchImpl);
  if (cfg.provider === 'openai') return new OpenAIProvider(cfg, fetchImpl);
  return null;
}

export function providerFromConfig(cfg: LlmConfig, fetchImpl?: typeof fetch): LlmProvider | null {
  const primary = buildSingleProvider(cfg, fetchImpl);
  if (!primary) return null; // template writer
  const extras = (cfg.fallbacks ?? [])
    .map((f) => buildSingleProvider(f, fetchImpl))
    .filter((p): p is LlmProvider => Boolean(p));
  return extras.length ? new FallbackLlmProvider([primary, ...extras]) : primary;
}

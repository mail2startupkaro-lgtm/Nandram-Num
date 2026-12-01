/**
 * Telegram Bot API helper for automated report PDF delivery (client + admin forwarding)
 * and deep-link user account pairing (`https://t.me/<Bot>?start=<signedToken>`).
 */
import crypto from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { getSetting, type TelegramSettings } from '@/lib/admin/settings';
import { getDb, type Db } from '@/lib/db/client';
import { users } from '@/lib/db/schema';

export interface TelegramSendResult {
  ok: boolean;
  messageId?: number;
  error?: string;
}

const ensured = new WeakMap<object, Promise<void>>();
const TELEGRAM_DDL = [
  'ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "telegram_chat_id" varchar(40)',
  'ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "telegram_username" varchar(80)',
];

/** Safely adds Telegram columns on first use if `db:migrate` has not yet run. */
export function ensureTelegramColumns(db: Db = getDb()): Promise<void> {
  let p = ensured.get(db);
  if (!p) {
    p = (async () => {
      const [{ n }] = (
        await db.execute(
          sql`select count(*)::int as n from information_schema.columns where table_name = 'users' and column_name = 'telegram_chat_id'`,
        )
      ).rows as { n: number }[];
      if (n > 0) return;
      for (const q of TELEGRAM_DDL) await db.execute(sql.raw(q));
    })().catch((e) => {
      ensured.delete(db);
      console.warn('[telegram] could not add telegram columns:', e instanceof Error ? e.message : e);
    });
    ensured.set(db, p);
  }
  return p;
}

function secretKey(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.ENCRYPTION_KEY ||
    process.env.TELEGRAM_BOT_TOKEN ||
    'dev-telegram-link-secret'
  );
}

/** Signs a <= 64 char deep-link `start` payload (`[A-Za-z0-9_-]`) bound to a `userId`. */
export function signTelegramStartToken(userId: string): string {
  const cleanId = userId.trim();
  const h = crypto.createHmac('sha256', secretKey()).update(`tg-link:${cleanId}`).digest('base64url').slice(0, 20);
  if (/^[A-Za-z0-9_-]{1,36}$/.test(cleanId)) return `u_${cleanId}_${h}`;
  const b64 = Buffer.from(cleanId, 'utf8').toString('base64url');
  return `b_${b64}_${h.slice(0, 14)}`;
}

/** Verifies a Telegram `/start` payload and returns the `userId`, or `null` if invalid/tampered. */
export function verifyTelegramStartToken(payload: string): string | null {
  const s = payload.trim();
  if (!s || s.length > 64) return null;
  const last = s.lastIndexOf('_');
  if (last <= 2) return null;
  const prefixAndId = s.slice(0, last);
  const sig = s.slice(last + 1);
  let userId: string;
  if (prefixAndId.startsWith('u_')) {
    userId = prefixAndId.slice(2);
  } else if (prefixAndId.startsWith('b_')) {
    try {
      userId = Buffer.from(prefixAndId.slice(2), 'base64url').toString('utf8');
    } catch {
      return null;
    }
  } else {
    return null;
  }
  if (!userId) return null;
  const expected = signTelegramStartToken(userId);
  const expectedSig = expected.slice(expected.lastIndexOf('_') + 1);
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return userId;
}

export function buildTelegramDeepLink(botUsername: string, startToken?: string): string | null {
  const handle = botUsername.trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\//i, '');
  if (!handle) return null;
  return startToken ? `https://t.me/${handle}?start=${encodeURIComponent(startToken)}` : `https://t.me/${handle}`;
}

/** Resolves live Telegram configuration from Admin settings with environment-variable fallbacks. */
export async function resolveTelegramConfig(db?: Db): Promise<TelegramSettings> {
  const fallback: TelegramSettings = {
    enabled: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    botToken: (process.env.TELEGRAM_BOT_TOKEN || '').trim(),
    botUsername: (process.env.TELEGRAM_BOT_USERNAME || '').replace(/^@/, '').trim(),
    adminChatId: (process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim(),
    webhookSecret: (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim(),
    notifyClient: true,
    notifyAdmin: true,
  };
  try {
    const saved = await getSetting('telegram', db);
    const botToken = (saved.botToken || fallback.botToken).trim();
    return {
      enabled: Boolean((saved.enabled || Boolean(fallback.botToken)) && botToken),
      botToken,
      botUsername: (saved.botUsername || fallback.botUsername).replace(/^@/, '').trim(),
      adminChatId: (saved.adminChatId || fallback.adminChatId).trim(),
      webhookSecret: (saved.webhookSecret || fallback.webhookSecret).trim(),
      notifyClient: saved.notifyClient ?? true,
      notifyAdmin: saved.notifyAdmin ?? true,
    };
  } catch {
    return fallback;
  }
}

export async function linkUserTelegramChat(
  opts: { userId: string; chatId: string; username?: string | null; db?: Db },
): Promise<boolean> {
  const db = opts.db ?? getDb();
  await ensureTelegramColumns(db);
  const [row] = await db
    .update(users)
    .set({
      telegramChatId: String(opts.chatId).trim(),
      telegramUsername: opts.username ? String(opts.username).replace(/^@/, '').slice(0, 80) : null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, opts.userId))
    .returning({ id: users.id });
  return !!row;
}

export async function unlinkUserTelegramChat(userId: string, db: Db = getDb()): Promise<boolean> {
  await ensureTelegramColumns(db);
  const [row] = await db
    .update(users)
    .set({ telegramChatId: null, telegramUsername: null, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning({ id: users.id });
  return !!row;
}

async function callTelegramJson<T = unknown>(
  token: string,
  method: string,
  body: Record<string, unknown>,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; result?: T; description?: string }> {
  const res = await fetchImpl(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T; description?: string };
  return { ok: Boolean(res.ok && data.ok), result: data.result, description: data.description };
}

export async function sendTelegramMessage(opts: {
  token: string;
  chatId: string;
  text: string;
  parseMode?: 'HTML' | 'MarkdownV2';
  disableWebPagePreview?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<TelegramSendResult> {
  const token = opts.token.trim();
  const chatId = opts.chatId.trim();
  if (!token || !chatId) return { ok: false, error: 'Missing Telegram token or chat_id' };
  const res = await callTelegramJson<{ message_id?: number }>(
    token,
    'sendMessage',
    {
      chat_id: chatId,
      text: opts.text.slice(0, 4096),
      ...(opts.parseMode ? { parse_mode: opts.parseMode } : {}),
      ...(opts.disableWebPagePreview ? { disable_web_page_preview: true } : {}),
    },
    opts.fetchImpl,
  );
  return res.ok ? { ok: true, messageId: res.result?.message_id } : { ok: false, error: res.description || 'Telegram sendMessage failed' };
}

export async function sendTelegramDocument(opts: {
  token: string;
  chatId: string;
  pdf: Uint8Array;
  fileName: string;
  caption?: string;
  fetchImpl?: typeof fetch;
}): Promise<TelegramSendResult> {
  const token = opts.token.trim();
  const chatId = opts.chatId.trim();
  if (!token || !chatId) return { ok: false, error: 'Missing Telegram token or chat_id' };
  const safeName = (opts.fileName || 'report.pdf').replace(/[^A-Za-z0-9._-]/g, '_');
  const form = new FormData();
  form.set('chat_id', chatId);
  if (opts.caption) form.set('caption', opts.caption.slice(0, 1024));
  const copy = new Uint8Array(opts.pdf.byteLength);
  copy.set(opts.pdf);
  form.set('document', new Blob([copy], { type: 'application/pdf' }), safeName.endsWith('.pdf') ? safeName : `${safeName}.pdf`);

  const fetchImpl = opts.fetchImpl ?? fetch;
  const res = await fetchImpl(`https://api.telegram.org/bot${token}/sendDocument`, { method: 'POST', body: form });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: { message_id?: number }; description?: string };
  if (!res.ok || !data.ok) {
    return { ok: false, error: data.description || `Telegram sendDocument HTTP ${res.status}` };
  }
  return { ok: true, messageId: data.result?.message_id };
}

export async function getTelegramBotInfo(token: string, fetchImpl: typeof fetch = fetch) {
  return callTelegramJson<{ id: number; username?: string; first_name?: string }>(token.trim(), 'getMe', {}, fetchImpl);
}

export async function setTelegramWebhook(
  opts: { token: string; url: string; secretToken?: string; fetchImpl?: typeof fetch },
) {
  return callTelegramJson<boolean>(
    opts.token.trim(),
    'setWebhook',
    {
      url: opts.url,
      allowed_updates: ['message'],
      ...(opts.secretToken ? { secret_token: opts.secretToken } : {}),
    },
    opts.fetchImpl,
  );
}

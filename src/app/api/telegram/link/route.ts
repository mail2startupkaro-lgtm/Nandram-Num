import { eq } from 'drizzle-orm';
import { getDb } from '@/lib/db/client';
import { users } from '@/lib/db/schema';
import { json, withUser } from '@/lib/server/http';
import {
  buildTelegramDeepLink,
  ensureTelegramColumns,
  resolveTelegramConfig,
  signTelegramStartToken,
  unlinkUserTelegramChat,
} from '@/lib/telegram/bot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/telegram/link – connection status + deep link to connect client's Telegram chat. */
export const GET = withUser(async (_req, user) => {
  const db = getDb();
  await ensureTelegramColumns(db);
  const [cfg, [row]] = await Promise.all([
    resolveTelegramConfig(db),
    db
      .select({ telegramChatId: users.telegramChatId, telegramUsername: users.telegramUsername })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1),
  ]);
  const token = signTelegramStartToken(user.id);
  const connectUrl = cfg.enabled && cfg.botUsername ? buildTelegramDeepLink(cfg.botUsername, token) : null;
  return json({
    enabled: cfg.enabled && Boolean(cfg.botUsername),
    connected: Boolean(row?.telegramChatId),
    telegramUsername: row?.telegramUsername ?? null,
    botUsername: cfg.botUsername || null,
    connectUrl,
  });
});

/** DELETE /api/telegram/link – disconnect Telegram notifications for the signed-in user. */
export const DELETE = withUser(async (_req, user) => {
  await unlinkUserTelegramChat(user.id);
  return json({ ok: true, connected: false });
});

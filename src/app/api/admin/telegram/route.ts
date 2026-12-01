import { z } from 'zod';
import { setSetting } from '@/lib/admin/settings';
import { withAdmin } from '@/lib/server/admin';
import { json, readJson } from '@/lib/server/http';
import {
  getTelegramBotInfo,
  resolveTelegramConfig,
  sendTelegramMessage,
  setTelegramWebhook,
} from '@/lib/telegram/bot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('setup_webhook'), origin: z.string().url().optional() }),
  z.object({ action: z.literal('test_admin') }),
]);

/**
 * POST /api/admin/telegram
 * Verifies the configured Telegram bot token, registers `/api/telegram/webhook`,
 * or sends a test message to `adminChatId`.
 */
export const POST = withAdmin(async (req) => {
  const b = Body.parse(await readJson(req));
  const cfg = await resolveTelegramConfig();
  if (!cfg.botToken) {
    return json({ error: 'MISSING_TOKEN', message: 'Save a BotFather token first.' }, 400);
  }

  if (b.action === 'setup_webhook') {
    const info = await getTelegramBotInfo(cfg.botToken);
    if (!info.ok || !info.result?.username) {
      return json({ error: 'INVALID_TOKEN', message: info.description || 'Could not verify bot token with Telegram.' }, 400);
    }
    const base = (b.origin || process.env.APP_URL || 'https://www.mynumerologist.com').replace(/\/$/, '');
    const webhookUrl = `${base}/api/telegram/webhook`;
    const wh = await setTelegramWebhook({
      token: cfg.botToken,
      url: webhookUrl,
      secretToken: cfg.webhookSecret || undefined,
    });
    if (!wh.ok) {
      return json({ error: 'WEBHOOK_FAILED', message: wh.description || 'Failed to register webhook.' }, 500);
    }
    if (!cfg.botUsername && info.result.username) {
      await setSetting('telegram', { ...cfg, enabled: true, botUsername: info.result.username });
    }
    return json({ ok: true, botUsername: info.result.username, webhookUrl });
  }

  if (!cfg.adminChatId) {
    return json({ error: 'MISSING_ADMIN_CHAT', message: 'Enter your Admin Chat ID first (message /id to your bot to get it).' }, 400);
  }
  const sent = await sendTelegramMessage({
    token: cfg.botToken,
    chatId: cfg.adminChatId,
    text: 'Test OK from myNumerologist.com — PDF report copies and alerts will be delivered here.',
  });
  if (!sent.ok) {
    return json({ error: 'SEND_FAILED', message: sent.error || 'Could not send test message.' }, 500);
  }
  return json({ ok: true, messageId: sent.messageId });
});

import { json, readJson } from '@/lib/server/http';
import {
  linkUserTelegramChat,
  resolveTelegramConfig,
  sendTelegramMessage,
  verifyTelegramStartToken,
} from '@/lib/telegram/bot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface TelegramUpdate {
  message?: {
    chat?: { id?: number | string; type?: string };
    from?: { username?: string; first_name?: string };
    text?: string;
  };
}

/**
 * POST /api/telegram/webhook
 * Receives Bot API updates (especially `/start <signedToken>`) to link a client's Telegram chat_id
 * so their English & Hindi PDF reports can be sent directly via Bot API.
 */
export async function POST(req: Request) {
  const cfg = await resolveTelegramConfig();
  if (!cfg.enabled || !cfg.botToken) return json({ ok: true });

  if (cfg.webhookSecret) {
    const hdr = req.headers.get('x-telegram-bot-api-secret-token') || '';
    if (hdr !== cfg.webhookSecret) return json({ error: 'FORBIDDEN' }, 403);
  }

  let update: TelegramUpdate;
  try {
    update = (await readJson(req, 128_000)) as TelegramUpdate;
  } catch {
    return json({ ok: true });
  }

  const msg = update?.message;
  const chatId = msg?.chat?.id != null ? String(msg.chat.id) : '';
  const text = (msg?.text || '').trim();
  if (!chatId || !text) return json({ ok: true });

  if (text.startsWith('/start')) {
    const payload = text.replace(/^\/start(@\S+)?\s*/i, '').trim();
    const userId = payload ? verifyTelegramStartToken(payload) : null;
    if (userId) {
      const linked = await linkUserTelegramChat({
        userId,
        chatId,
        username: msg?.from?.username ?? null,
      }).catch(() => false);
      if (linked) {
        await sendTelegramMessage({
          token: cfg.botToken,
          chatId,
          text: [
            `Namaste ${msg?.from?.first_name || ''}!`,
            'Your Telegram is now connected to myNumerologist.com.',
            'Your English & Hindi PDF reports will be sent directly here as soon as they are ready.',
          ].join('\n'),
        }).catch(() => undefined);
        return json({ ok: true, linked: true });
      }
    }
    const appUrl = (process.env.APP_URL || 'https://www.mynumerologist.com').replace(/\/$/, '');
    await sendTelegramMessage({
      token: cfg.botToken,
      chatId,
      text: `Namaste! To receive your PDF reports here automatically, sign in at ${appUrl}/dashboard and click "Connect Telegram". Your chat ID is: ${chatId}`,
      disableWebPagePreview: true,
    }).catch(() => undefined);
  } else if (text === '/id' || text === '/chatid') {
    await sendTelegramMessage({
      token: cfg.botToken,
      chatId,
      text: `Your Telegram chat ID is: ${chatId}`,
    }).catch(() => undefined);
  }

  return json({ ok: true });
}

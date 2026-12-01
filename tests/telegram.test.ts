import { describe, expect, it } from 'vitest';
import {
  buildTelegramDeepLink,
  sendTelegramDocument,
  sendTelegramMessage,
  signTelegramStartToken,
  verifyTelegramStartToken,
} from '@/lib/telegram/bot';
import { noticeDone, sendReportReadyNotice } from '@/lib/notify/report-ready';
import { SERVICE_REPORT_TITLES } from '@/lib/service-delivery';
import type { TelegramSettings } from '@/lib/admin/settings';

const sampleCfg: TelegramSettings = {
  enabled: true,
  botToken: '123456:test-token',
  botUsername: 'myNumerologistBot',
  adminChatId: '999000111',
  webhookSecret: 'sec123',
  notifyClient: true,
  notifyAdmin: true,
};

describe('telegram deep-link tokens & helpers', () => {
  it('signs and verifies UUID tokens within Telegram 64-char start payload limit', () => {
    const uid = '550e8400-e29b-41d4-a716-446655440000';
    const tok = signTelegramStartToken(uid);
    expect(tok.length).toBeLessThanOrEqual(64);
    expect(tok).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(verifyTelegramStartToken(tok)).toBe(uid);

    // Reject tampered signature, empty strings, and oversized strings
    const tampered = tok.slice(0, -1) + (tok.endsWith('A') ? 'B' : 'A');
    expect(verifyTelegramStartToken(tampered)).toBeNull();
    expect(verifyTelegramStartToken('')).toBeNull();
    expect(verifyTelegramStartToken('u_invalid_' + 'x'.repeat(60))).toBeNull();
  });

  it('builds clean t.me deep links regardless of leading @ or url prefix', () => {
    expect(buildTelegramDeepLink('@myNumerologistBot', 'tok_1')).toBe('https://t.me/myNumerologistBot?start=tok_1');
    expect(buildTelegramDeepLink('https://t.me/myNumerologistBot')).toBe('https://t.me/myNumerologistBot');
    expect(buildTelegramDeepLink('   ')).toBeNull();
  });

  it('sends messages & PDF documents via Bot API', async () => {
    const reqs: { url: string; body: unknown }[] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      reqs.push({ url: String(url), body: init?.body });
      return new Response(JSON.stringify({ ok: true, result: { message_id: 77 } }), { status: 200 });
    }) as unknown as typeof fetch;

    const m = await sendTelegramMessage({ token: 'tok', chatId: '111', text: 'Namaste', fetchImpl });
    expect(m).toEqual({ ok: true, messageId: 77 });
    expect(reqs[0].url).toBe('https://api.telegram.org/bottok/sendMessage');

    const d = await sendTelegramDocument({
      token: 'tok',
      chatId: '111',
      pdf: new Uint8Array([37, 80, 68, 70]),
      fileName: 'report.pdf',
      caption: 'Your PDF',
      fetchImpl,
    });
    expect(d).toEqual({ ok: true, messageId: 77 });
    expect(reqs[1].url).toBe('https://api.telegram.org/bottok/sendDocument');
    expect(reqs[1].body).toBeInstanceOf(FormData);
  });
});

describe('telegram automated delivery in sendReportReadyNotice', () => {
  const pdf = (n: number) => ({ filename: `r-${n}.pdf`, content: new Uint8Array(n) });
  const base = {
    clientName: 'Aarav Patel',
    title: SERVICE_REPORT_TITLES.SVC_PERSONAL_REPORT,
    lang: 'en' as const,
    reportsUrl: 'https://www.mynumerologist.com/dashboard',
    phone: '+1 415 555 0100',
    email: '',
    orderId: 'ord-42',
  };

  it('delivers EN + HI PDFs to both linked client and admin chat once', async () => {
    const sends: { url: string; chatId: string; filename: string }[] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      const u = String(url);
      let chatId = '';
      let filename = '';
      if (init?.body instanceof FormData) {
        chatId = String(init.body.get('chat_id') ?? '');
        const doc = init.body.get('document');
        filename = doc && typeof doc === 'object' && 'name' in doc ? String((doc as File).name) : '';
      }
      sends.push({ url: u, chatId, filename });
      return new Response(JSON.stringify({ ok: true, result: { message_id: sends.length } }), { status: 200 });
    }) as unknown as typeof fetch;

    const log = await sendReportReadyNotice(
      {
        ...base,
        telegramChatId: '555123',
        telegramUsername: 'aarav_p',
        telegramConfig: sampleCfg,
        pdfs: { en: pdf(10), hi: pdf(12) },
      },
      null,
      { fetchImpl },
    );

    expect(log.telegram).toMatchObject({ ok: true, to: '@aarav_p' });
    expect(log.adminTelegram).toMatchObject({ ok: true, to: '999000111' });
    expect(sends.filter((s) => s.chatId === '555123' && s.url.endsWith('/sendDocument'))).toHaveLength(2);
    expect(sends.filter((s) => s.chatId === '999000111' && s.url.endsWith('/sendDocument'))).toHaveLength(2);
    expect(noticeDone(log)).toBe(true);

    // Calling again with previous log must NOT duplicate Telegram sends
    const before = sends.length;
    await sendReportReadyNotice(
      {
        ...base,
        telegramChatId: '555123',
        telegramUsername: 'aarav_p',
        telegramConfig: sampleCfg,
        pdfs: { en: pdf(10), hi: pdf(12) },
      },
      log,
      { fetchImpl },
    );
    expect(sends.length).toBe(before);
  });

  it('skips unlinked client safely while still forwarding PDFs to admin', async () => {
    const sends: string[] = [];
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      if (init?.body instanceof FormData) sends.push(String(init.body.get('chat_id')));
      return new Response(JSON.stringify({ ok: true, result: { message_id: 1 } }), { status: 200 });
    }) as unknown as typeof fetch;

    const log = await sendReportReadyNotice(
      {
        ...base,
        telegramChatId: null,
        telegramConfig: sampleCfg,
        pdfs: { en: pdf(8) },
      },
      null,
      { fetchImpl },
    );

    expect(log.telegram).toMatchObject({ ok: false, skipped: 'client Telegram not linked' });
    expect(log.adminTelegram).toMatchObject({ ok: true, to: '999000111' });
    expect(sends).toEqual(['999000111']);
    expect(noticeDone(log)).toBe(true);
    expect(noticeDone({ sms: { ok: true, at: '' }, email: { ok: true, at: '' }, telegram: { ok: false, error: 'bad', at: '' } })).toBe(false);
  });
});

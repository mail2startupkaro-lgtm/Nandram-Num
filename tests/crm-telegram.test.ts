import { describe, expect, it, vi } from 'vitest';
import { CrmError, sendCrmTelegram } from '@/lib/crm';

function sqlText(q: unknown): string {
  if (!q || typeof q !== 'object') return String(q ?? '');
  if ('value' in q && Array.isArray((q as { value: unknown }).value)) return (q as { value: string[] }).value.join('');
  if ('queryChunks' in q && Array.isArray((q as { queryChunks: unknown[] }).queryChunks)) {
    return (q as { queryChunks: unknown[] }).queryChunks.map(sqlText).join('');
  }
  return '';
}

function makeMockDb(opts: { chatId: string | null; stage?: string; hasBotToken?: boolean }) {
  const execCalls: string[] = [];
  const db = {
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue(
            opts.hasBotToken
              ? [{ key: 'telegram', value: { enabled: true, botToken: '123:abc', botUsername: 'mynumerologist_bot', adminChatId: '', webhookSecret: '', notifyClient: true, notifyAdmin: true } }]
              : [],
          ),
        }),
      }),
    }),
    execute: vi.fn(async (q: unknown) => {
      const text = sqlText(q);
      execCalls.push(text);
      if (text.includes('information_schema.columns')) return { rows: [{ n: 1 }] };
      if (text.includes('SELECT crm_stage')) return { rows: [{ stage: opts.stage ?? 'new' }] };
      if (text.includes('SELECT id, full_name')) return { rows: [{ id: '11111111-1111-1111-1111-111111111111', name: 'Rahul Sharma', userId: 'u1' }] };
      if (text.includes('SELECT telegram_chat_id')) return { rows: [{ telegramChatId: opts.chatId }] };
      return { rows: [] };
    }),
  };
  return { db: db as never, execCalls };
}

describe('CRM Telegram messaging', () => {
  const leadId = '11111111-1111-1111-1111-111111111111';

  it('sends directly via Telegram Bot when paired and advances stage from new -> contacted', async () => {
    const { db, execCalls } = makeMockDb({ chatId: '987654321', stage: 'new', hasBotToken: true });
    const sentBodies: Record<string, unknown>[] = [];
    const mockFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      sentBodies.push(JSON.parse(String(init?.body ?? '{}')));
      return new Response(JSON.stringify({ ok: true, result: { message_id: 777 } }), { status: 200 });
    }) as unknown as typeof fetch;

    const out = await sendCrmTelegram(
      leadId,
      { message: 'Namaste Rahul! Your numerology preview is ready.', mode: 'bot', template: 'intro' },
      'admin-1',
      db,
      mockFetch,
    );

    expect(out).toEqual({ ok: true, sentVia: 'bot', messageId: 777 });
    expect(sentBodies).toHaveLength(1);
    expect(sentBodies[0]).toMatchObject({ chat_id: '987654321', text: 'Namaste Rahul! Your numerology preview is ready.' });
    expect(execCalls.some((s) => s.includes('crm_activities'))).toBe(true);
    expect(execCalls.some((s) => s.includes("crm_stage = 'contacted'"))).toBe(true);
  });

  it('throws TELEGRAM_NOT_PAIRED when sending via bot to an unpaired contact', async () => {
    const { db } = makeMockDb({ chatId: null, hasBotToken: true });
    await expect(
      sendCrmTelegram(leadId, { message: 'Hello', mode: 'bot' }, 'admin-1', db, vi.fn() as unknown as typeof fetch),
    ).rejects.toBeInstanceOf(CrmError);
  });

  it('logs manual Telegram app opens cleanly even when not paired with bot', async () => {
    const { db, execCalls } = makeMockDb({ chatId: null, stage: 'contacted', hasBotToken: false });
    const out = await sendCrmTelegram(
      leadId,
      { message: 'Sent via t.me', mode: 'log' },
      'admin-1',
      db,
      vi.fn() as unknown as typeof fetch,
    );
    expect(out).toEqual({ ok: true, sentVia: 'manual', messageId: undefined });
    expect(execCalls.some((s) => s.includes('crm_activities'))).toBe(true);
  });
});

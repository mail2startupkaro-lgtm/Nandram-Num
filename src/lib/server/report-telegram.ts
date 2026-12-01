import { eq } from 'drizzle-orm';
import { getDb, type Db } from '@/lib/db/client';
import { clientProfiles, reports, users } from '@/lib/db/schema';
import { hydrate, updateReport } from '@/lib/db/repo/reports';
import { pdfStyleFor } from '@/lib/branding';
import { renderReportPdf } from '@/lib/pdf/render';
import { writeNarrative } from '@/lib/server/reports';
import { slug } from '@/lib/server/http';
import { ensureTelegramColumns, resolveTelegramConfig, sendTelegramDocument } from '@/lib/telegram/bot';

export interface DeliverReportTelegramOptions {
  reportId: string;
  targetChatId?: string;
  theme?: string;
  db?: Db;
}

export type DeliverReportTelegramResult =
  | { ok: true; sentTo: string; messageId?: number }
  | { ok: false; reason: 'REPORT_NOT_FOUND' | 'TELEGRAM_DISABLED' | 'NO_TELEGRAM_LINKED' | 'DELIVERY_FAILED'; error?: string };

/**
 * Renders the complete PDF report and sends it directly to the user's linked Telegram chat via Bot API.
 */
export async function deliverReportByTelegram(opts: DeliverReportTelegramOptions): Promise<DeliverReportTelegramResult> {
  const db = opts.db || getDb();
  await ensureTelegramColumns(db);

  const cfg = await resolveTelegramConfig(db);
  if (!cfg.enabled || !cfg.botToken) {
    return { ok: false, reason: 'TELEGRAM_DISABLED', error: 'Telegram Bot is not configured.' };
  }

  const [row] = await db
    .select({
      r: reports,
      ownerId: clientProfiles.ownerId,
      telegramChatId: users.telegramChatId,
      telegramUsername: users.telegramUsername,
    })
    .from(reports)
    .innerJoin(clientProfiles, eq(clientProfiles.id, reports.profileId))
    .innerJoin(users, eq(users.id, clientProfiles.ownerId))
    .where(eq(reports.id, opts.reportId))
    .limit(1);

  if (!row) return { ok: false, reason: 'REPORT_NOT_FOUND' };

  const chatId = (opts.targetChatId || row.telegramChatId || '').trim();
  if (!chatId) {
    return { ok: false, reason: 'NO_TELEGRAM_LINKED' };
  }

  const hydrated = hydrate(row.r);
  let narrative = hydrated.narrative;
  if (!narrative) {
    narrative = await writeNarrative(hydrated.result, hydrated.language as 'en', { ownerId: row.ownerId });
    await updateReport(row.ownerId, opts.reportId, { narrative: { ...narrative, status: 'final' }, status: 'final' }, db);
  }

  const style = await pdfStyleFor(row.ownerId, opts.theme || hydrated.theme);
  const out = await renderReportPdf({
    result: hydrated.result,
    narrative,
    ...style,
  });

  const clientName = hydrated.result.client.commonName || hydrated.result.client.fullName || 'Client';
  const nameSlug = slug(clientName);
  const fileName = `${nameSlug}-numerology-report-v${hydrated.version}.pdf`;
  const appUrl = (process.env.APP_URL || 'https://www.mynumerologist.com').replace(/\/$/, '');
  const caption =
    hydrated.language === 'hi'
      ? `नमस्ते ${clientName} जी,\nआपकी अंक ज्योतिष PDF रिपोर्ट तैयार है।\n${appUrl}/reading?report=${hydrated.id}`
      : `Namaste ${clientName},\nYour Numerology PDF Report is ready.\n${appUrl}/reading?report=${hydrated.id}`;

  const sent = await sendTelegramDocument({
    token: cfg.botToken,
    chatId,
    pdf: out.pdf,
    fileName,
    caption,
  });

  if (!sent.ok) {
    return { ok: false, reason: 'DELIVERY_FAILED', error: sent.error || 'Telegram delivery failed' };
  }

  return {
    ok: true,
    sentTo: row.telegramUsername ? `@${row.telegramUsername}` : chatId,
    messageId: sent.messageId,
  };
}

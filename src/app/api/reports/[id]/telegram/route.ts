import { z } from 'zod';
import { getReport } from '@/lib/db/repo/reports';
import { getAccount, isReportUnlocked } from '@/lib/billing/entitlements';
import { json, readJson, withUser } from '@/lib/server/http';
import { queueState, usesQueue } from '@/lib/report-queue';
import { deliverReportByTelegram } from '@/lib/server/report-telegram';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const Body = z.object({
  theme: z.string().max(40).optional(),
});

/**
 * POST /api/reports/:id/telegram
 * Sends the generated report PDF directly to the user's connected Telegram chat via Bot API.
 */
export const POST = withUser<{ id: string }>(async (req, user, { params }) => {
  const r = await getReport(user.id, params.id);
  const acct = await getAccount(user.id);

  if (usesQueue(acct)) {
    const q = queueState(r);
    if (q.state === 'not_requested') return json({ error: 'REQUEST_REQUIRED' }, 409);
    if (q.state !== 'ready') return json({ error: 'REPORT_NOT_READY', queue: q }, 409);
  }

  const unlocked = acct.features.fullReports || (await isReportUnlocked(r.id));
  if (!unlocked) return json({ error: 'PAYMENT_REQUIRED' }, 402);
  if (r.status === 'awaiting_review') return json({ error: 'REVIEW_PENDING' }, 409);

  let body: { theme?: string } = {};
  try {
    body = Body.parse(await readJson(req).catch(() => ({})));
  } catch {
    // optional body
  }

  const res = await deliverReportByTelegram({
    reportId: params.id,
    theme: body.theme || r.theme,
  });

  if (!res.ok) {
    if (res.reason === 'NO_TELEGRAM_LINKED') {
      return json({ error: 'TELEGRAM_NOT_LINKED', message: 'Connect your Telegram account first to receive the PDF directly.' }, 400);
    }
    if (res.reason === 'TELEGRAM_DISABLED') {
      return json({ error: 'TELEGRAM_DISABLED', message: res.error || 'Telegram Bot delivery is not enabled.' }, 503);
    }
    return json({ error: res.reason, message: res.error || 'Failed to deliver report on Telegram.' }, 500);
  }

  return json({ ok: true, sentTo: res.sentTo, messageId: res.messageId });
});

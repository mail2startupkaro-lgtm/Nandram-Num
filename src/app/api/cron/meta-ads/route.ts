import { getSetting } from '@/lib/admin/settings';
import { runMetaAutomationCycle } from '@/lib/analytics/meta-automation';
import { json } from '@/lib/server/http';
import { rateLimit, tooMany } from '@/lib/server/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * GET /api/cron/meta-ads – Scheduled automated Meta Ads Rules Engine execution.
 * Runs daily via Vercel Cron (or any scheduler with CRON_SECRET).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const url = new URL(req.url);
  if (secret) {
    const auth = req.headers.get('authorization') ?? '';
    if (auth !== `Bearer ${secret}` && url.searchParams.get('key') !== secret) {
      return json({ error: 'UNAUTHORIZED' }, 401);
    }
  } else {
    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
    const rl = rateLimit(`cron-meta:${ip}`, 1, 60_000);
    if (!rl.ok) return tooMany(rl.retryAfter);
  }

  const cfg = await getSetting('metaAutomation');
  if (!cfg.enabled) {
    return json({ ok: true, skipped: true, reason: 'metaAutomation.enabled is false' });
  }
  const out = await runMetaAutomationCycle();
  return json({ ok: true, ...out });
}

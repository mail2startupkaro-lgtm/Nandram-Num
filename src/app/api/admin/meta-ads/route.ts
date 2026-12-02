import { z } from 'zod';
import { metaAdsReport } from '@/lib/analytics/meta-ads';
import { withAdmin } from '@/lib/server/admin';
import { json } from '@/lib/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const dayRe = /^\d{4}-\d{2}-\d{2}$/;
const istToday = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const istDaysAgo = (n: number) => new Date(Date.now() + 5.5 * 3600_000 - n * 86_400_000).toISOString().slice(0, 10);

/** Admin → Meta Ads Analytics: attribution, funnel, campaigns, pixel events & optional Graph Insights. */
export const GET = withAdmin(async (req) => {
  const sp = new URL(req.url).searchParams;
  const fromRaw = sp.get('from') || istDaysAgo(29);
  const toRaw = sp.get('to') || istToday();
  let from = z.string().regex(dayRe).parse(fromRaw);
  let to = z.string().regex(dayRe).parse(toRaw);
  if (from > to) [from, to] = [to, from];
  return json(await metaAdsReport(from, to));
});

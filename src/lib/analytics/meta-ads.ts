/**
 * Admin → Meta Ads Analytics engine.
 * Combines:
 *  1) First-party attribution from `site_visits`, `site_events`, and paid `payments`
 *     (identifies Meta Ads & Social traffic via fbclid, utm_source=fb/facebook/instagram/ig/meta,
 *      referrer hosts like facebook.com / instagram.com, and Meta In-App Browsers).
 *  2) Optional live Meta Graph Marketing API insights when Ad Account ID + Access Token are configured.
 *  3) Blended ROAS / CPA / CPL computation using live Meta Spend or manual spend fallback.
 */
import { sql } from 'drizzle-orm';
import { getSetting, type MetaAdsSettings } from '@/lib/admin/settings';
import { getDb, type Db } from '@/lib/db/client';
import { ensureAnalyticsTables } from './visits';

const META_ENTRY_COND = sql`(
  has_fbclid = true
  OR lower(coalesce(source, '')) ~ '^(fb|facebook|instagram|ig|meta|meta_ads)$'
  OR lower(coalesce(source, '')) LIKE '%facebook%'
  OR lower(coalesce(source, '')) LIKE '%instagram%'
  OR lower(coalesce(referrer_host, '')) ~ '(facebook|fb|instagram|l\\.instagram|lm\\.facebook|m\\.facebook)'
  OR browser = 'In-app (Meta)'
)`;

const n = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));

function bounds(from: string, to: string) {
  const start = new Date(`${from}T00:00:00+05:30`);
  const end = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 86_400_000);
  return { start, end, days: Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000)) };
}

export interface MetaGraphSummary {
  connected: boolean;
  configured: boolean;
  error: string | null;
  account: {
    spend: number;
    impressions: number;
    reach: number;
    clicks: number;
    ctr: number;
    cpc: number;
    cpm: number;
    currency: string;
  } | null;
  campaigns: {
    campaignName: string;
    spend: number;
    impressions: number;
    clicks: number;
    ctr: number;
    cpc: number;
    purchases: number;
  }[];
}

export async function fetchMetaGraphInsights(
  cfg: Pick<MetaAdsSettings, 'adAccountId' | 'accessToken'>,
  from: string,
  to: string,
  fetchImpl: typeof fetch = fetch,
): Promise<MetaGraphSummary> {
  const rawAct = cfg.adAccountId.trim().replace(/^act_/i, '').replace(/\D/g, '');
  const token = cfg.accessToken.trim();
  if (!rawAct || !token) {
    return { connected: false, configured: false, error: null, account: null, campaigns: [] };
  }

  const timeRange = JSON.stringify({ since: from, until: to });
  const acctUrl = `https://graph.facebook.com/v21.0/act_${rawAct}/insights?fields=spend,impressions,reach,clicks,ctr,cpc,cpm,account_currency&time_range=${encodeURIComponent(timeRange)}&access_token=${encodeURIComponent(token)}`;
  const campUrl = `https://graph.facebook.com/v21.0/act_${rawAct}/insights?level=campaign&fields=campaign_name,spend,impressions,clicks,ctr,cpc,actions&time_range=${encodeURIComponent(timeRange)}&limit=50&access_token=${encodeURIComponent(token)}`;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const [rAcct, rCamp] = await Promise.all([
      fetchImpl(acctUrl, { signal: ctrl.signal }),
      fetchImpl(campUrl, { signal: ctrl.signal }),
    ]);
    clearTimeout(timer);

    const jAcct = (await rAcct.json().catch(() => ({}))) as { data?: Record<string, string>[]; error?: { message?: string } };
    if (!rAcct.ok || jAcct.error) {
      return { connected: false, configured: true, error: jAcct.error?.message || `HTTP ${rAcct.status}`, account: null, campaigns: [] };
    }
    const row = jAcct.data?.[0];
    const jCamp = (await rCamp.json().catch(() => ({}))) as {
      data?: { campaign_name?: string; spend?: string; impressions?: string; clicks?: string; ctr?: string; cpc?: string; actions?: { action_type: string; value: string }[] }[];
    };

    return {
      connected: true,
      configured: true,
      error: null,
      account: row
        ? {
            spend: Number(row.spend || 0),
            impressions: Number(row.impressions || 0),
            reach: Number(row.reach || 0),
            clicks: Number(row.clicks || 0),
            ctr: Number(row.ctr || 0),
            cpc: Number(row.cpc || 0),
            cpm: Number(row.cpm || 0),
            currency: row.account_currency || 'INR',
          }
        : { spend: 0, impressions: 0, reach: 0, clicks: 0, ctr: 0, cpc: 0, cpm: 0, currency: 'INR' },
      campaigns: (jCamp.data ?? []).map((c) => {
        const purchases = (c.actions ?? [])
          .filter((a) => a.action_type === 'purchase' || a.action_type === 'offsite_conversion.fb_pixel_purchase')
          .reduce((s, a) => s + Number(a.value || 0), 0);
        return {
          campaignName: c.campaign_name || 'Untitled Campaign',
          spend: Number(c.spend || 0),
          impressions: Number(c.impressions || 0),
          clicks: Number(c.clicks || 0),
          ctr: Number(c.ctr || 0),
          cpc: Number(c.cpc || 0),
          purchases,
        };
      }),
    };
  } catch (e) {
    return {
      connected: false,
      configured: true,
      error: e instanceof Error ? e.message : 'Meta Graph API unreachable',
      account: null,
      campaigns: [],
    };
  }
}

export async function metaAdsReport(from: string, to: string, db: Db = getDb(), fetchImpl: typeof fetch = fetch) {
  await ensureAnalyticsTables(db);
  const { start, end, days } = bounds(from, to);
  const settings = await getSetting('metaAds', db);

  const [
    [kpiRow],
    [siteTotals],
    seriesRows,
    campaignRows,
    platformRows,
    landingRows,
    cityRows,
    pixelEventRows,
    graph,
  ] = await Promise.all([
    // 1. Meta session KPIs + attributed funnel events
    db.execute(sql`
      WITH meta_entries AS (
        SELECT session_id, visitor_id, created_at
        FROM site_visits
        WHERE created_at >= ${start} AND created_at < ${end} AND ${META_ENTRY_COND}
      ),
      meta_sessions AS (
        SELECT DISTINCT session_id FROM meta_entries
      ),
      session_stats AS (
        SELECT v.session_id,
          max(v.visitor_id) AS visitor_id,
          count(*)::int AS pvs,
          coalesce(sum(v.duration_ms), 0)::bigint AS ms
        FROM site_visits v
        JOIN meta_sessions ms ON ms.session_id = v.session_id
        WHERE v.created_at >= ${start} AND v.created_at < ${end}
        GROUP BY v.session_id
      ),
      ev AS (
        SELECT
          count(*) FILTER (WHERE name IN ('service_inquiry','sample_view','reading_generated'))::int AS view_content,
          count(*) FILTER (WHERE name IN ('generate_lead','contact_submit'))::int AS leads,
          count(*) FILTER (WHERE name IN ('whatsapp_click','call_click','telegram_click'))::int AS contacts,
          count(*) FILTER (WHERE name = 'begin_checkout')::int AS checkouts,
          count(*) FILTER (WHERE name = 'purchase')::int AS purchases,
          coalesce(sum(value) FILTER (WHERE name = 'purchase'), 0)::numeric AS purchase_value
        FROM site_events e
        JOIN meta_sessions ms ON ms.session_id = e.session_id
        WHERE e.created_at >= ${start} AND e.created_at < ${end}
      )
      SELECT
        (SELECT count(DISTINCT visitor_id)::int FROM session_stats) AS visitors,
        (SELECT count(*)::int FROM session_stats) AS sessions,
        (SELECT coalesce(sum(pvs), 0)::int FROM session_stats) AS pageviews,
        (SELECT coalesce(avg(ms), 0)::int FROM session_stats) AS avg_session_ms,
        (SELECT count(*) FILTER (WHERE pvs = 1 AND ms < 10000)::int FROM session_stats) AS bounces,
        (SELECT count(*) FILTER (WHERE pvs >= 2 OR ms >= 30000)::int FROM session_stats) AS engaged_sessions,
        (SELECT view_content FROM ev) AS view_content,
        (SELECT leads FROM ev) AS leads,
        (SELECT contacts FROM ev) AS contacts,
        (SELECT checkouts FROM ev) AS checkouts,
        (SELECT purchases FROM ev) AS purchases,
        (SELECT purchase_value FROM ev) AS purchase_value
    `).then((r) => r.rows as Record<string, unknown>[]),

    // 2. Site-wide event totals for Pixel monitoring comparison
    db.execute(sql`
      SELECT
        (SELECT count(*)::int FROM site_visits WHERE created_at >= ${start} AND created_at < ${end}) AS total_pageviews,
        (SELECT count(*)::int FROM site_events WHERE created_at >= ${start} AND created_at < ${end} AND name IN ('generate_lead','contact_submit')) AS site_leads,
        (SELECT count(*)::int FROM site_events WHERE created_at >= ${start} AND created_at < ${end} AND name = 'begin_checkout') AS site_checkouts,
        (SELECT count(*)::int FROM payments WHERE status = 'paid' AND paid_at >= ${start} AND paid_at < ${end}) AS site_paid_orders,
        (SELECT coalesce(sum(amount_paise), 0)::bigint FROM payments WHERE status = 'paid' AND currency = 'INR' AND paid_at >= ${start} AND paid_at < ${end}) AS site_revenue_paise
    `).then((r) => r.rows as Record<string, unknown>[]),

    // 3. Daily trend (Meta visitors, leads, checkouts, purchases)
    db.execute(sql`
      WITH d AS (
        SELECT g::date dt
        FROM generate_series(
          date_trunc('day', ${start}::timestamptz AT TIME ZONE 'Asia/Kolkata'),
          date_trunc('day', (${end}::timestamptz - interval '1 second') AT TIME ZONE 'Asia/Kolkata'),
          interval '1 day'
        ) g
      ),
      meta_sessions AS (
        SELECT DISTINCT session_id
        FROM site_visits
        WHERE created_at >= ${start} AND created_at < ${end} AND ${META_ENTRY_COND}
      ),
      vis AS (
        SELECT (v.created_at AT TIME ZONE 'Asia/Kolkata')::date dt, count(DISTINCT v.visitor_id)::int AS visitors
        FROM site_visits v
        JOIN meta_sessions ms ON ms.session_id = v.session_id
        WHERE v.created_at >= ${start} AND v.created_at < ${end}
        GROUP BY 1
      ),
      ev AS (
        SELECT (e.created_at AT TIME ZONE 'Asia/Kolkata')::date dt,
          count(*) FILTER (WHERE e.name IN ('generate_lead','contact_submit'))::int AS leads,
          count(*) FILTER (WHERE e.name = 'begin_checkout')::int AS checkouts,
          count(*) FILTER (WHERE e.name = 'purchase')::int AS purchases
        FROM site_events e
        JOIN meta_sessions ms ON ms.session_id = e.session_id
        WHERE e.created_at >= ${start} AND e.created_at < ${end}
        GROUP BY 1
      )
      SELECT to_char(d.dt, 'YYYY-MM-DD') AS day,
        coalesce(vis.visitors, 0)::int AS visitors,
        coalesce(ev.leads, 0)::int AS leads,
        coalesce(ev.checkouts, 0)::int AS checkouts,
        coalesce(ev.purchases, 0)::int AS purchases
      FROM d LEFT JOIN vis ON vis.dt = d.dt LEFT JOIN ev ON ev.dt = d.dt
      ORDER BY 1
    `).then((r) => r.rows as { day: string; visitors: number; leads: number; checkouts: number; purchases: number }[]),

    // 4. Campaign / Ad Set / Ad breakdown
    db.execute(sql`
      WITH entries AS (
        SELECT DISTINCT ON (session_id)
          session_id, visitor_id,
          coalesce(nullif(campaign, ''), '(untagged campaign)') AS campaign,
          coalesce(nullif(adset, ''), '—') AS adset,
          coalesce(nullif(ad_name, ''), '—') AS ad_name,
          coalesce(nullif(source, ''), nullif(referrer_host, ''), 'meta') AS source
        FROM site_visits
        WHERE created_at >= ${start} AND created_at < ${end} AND ${META_ENTRY_COND}
        ORDER BY session_id, created_at ASC
      ),
      ev AS (
        SELECT e.session_id,
          count(*) FILTER (WHERE e.name IN ('generate_lead','contact_submit'))::int AS leads,
          count(*) FILTER (WHERE e.name = 'begin_checkout')::int AS checkouts,
          count(*) FILTER (WHERE e.name = 'purchase')::int AS purchases,
          coalesce(sum(e.value) FILTER (WHERE e.name = 'purchase'), 0)::numeric AS revenue
        FROM site_events e
        WHERE e.created_at >= ${start} AND e.created_at < ${end}
        GROUP BY e.session_id
      )
      SELECT en.campaign, en.adset, en.ad_name AS "adName", max(en.source) AS source,
        count(DISTINCT en.visitor_id)::int AS visitors,
        count(DISTINCT en.session_id)::int AS sessions,
        coalesce(sum(ev.leads), 0)::int AS leads,
        coalesce(sum(ev.checkouts), 0)::int AS checkouts,
        coalesce(sum(ev.purchases), 0)::int AS purchases,
        coalesce(sum(ev.revenue), 0)::numeric AS revenue
      FROM entries en
      LEFT JOIN ev ON ev.session_id = en.session_id
      GROUP BY en.campaign, en.adset, en.ad_name
      ORDER BY sessions DESC, visitors DESC
      LIMIT 40
    `).then((r) => r.rows as { campaign: string; adset: string; adName: string; source: string; visitors: number; sessions: number; leads: number; checkouts: number; purchases: number; revenue: string | number }[]),

    // 5. Platform / Placement split
    db.execute(sql`
      SELECT
        CASE
          WHEN lower(coalesce(source, '') || ' ' || coalesce(referrer_host, '')) LIKE '%instagram%' OR lower(coalesce(source, '')) = 'ig' THEN 'Instagram'
          WHEN browser = 'In-app (Meta)' THEN 'Meta In-App Browser'
          WHEN has_fbclid = true THEN 'Meta Click-ID (fbclid)'
          ELSE 'Facebook'
        END AS platform,
        count(DISTINCT visitor_id)::int AS visitors,
        count(DISTINCT session_id)::int AS sessions
      FROM site_visits
      WHERE created_at >= ${start} AND created_at < ${end} AND ${META_ENTRY_COND}
      GROUP BY 1 ORDER BY 3 DESC
    `).then((r) => r.rows as { platform: string; visitors: number; sessions: number }[]),

    // 6. Top landing pages for Meta visitors
    db.execute(sql`
      WITH first_hits AS (
        SELECT DISTINCT ON (session_id) session_id, visitor_id, path
        FROM site_visits
        WHERE created_at >= ${start} AND created_at < ${end} AND ${META_ENTRY_COND}
        ORDER BY session_id, created_at ASC
      )
      SELECT fh.path,
        count(DISTINCT fh.visitor_id)::int AS visitors,
        count(DISTINCT fh.session_id)::int AS sessions,
        count(*) FILTER (WHERE e.name IN ('generate_lead','begin_checkout','purchase'))::int AS conversions
      FROM first_hits fh
      LEFT JOIN site_events e ON e.session_id = fh.session_id AND e.created_at >= ${start} AND e.created_at < ${end}
      GROUP BY fh.path ORDER BY sessions DESC LIMIT 15
    `).then((r) => r.rows as { path: string; visitors: number; sessions: number; conversions: number }[]),

    // 7. Device breakdown for Meta visitors
    db.execute(sql`
      SELECT coalesce(device, 'mobile') AS device, count(DISTINCT visitor_id)::int AS visitors
      FROM site_visits
      WHERE created_at >= ${start} AND created_at < ${end} AND ${META_ENTRY_COND}
      GROUP BY 1 ORDER BY 2 DESC
    `).then((r) => r.rows as { device: string; visitors: number }[]),

    // 8. Site-wide Meta standard events summary (shows PageView + funnel events fired on site)
    db.execute(sql`
      SELECT name, count(*)::int AS total, count(DISTINCT visitor_id)::int AS visitors
      FROM site_events
      WHERE created_at >= ${start} AND created_at < ${end}
        AND name IN ('generate_lead','contact_submit','whatsapp_click','call_click','service_inquiry','sample_view','reading_generated','begin_checkout','purchase')
      GROUP BY name ORDER BY 2 DESC
    `).then((r) => r.rows as { name: string; total: number; visitors: number }[]),

    // 9. Optional Meta Graph Insights API
    fetchMetaGraphInsights(settings, from, to, fetchImpl),
  ]);

  const visitors = n(kpiRow?.visitors);
  const sessions = n(kpiRow?.sessions);
  const bounces = n(kpiRow?.bounces);
  const revenueInr = Math.round(n(kpiRow?.purchase_value));
  const liveSpend = graph.connected && graph.account ? graph.account.spend : settings.manualSpendInr;
  const leads = n(kpiRow?.leads);
  const purchases = n(kpiRow?.purchases);

  return {
    range: { from, to, days },
    pixel: {
      pixelId: settings.pixelId || '1477514531261423',
      enabled: settings.enabled,
      trackPageViews: settings.trackPageViews,
      trackStandardEvents: settings.trackStandardEvents,
      adAccountId: settings.adAccountId,
      hasAccessToken: Boolean(settings.accessToken),
      hasCapiToken: Boolean(settings.capiToken),
      manualSpendInr: settings.manualSpendInr,
    },
    kpis: {
      visitors,
      sessions,
      pageviews: n(kpiRow?.pageviews),
      avgSessionMs: n(kpiRow?.avg_session_ms),
      bounceRate: sessions ? Math.round((bounces / sessions) * 1000) / 10 : 0,
      engagedSessions: n(kpiRow?.engaged_sessions),
      viewContent: n(kpiRow?.view_content),
      leads,
      contacts: n(kpiRow?.contacts),
      checkouts: n(kpiRow?.checkouts),
      purchases,
      revenueInr,
      conversionRate: visitors ? Math.round((purchases / visitors) * 1000) / 10 : 0,
      spendInr: liveSpend,
      spendSource: graph.connected ? ('meta_api' as const) : settings.manualSpendInr > 0 ? ('manual' as const) : ('none' as const),
      roas: liveSpend > 0 ? Math.round((revenueInr / liveSpend) * 100) / 100 : null,
      cpaInr: liveSpend > 0 && purchases > 0 ? Math.round(liveSpend / purchases) : null,
      cplInr: liveSpend > 0 && leads > 0 ? Math.round(liveSpend / leads) : null,
    },
    siteTotals: {
      totalPageviews: n(siteTotals?.total_pageviews),
      siteLeads: n(siteTotals?.site_leads),
      siteCheckouts: n(siteTotals?.site_checkouts),
      sitePaidOrders: n(siteTotals?.site_paid_orders),
      siteRevenueInr: Math.round(n(siteTotals?.site_revenue_paise) / 100),
    },
    series: seriesRows,
    campaigns: campaignRows.map((c) => ({ ...c, revenue: Math.round(n(c.revenue)) })),
    platforms: platformRows,
    landingPages: landingRows,
    devices: cityRows,
    pixelEvents: pixelEventRows,
    graph,
  };
}

export type MetaAdsReport = Awaited<ReturnType<typeof metaAdsReport>>;

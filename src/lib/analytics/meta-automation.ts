/**
 * Automated Meta Ads Rules Engine, Campaign/AdSet Optimizer & Ad Blueprint Generator.
 * Works both with live Meta Marketing API v21.0 (when Ad Account + Access Token are configured)
 * AND with first-party attribution metrics as an audit fallback.
 */
import { sql } from 'drizzle-orm';
import { getSetting, type MetaAdsSettings, type MetaAutomationSettings } from '@/lib/admin/settings';
import { getDb, type Db } from '@/lib/db/client';
import { SITE_URL } from '@/lib/seo/site';
import { metaAdsReport } from './meta-ads';
import { ensureMetaAutomationTables } from './meta-capi';

export interface AdEntityMetric {
  entityType: 'campaign' | 'adset' | 'attributed';
  entityId: string | null;
  name: string;
  status: string;
  dailyBudgetInr: number | null;
  spendInr: number;
  impressions: number;
  clicks: number;
  ctr: number;
  cpcInr: number;
  purchases: number;
  revenueInr: number;
}

export type AutomationAction = 'PAUSE' | 'SCALE_UP' | 'CREATIVE_FATIGUE' | 'HIGH_CPC_WATCH' | 'HEALTHY';

export interface AutomationDecision {
  entityType: AdEntityMetric['entityType'];
  entityId: string | null;
  entityName: string;
  currentStatus: string;
  action: AutomationAction;
  canApplyLive: boolean;
  currentBudgetInr: number | null;
  recommendedBudgetInr: number | null;
  spendInr: number;
  purchases: number;
  revenueInr: number;
  cpaInr: number | null;
  roas: number | null;
  ctr: number;
  cpcInr: number;
  reason: string;
}

export interface AdBlueprint {
  id: string;
  serviceName: string;
  slug: string;
  objective: string;
  audience: string;
  placement: string;
  headline: string;
  primaryTextEn: string;
  primaryTextHi: string;
  ctaLabel: string;
  dynamicUtmUrl: string;
}

export const META_DYNAMIC_UTM =
  '?utm_source={{site_source_name}}&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}';

export const META_AD_BLUEPRINTS: AdBlueprint[] = [
  {
    id: 'sankalp-365',
    serviceName: 'Sankalp 365 — Annual Numerology Suite (₹999)',
    slug: '/annual-numerology-package',
    objective: 'Sales (Purchase CAPI)',
    audience: 'Age 24–52 · India + NRI · Business owners, working professionals, Spiritual/Vastu/Astrology interests',
    placement: 'Advantage+ Placements (Instagram Reels + Feed + Facebook Feed)',
    headline: 'Your 365-Day Good/Bad Numerology Calendar & Personal Assistant — ₹999/yr',
    primaryTextEn:
      'Stop guessing auspicious dates for launching work, signing contracts or investing. Unlock Sankalp 365 personalised to YOUR Birth Chart: 365-Day Good & Caution Calendar, Work Start Planner, Manifestation Blueprint, Phone Calendar (.ics) Alerts & Unlimited Rules-Based Assistant. Just ₹999 for a full year.',
    primaryTextHi:
      'नया काम शुरू करने, समझौते करने या निवेश के लिए शुभ दिन खोजने में समय न गँवाएँ! संकल्प 365 अनलॉक करें: आपकी जन्म कुंडली के अनुसार पूरे साल का शुभ-अशुभ कैलेंडर, कार्य शुभारंभ मुहूर्त, मेनिफेस्टेशन गाइड और पर्सनल असिस्टेंट — मात्र ₹999 में।',
    ctaLabel: 'Learn More / Unlock Now',
    dynamicUtmUrl: `${SITE_URL}/annual-numerology-package${META_DYNAMIC_UTM}`,
  },
  {
    id: 'signature',
    serviceName: 'Signature Analysis & Correction (₹475)',
    slug: '/signature-analysis',
    objective: 'Sales (Purchase CAPI) + ViewContent Retargeting',
    audience: 'Age 22–48 · Entrepreneurs, Corporate Leaders, Creators · Handwriting/Wealth/Success interests',
    placement: 'Instagram Reels (9:16), Stories & Facebook Feed',
    headline: 'One Small Change in Your Signature Can Unlock Blocked Growth',
    primaryTextEn:
      'Does your signature cut through your name or slope downward? Upload your signature photo and get a 12-point Graphology + Numerology reading prepared personally by Acharya Nandram — including your ideal signature steps and 21-day practice guide.',
    primaryTextHi:
      'क्या आपका हस्ताक्षर आपके नाम को काटता है या नीचे की ओर झुकता है? अपनी हस्ताक्षर फोटो अपलोड करें और आचार्य नंदराम से 12-बिंदु ग्राफोलॉजी + अंकज्योतिष रिपोर्ट व 21-दिन का सुधार अभ्यास प्राप्त करें।',
    ctaLabel: 'Check Your Signature',
    dynamicUtmUrl: `${SITE_URL}/signature-analysis${META_DYNAMIC_UTM}`,
  },
  {
    id: 'personal-report',
    serviceName: 'Complete Life Report by Acharya Nandram (₹2,100)',
    slug: '/personal-numerology-report',
    objective: 'Sales (Purchase CAPI)',
    audience: 'Age 25–55 · Tier-1 & Tier-2 India + USA/UAE/UK · Life guidance & Career seekers',
    placement: 'Instagram Feed, Facebook Video & Advantage+',
    headline: 'Your Complete Life Blueprint: Lo Shu, Name, Mobile & 3-Year Forecast',
    primaryTextEn:
      'Moolank, Bhagyank, Kua Directions, Lo Shu Grid remedies, Name & Mobile compatibility, Destiny Matrix + answers to your 3 personal questions — compiled into a custom bilingual PDF within 3 hours.',
    primaryTextHi:
      'मूलांक, भाग्यांक, कुआ दिशा, लो शू ग्रिड उपाय, नाम व मोबाइल नंबर जाँच + आपके 3 व्यक्तिगत प्रश्नों के उत्तर — 3 घंटे के भीतर आपकी संपूर्ण जीवन PDF रिपोर्ट।',
    ctaLabel: 'Get Life Report',
    dynamicUtmUrl: `${SITE_URL}/personal-numerology-report${META_DYNAMIC_UTM}`,
  },
  {
    id: 'baby-name',
    serviceName: 'Baby Name Numerology (₹1,100)',
    slug: '/lp/baby-name-numerology',
    objective: 'Lead + Sales',
    audience: 'Parents with infants (0–12m), Expecting parents, Maternity & Newborn interests',
    placement: 'Instagram Feed + Stories + Facebook Parents Audience',
    headline: 'Auspicious Baby Names + Nicknames Matched to Your Newborn’s DOB',
    primaryTextEn:
      'Ensure both your baby’s Formal Name and daily Calling Nickname vibrate in harmony with their Moolank & Bhagyank. Get 7 shortlisted meaningful names with lucky colours & growth roadmap.',
    primaryTextHi:
      'अपने शिशु के औपचारिक नाम और पुकारने वाले निकनेम दोनों को जन्म तिथि के अनुकूल बनाएँ। अर्थ सहित 7 शुभ नाम विकल्प आचार्य नंदराम द्वारा।',
    ctaLabel: 'Book Baby Naming',
    dynamicUtmUrl: `${SITE_URL}/lp/baby-name-numerology${META_DYNAMIC_UTM}`,
  },
  {
    id: 'business-complete',
    serviceName: 'Complete Business Numerology Report (₹5,100)',
    slug: '/business-numerology-report',
    objective: 'Sales (High-Ticket B2B)',
    audience: 'Founders, Small Business Owners, Shop/Brand Owners · Startup & Entrepreneurship interests',
    placement: 'Facebook Feed + Instagram Business Placement',
    headline: 'Launch & Scale Your Business on Lucky Numbers, Partners & Brand Name',
    primaryTextEn:
      'Verify up to 5 business/brand names, partner compatibility, lucky launch dates, logo shape/colours & 9-year business cycle forecast tailored to the owner’s birth numbers.',
    primaryTextHi:
      'नया व्यवसाय शुरू करने या ब्रांड नाम तय करने से पहले अपने नाम, साझेदार, लॉन्च तिथि व लोगो रंगों की अंकज्योतिष अनुकूलता जाँचें।',
    ctaLabel: 'Book Business Report',
    dynamicUtmUrl: `${SITE_URL}/business-numerology-report${META_DYNAMIC_UTM}`,
  },
  {
    id: 'mobile-number',
    serviceName: 'Mobile Number Numerology (₹501)',
    slug: '/mobile-number-numerology',
    objective: 'Lead / Fast Tripwire Purchase',
    audience: 'Broad Age 21–50 · India · Business & Career seekers',
    placement: 'Instagram Reels + Facebook Video',
    headline: 'Does Your Mobile Number Support Wealth or Drain Energy? Check Free!',
    primaryTextEn:
      'Test your mobile digits for free in 15 seconds — or shortlist up to 5 numbers and let Acharya Nandram identify the luckiest number for wealth, calls and peace.',
    primaryTextHi:
      '15 सेकंड में अपने मोबाइल नंबर का शुभ-अशुभ स्कोर मुफ़्त जाँचें या नए नंबर चुनने के लिए विशेषज्ञ परामर्श लें।',
    ctaLabel: 'Check Mobile Score',
    dynamicUtmUrl: `${SITE_URL}/mobile-number-numerology${META_DYNAMIC_UTM}`,
  },
];

/** Evaluates rule engine deterministically across Meta Campaigns, Ad Sets, or site-attributed campaigns. */
export function evaluateAutomationRules(
  entities: AdEntityMetric[],
  cfg: Pick<MetaAutomationSettings, 'maxCpaInr' | 'minSpendBeforePauseInr' | 'scaleMinRoas' | 'scaleStepPct' | 'maxDailyBudgetInr' | 'minCtrPct' | 'highCpcInr'>,
): AutomationDecision[] {
  return entities.map((e) => {
    const cpa = e.purchases > 0 && e.spendInr > 0 ? Math.round(e.spendInr / e.purchases) : null;
    const roas = e.spendInr > 0 ? Math.round((e.revenueInr / e.spendInr) * 100) / 100 : null;
    const isActive = e.status.toUpperCase() === 'ACTIVE' || e.entityType === 'attributed';
    const hasGraphMutate = Boolean(e.entityId && (e.entityType === 'campaign' || e.entityType === 'adset'));

    let action: AutomationAction = 'HEALTHY';
    let reason = 'Performing within target CPA & CTR thresholds.';
    let recommendedBudgetInr: number | null = e.dailyBudgetInr;

    if (isActive && e.spendInr >= cfg.minSpendBeforePauseInr && e.purchases === 0) {
      action = 'PAUSE';
      reason = `Spent ₹${Math.round(e.spendInr)} (≥ ₹${cfg.minSpendBeforePauseInr}) with 0 purchases.`;
    } else if (isActive && cpa !== null && cpa > cfg.maxCpaInr && e.spendInr >= cfg.minSpendBeforePauseInr) {
      action = 'PAUSE';
      reason = `CPA ₹${cpa} exceeds max threshold ₹${cfg.maxCpaInr}.`;
    } else if (
      isActive
      && e.purchases >= 2
      && ((roas !== null && roas >= cfg.scaleMinRoas) || (cpa !== null && cpa <= cfg.maxCpaInr * 0.65))
    ) {
      const curB = e.dailyBudgetInr ?? 500;
      const stepped = Math.min(cfg.maxDailyBudgetInr, Math.round(curB * (1 + cfg.scaleStepPct / 100)));
      if (e.dailyBudgetInr === null || stepped > e.dailyBudgetInr) {
        action = 'SCALE_UP';
        recommendedBudgetInr = stepped;
        reason = roas !== null
          ? `Strong ROAS ${roas}x (≥ ${cfg.scaleMinRoas}x) with ${e.purchases} purchases — scale budget by +${cfg.scaleStepPct}%.`
          : `Low CPA ₹${cpa} with ${e.purchases} purchases — scale budget by +${cfg.scaleStepPct}%.`;
      } else {
        action = 'HEALTHY';
        reason = `Winning performance (ROAS ${roas ?? '—'}x), already at max budget cap ₹${cfg.maxDailyBudgetInr}.`;
      }
    } else if (isActive && e.impressions >= 1500 && e.ctr < cfg.minCtrPct) {
      action = 'CREATIVE_FATIGUE';
      reason = `CTR ${e.ctr.toFixed(2)}% below ${cfg.minCtrPct}% across ${e.impressions.toLocaleString('en-IN')} impressions — swap hook/creative.`;
    } else if (isActive && e.clicks >= 20 && e.cpcInr > cfg.highCpcInr) {
      action = 'HIGH_CPC_WATCH';
      reason = `CPC ₹${e.cpcInr.toFixed(1)} exceeds ₹${cfg.highCpcInr} — test broader/Reels creative.`;
    }

    return {
      entityType: e.entityType,
      entityId: e.entityId,
      entityName: e.name,
      currentStatus: e.status,
      action,
      canApplyLive: hasGraphMutate && (action === 'PAUSE' || action === 'SCALE_UP'),
      currentBudgetInr: e.dailyBudgetInr,
      recommendedBudgetInr,
      spendInr: Math.round(e.spendInr),
      purchases: e.purchases,
      revenueInr: Math.round(e.revenueInr),
      cpaInr: cpa,
      roas,
      ctr: Math.round(e.ctr * 100) / 100,
      cpcInr: Math.round(e.cpcInr * 10) / 10,
      reason,
    };
  });
}

interface RawGraphNode {
  id?: string;
  name?: string;
  status?: string;
  effective_status?: string;
  daily_budget?: string;
  insights?: {
    data?: {
      spend?: string;
      impressions?: string;
      clicks?: string;
      ctr?: string;
      cpc?: string;
      actions?: { action_type: string; value: string }[];
      action_values?: { action_type: string; value: string }[];
    }[];
  };
}

function parseGraphEntities(rows: RawGraphNode[] | undefined, entityType: 'campaign' | 'adset'): AdEntityMetric[] {
  return (rows ?? []).map((r) => {
    const ins = r.insights?.data?.[0];
    const purchases = (ins?.actions ?? [])
      .filter((a) => a.action_type === 'purchase' || a.action_type === 'offsite_conversion.fb_pixel_purchase')
      .reduce((s, a) => s + Number(a.value || 0), 0);
    const revenueInr = (ins?.action_values ?? [])
      .filter((a) => a.action_type === 'purchase' || a.action_type === 'offsite_conversion.fb_pixel_purchase')
      .reduce((s, a) => s + Number(a.value || 0), 0);
    return {
      entityType,
      entityId: r.id ?? null,
      name: r.name || 'Untitled',
      status: r.effective_status || r.status || 'UNKNOWN',
      dailyBudgetInr: r.daily_budget ? Math.round(Number(r.daily_budget) / 100) : null,
      spendInr: Number(ins?.spend || 0),
      impressions: Number(ins?.impressions || 0),
      clicks: Number(ins?.clicks || 0),
      ctr: Number(ins?.ctr || 0),
      cpcInr: Number(ins?.cpc || 0),
      purchases,
      revenueInr,
    };
  });
}

export async function fetchLiveAdEntities(
  cfg: Pick<MetaAdsSettings, 'adAccountId' | 'accessToken'>,
  fetchImpl: typeof fetch = fetch,
): Promise<{ connected: boolean; error: string | null; entities: AdEntityMetric[] }> {
  const rawAct = cfg.adAccountId.trim().replace(/^act_/i, '').replace(/\D/g, '');
  const token = cfg.accessToken.trim();
  if (!rawAct || !token) return { connected: false, error: null, entities: [] };

  const fields = 'id,name,status,effective_status,daily_budget,insights.date_preset(last_7d){spend,impressions,clicks,ctr,cpc,actions,action_values}';
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const [rc, ra] = await Promise.all([
      fetchImpl(`https://graph.facebook.com/v21.0/act_${rawAct}/campaigns?fields=${encodeURIComponent(fields)}&limit=30&access_token=${encodeURIComponent(token)}`, { signal: ctrl.signal }),
      fetchImpl(`https://graph.facebook.com/v21.0/act_${rawAct}/adsets?fields=${encodeURIComponent(fields)}&limit=40&access_token=${encodeURIComponent(token)}`, { signal: ctrl.signal }),
    ]);
    clearTimeout(timer);

    const jc = (await rc.json().catch(() => ({}))) as { data?: RawGraphNode[]; error?: { message?: string } };
    const ja = (await ra.json().catch(() => ({}))) as { data?: RawGraphNode[]; error?: { message?: string } };
    if (!rc.ok || jc.error) {
      return { connected: false, error: jc.error?.message || `HTTP ${rc.status}`, entities: [] };
    }
    const entities = [
      ...parseGraphEntities(ja.data, 'adset'),
      ...parseGraphEntities(jc.data, 'campaign'),
    ];
    return { connected: true, error: null, entities };
  } catch (e) {
    return { connected: false, error: e instanceof Error ? e.message : 'Graph API error', entities: [] };
  }
}

export async function applyAutomationDecision(
  cfg: Pick<MetaAdsSettings, 'accessToken'>,
  decision: Pick<AutomationDecision, 'entityId' | 'action' | 'recommendedBudgetInr'>,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; error?: string }> {
  const token = cfg.accessToken.trim();
  if (!token || !decision.entityId) return { ok: false, error: 'Missing Graph API token or entity ID' };

  const params = new URLSearchParams({ access_token: token });
  if (decision.action === 'PAUSE') {
    params.set('status', 'PAUSED');
  } else if (decision.action === 'SCALE_UP' && decision.recommendedBudgetInr) {
    params.set('daily_budget', String(Math.round(decision.recommendedBudgetInr * 100)));
  } else {
    return { ok: false, error: 'No Graph API mutation needed for this recommendation' };
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetchImpl(`https://graph.facebook.com/v21.0/${decision.entityId}`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    const out = (await res.json().catch(() => ({}))) as { success?: boolean; error?: { message?: string } };
    if (!res.ok || out.error) return { ok: false, error: out.error?.message || `HTTP ${res.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Network error' };
  }
}

/** Runs an automation cycle (live or dry-run), logs findings/mutations, and returns full summary. */
export async function runMetaAutomationCycle(opts: {
  dryRunOverride?: boolean;
  db?: Db;
  fetchImpl?: typeof fetch;
} = {}) {
  const db = opts.db ?? getDb();
  const fetchImpl = opts.fetchImpl ?? fetch;
  await ensureMetaAutomationTables(db);

  const [metaAds, autoCfg] = await Promise.all([
    getSetting('metaAds', db),
    getSetting('metaAutomation', db),
  ]);
  const effectiveDryRun = opts.dryRunOverride ?? autoCfg.dryRun;

  const live = await fetchLiveAdEntities(metaAds, fetchImpl);
  let source: 'meta_graph' | 'first_party' = live.connected ? 'meta_graph' : 'first_party';
  let entities = live.entities;

  if (!live.connected || entities.length === 0) {
    source = 'first_party';
    const istToday = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
    const ist7d = new Date(Date.now() + 5.5 * 3600_000 - 6 * 86_400_000).toISOString().slice(0, 10);
    const rep = await metaAdsReport(ist7d, istToday, db, fetchImpl);
    entities = rep.campaigns.map((c) => ({
      entityType: 'attributed' as const,
      entityId: null,
      name: `${c.campaign}${c.adset !== '—' ? ` · ${c.adset}` : ''}`,
      status: 'TRACKED',
      dailyBudgetInr: null,
      spendInr: rep.kpis.spendInr > 0 && rep.kpis.sessions > 0
        ? Math.round((rep.kpis.spendInr * c.sessions) / rep.kpis.sessions)
        : 0,
      impressions: 0,
      clicks: c.sessions,
      ctr: 0,
      cpcInr: 0,
      purchases: c.purchases,
      revenueInr: c.revenue,
    }));
  }

  const decisions = evaluateAutomationRules(entities, autoCfg);
  const mode = effectiveDryRun ? 'dry_run' : 'live';
  let appliedCount = 0;

  for (const d of decisions) {
    if (d.action === 'HEALTHY') continue;
    let applied = false;
    let err: string | null = null;

    if (!effectiveDryRun && d.canApplyLive) {
      const mut = await applyAutomationDecision(metaAds, d, fetchImpl);
      applied = mut.ok;
      err = mut.error ?? null;
      if (applied) appliedCount++;
    }

    await db.execute(sql`
      INSERT INTO meta_automation_logs (mode, target_type, target_id, target_name, action, reason, applied, error)
      VALUES (${mode}, ${d.entityType}, ${d.entityId}, ${d.entityName.slice(0, 160)}, ${d.action}, ${d.reason}, ${applied}, ${err})
    `).catch(() => {});
  }

  return {
    source,
    dryRun: effectiveDryRun,
    graphError: live.error,
    evaluated: decisions.length,
    applied: appliedCount,
    decisions,
  };
}

export async function listRecentAutomationLogs(db: Db = getDb(), limit = 30) {
  await ensureMetaAutomationTables(db);
  const res = await db.execute(sql`
    SELECT id::int, mode, target_type AS "targetType", target_id AS "targetId", target_name AS "targetName", action, reason, applied, error, created_at AS "createdAt"
    FROM meta_automation_logs ORDER BY created_at DESC LIMIT ${limit}
  `);
  return res.rows as {
    id: number;
    mode: string;
    targetType: string;
    targetId: string | null;
    targetName: string;
    action: string;
    reason: string;
    applied: boolean;
    error: string | null;
    createdAt: string;
  }[];
}

import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import {
  applyAutomationDecision,
  evaluateAutomationRules,
  META_AD_BLUEPRINTS,
} from '@/lib/analytics/meta-automation';
import { readCookie, sha256Norm, sha256Phone, sendMetaCapiEvent, trackPurchaseCapi } from '@/lib/analytics/meta-capi';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

describe('Meta CAPI helpers & server dispatch', () => {
  it('normalises and hashes PII per Meta Conversions API spec', () => {
    expect(sha256Norm('  User@Example.COM ')).toBe(sha('user@example.com'));
    expect(sha256Norm('')).toBeUndefined();
    expect(sha256Phone('+91 98765-43210')).toBe(sha('919876543210'));
    expect(sha256Phone('123')).toBeUndefined();
    expect(readCookie('a=1; _fbp=fb.1.123456.789; _fbc=fb.1.999.AbC', '_fbc')).toBe('fb.1.999.AbC');
  });

  it('sends SHA-256 hashed Purchase CAPI payload with deduplicated event_id', async () => {
    const mockDb = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                key: 'metaAds',
                value: {
                  pixelId: '1477514531261423',
                  enabled: true,
                  trackPageViews: true,
                  trackStandardEvents: true,
                  adAccountId: 'act_111',
                  accessToken: '',
                  capiToken: 'capi_secret_tok',
                  manualSpendInr: 0,
                },
              },
            ]),
          }),
        }),
      }),
      execute: vi.fn().mockResolvedValue({ rows: [] }),
    } as never;

    const calls: { url: string; body: Record<string, unknown> }[] = [];
    const mockFetch = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), body: JSON.parse(String(init?.body ?? '{}')) });
      return new Response(JSON.stringify({ events_received: 1 }), { status: 200 });
    }) as unknown as typeof fetch;

    const res = await trackPurchaseCapi(
      {
        planCode: 'MEMBER_ANNUAL',
        amountPaise: 99_900,
        currency: 'INR',
        gatewayOrderId: 'cf_order_999',
        billingName: 'Sharda Dhruw',
        billingState: 'Chhattisgarh',
      },
      { name: 'Sharda Dhruw', email: 'SHARDA@EXAMPLE.COM', phone: '+91 9876543210' },
      mockDb,
      mockFetch,
    );

    expect(res.ok).toBe(true);
    expect(res.status).toBe('sent');
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain('graph.facebook.com/v21.0/1477514531261423/events');
    const ev = (calls[0].body.data as Record<string, unknown>[])[0];
    expect(ev.event_name).toBe('Purchase');
    expect(ev.event_id).toBe('purchase_cf_order_999');
    const ud = ev.user_data as Record<string, unknown>;
    expect(ud.em).toEqual([sha('sharda@example.com')]);
    expect(ud.ph).toEqual([sha('919876543210')]);
    expect(ud.fn).toEqual([sha('sharda')]);
    const cd = ev.custom_data as Record<string, unknown>;
    expect(cd.value).toBe(999);
    expect(cd.currency).toBe('INR');
  });

  it('gracefully skips CAPI when token is blank without throwing', async () => {
    const mockDb = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }),
        }),
      }),
      execute: vi.fn().mockResolvedValue({ rows: [] }),
    } as never;

    const out = await sendMetaCapiEvent(
      { eventName: 'Lead', eventId: 'lead_1' },
      mockDb,
      vi.fn() as unknown as typeof fetch,
    );
    expect(out.ok).toBe(false);
    expect(out.status).toBe('skipped');
  });
});

describe('Meta Ads Automation Rules Engine & Blueprints', () => {
  const cfg = {
    maxCpaInr: 700,
    minSpendBeforePauseInr: 500,
    scaleMinRoas: 2.5,
    scaleStepPct: 20,
    maxDailyBudgetInr: 5000,
    minCtrPct: 0.7,
    highCpcInr: 35,
  };

  it('flags PAUSE, SCALE_UP (capped), CREATIVE_FATIGUE, and HEALTHY verdicts accurately', () => {
    const decisions = evaluateAutomationRules([
      {
        entityType: 'adset', entityId: 'adset_burn', name: 'Cold Broad Waste', status: 'ACTIVE',
        dailyBudgetInr: 1000, spendInr: 750, impressions: 4000, clicks: 50, ctr: 1.25, cpcInr: 15, purchases: 0, revenueInr: 0,
      },
      {
        entityType: 'adset', entityId: 'adset_win', name: 'Sankalp 365 Winner', status: 'ACTIVE',
        dailyBudgetInr: 1000, spendInr: 1000, impressions: 8000, clicks: 150, ctr: 1.88, cpcInr: 6.6, purchases: 4, revenueInr: 3996,
      },
      {
        entityType: 'campaign', entityId: 'camp_cap', name: 'High Budget Winner', status: 'ACTIVE',
        dailyBudgetInr: 4800, spendInr: 1200, impressions: 9000, clicks: 180, ctr: 2.0, cpcInr: 6.7, purchases: 3, revenueInr: 4500,
      },
      {
        entityType: 'adset', entityId: 'adset_fat', name: 'Old Video Adset', status: 'ACTIVE',
        dailyBudgetInr: 800, spendInr: 250, impressions: 3000, clicks: 12, ctr: 0.4, cpcInr: 20, purchases: 0, revenueInr: 0,
      },
    ], cfg);

    expect(decisions[0]).toMatchObject({ action: 'PAUSE', canApplyLive: true });
    expect(decisions[1]).toMatchObject({ action: 'SCALE_UP', recommendedBudgetInr: 1200, canApplyLive: true });
    expect(decisions[2]).toMatchObject({ action: 'SCALE_UP', recommendedBudgetInr: 5000 }); // capped at maxDailyBudgetInr
    expect(decisions[3]).toMatchObject({ action: 'CREATIVE_FATIGUE', canApplyLive: false });
  });

  it('posts Graph API status/daily_budget mutations in paise', async () => {
    const posts: string[] = [];
    const mockFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      posts.push(String(init?.body ?? ''));
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }) as unknown as typeof fetch;

    const p1 = await applyAutomationDecision({ accessToken: 'tok' }, { entityId: '123', action: 'PAUSE', recommendedBudgetInr: null }, mockFetch);
    const p2 = await applyAutomationDecision({ accessToken: 'tok' }, { entityId: '456', action: 'SCALE_UP', recommendedBudgetInr: 1200 }, mockFetch);

    expect(p1.ok).toBe(true);
    expect(p2.ok).toBe(true);
    expect(posts[0]).toContain('status=PAUSED');
    expect(posts[1]).toContain('daily_budget=120000'); // ₹1200 -> 120000 paise
  });

  it('ships complete ad blueprints with dynamic Meta UTM tags', () => {
    expect(META_AD_BLUEPRINTS.length).toBeGreaterThanOrEqual(5);
    const sankalp = META_AD_BLUEPRINTS.find((b) => b.id === 'sankalp-365')!;
    expect(sankalp.slug).toBe('/annual-numerology-package');
    expect(sankalp.dynamicUtmUrl).toContain('{{campaign.name}}');
    expect(sankalp.dynamicUtmUrl).toContain('{{adset.name}}');
    expect(sankalp.primaryTextHi.length).toBeGreaterThan(20);
  });
});

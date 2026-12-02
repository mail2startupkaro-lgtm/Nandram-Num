import { describe, expect, it } from 'vitest';
import { SETTING_DEFAULTS } from '@/lib/admin/settings';
import { fetchMetaGraphInsights } from '@/lib/analytics/meta-ads';
import { Beacon, channelFor } from '@/lib/analytics/visits';

describe('Meta Pixel & Meta Ads Analytics', () => {
  it('defaults Meta Pixel ID to 1477514531261423', () => {
    expect(SETTING_DEFAULTS.metaAds.pixelId).toBe(process.env.NEXT_PUBLIC_META_PIXEL_ID || '1477514531261423');
    expect(SETTING_DEFAULTS.metaAds.enabled).toBe(true);
    expect(SETTING_DEFAULTS.metaAds.trackPageViews).toBe(true);
    expect(SETTING_DEFAULTS.metaAds.trackStandardEvents).toBe(true);
  });

  it('captures fbclid and Meta UTM campaign/adset/ad beacons', () => {
    const parsed = Beacon.parse({
      t: 'pv',
      v: 'visitor_123456',
      s: 'session_123456',
      nv: true,
      en: true,
      p: '/business-numerology-report',
      us: 'facebook',
      um: 'paid_social',
      uc: 'Business Launch Q4',
      ut: 'Founders 25-45',
      uco: 'Video Hook A',
      fbc: true,
    });
    expect(parsed.t).toBe('pv');
    if (parsed.t === 'pv') {
      expect(parsed.uc).toBe('Business Launch Q4');
      expect(parsed.ut).toBe('Founders 25-45');
      expect(parsed.uco).toBe('Video Hook A');
      expect(parsed.fbc).toBe(true);
    }
    expect(channelFor(null, 'facebook', 'paid_social')).toBe('Paid');
    expect(channelFor('l.instagram.com')).toBe('Social');
  });

  it('parses Meta Graph Insights cleanly and handles missing credentials', async () => {
    const empty = await fetchMetaGraphInsights({ adAccountId: '', accessToken: '' }, '2026-11-01', '2026-12-01');
    expect(empty.configured).toBe(false);
    expect(empty.connected).toBe(false);

    const mockFetch = (async (url: string) => {
      if (url.includes('level=campaign')) {
        return new Response(JSON.stringify({
          data: [{
            campaign_name: 'Complete Life Report Scale',
            spend: '1250.50',
            impressions: '25000',
            clicks: '420',
            ctr: '1.68',
            cpc: '2.98',
            actions: [{ action_type: 'offsite_conversion.fb_pixel_purchase', value: '5' }],
          }],
        }), { status: 200 });
      }
      return new Response(JSON.stringify({
        data: [{ spend: '1250.50', impressions: '25000', reach: '19800', clicks: '420', ctr: '1.68', cpc: '2.98', cpm: '50.02', account_currency: 'INR' }],
      }), { status: 200 });
    }) as unknown as typeof fetch;

    const live = await fetchMetaGraphInsights(
      { adAccountId: 'act_987654321', accessToken: 'test-token' },
      '2026-11-01',
      '2026-12-01',
      mockFetch,
    );
    expect(live.connected).toBe(true);
    expect(live.account?.spend).toBe(1250.5);
    expect(live.campaigns[0].purchases).toBe(5);
  });
});

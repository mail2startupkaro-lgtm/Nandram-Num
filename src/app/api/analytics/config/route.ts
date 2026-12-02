import { getSetting } from '@/lib/admin/settings';
import { json } from '@/lib/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const [analytics, metaAds] = await Promise.all([getSetting('analytics'), getSetting('metaAds')]);
  return json({
    measurementId: analytics.measurementId || process.env.NEXT_PUBLIC_GA_ID || '',
    gtmId: analytics.gtmId || process.env.NEXT_PUBLIC_GTM_ID || 'GTM-NPNKXF4B',
    enabled: analytics.enabled,
    trackPageViews: analytics.trackPageViews,
    trackReadings: analytics.trackReadings,
    trackCheckouts: analytics.trackCheckouts,
    trackPdfDownloads: analytics.trackPdfDownloads,
    trackServices: analytics.trackServices,
    metaPixelId: metaAds.pixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID || '1477514531261423',
    metaEnabled: metaAds.enabled,
    metaTrackPageViews: metaAds.trackPageViews,
    metaTrackStandardEvents: metaAds.trackStandardEvents,
  });
}

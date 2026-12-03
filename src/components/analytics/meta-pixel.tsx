'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { trackMeta } from '@/lib/client/analytics';

/**
 * Meta (Facebook / Instagram) Pixel for Meta Ads (default ID: 1477514531261423, overridable via NEXT_PUBLIC_META_PIXEL_ID
 * or Admin → Meta Ads Analytics). Initial PageView fires from RootLayout `<head>`; this component handles client-side
 * Next.js route changes and ViewContent events cleanly without double-counting the initial load. Never runs on admin/account routes.
 */
const DEFAULT_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID || '1477514531261423').replace(/\D/g, '');
const PRIVATE = /^\/(admin|888|account|dashboard|settings)(\/|$)/;

const SERVICE_PATHS = [
  'annual-numerology-package',
  'annual-package',
  'personal-numerology-report',
  'complete-life-report',
  'name-numerology',
  'name-correction',
  'lo-shu-grid',
  'lo-shu-grid-analysis',
  'mobile-number-numerology',
  'lucky-mobile-number',
  'baby-name-numerology',
  'couple-compatibility-report',
  'business-name-numerology',
  'business-numerology-report',
  'business-compatibility-numerology',
  'business-compatibility-report',
  'personal-year-consultancy',
  'signature-analysis',
  'destiny-matrix-analysis',
  'pythagorean-birth-chart',
  'find-your-angel-number',
  'reading',
  'services',
  'pricing',
];

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...a: unknown[]) => void; queue: unknown[]; push: unknown; loaded: boolean; version: string };

function ensurePixelInstalled(pixelId: string): boolean {
  const w = window as unknown as { fbq?: Fbq; _fbq?: Fbq; __mnPixelInit?: string };
  if (w.fbq) {
    if (pixelId && pixelId !== DEFAULT_PIXEL_ID && w.__mnPixelInit !== pixelId) {
      w.fbq('init', pixelId);
      w.__mnPixelInit = pixelId;
    }
    return true;
  }
  const n = function (...args: unknown[]) {
    if (n.callMethod) n.callMethod(...args);
    else n.queue.push(args);
  } as Fbq;
  n.push = n;
  n.loaded = true;
  n.version = '2.0';
  n.queue = [];
  w.fbq = n;
  w._fbq = n;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);
  n('init', pixelId);
  w.__mnPixelInit = pixelId;
  return false;
}

export function MetaPixel() {
  const pathname = usePathname();
  const last = React.useRef<string | null>(null);
  const [cfg, setCfg] = React.useState<{ pixelId: string; enabled: boolean; trackPageViews: boolean; trackStandardEvents: boolean }>({
    pixelId: DEFAULT_PIXEL_ID,
    enabled: true,
    trackPageViews: true,
    trackStandardEvents: true,
  });

  React.useEffect(() => {
    fetch('/api/analytics/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { metaPixelId?: string; metaEnabled?: boolean; metaTrackPageViews?: boolean; metaTrackStandardEvents?: boolean } | null) => {
        if (!d) return;
        setCfg({
          pixelId: (d.metaPixelId || DEFAULT_PIXEL_ID).replace(/\D/g, '') || DEFAULT_PIXEL_ID,
          enabled: d.metaEnabled ?? true,
          trackPageViews: d.metaTrackPageViews ?? true,
          trackStandardEvents: d.metaTrackStandardEvents ?? true,
        });
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    if (!cfg.enabled || !cfg.pixelId || !pathname || PRIVATE.test(pathname) || last.current === pathname) return;
    const prev = last.current;
    last.current = pathname;
    try {
      const alreadyLoaded = ensurePixelInstalled(cfg.pixelId);
      if (cfg.trackPageViews && (prev !== null || !alreadyLoaded)) {
        window.fbq?.('track', 'PageView');
      }
      const seg = pathname.replace(/^\/+|\/+$/g, '').split('/')[0] ?? '';
      if (cfg.trackStandardEvents && SERVICE_PATHS.includes(seg)) {
        trackMeta('ViewContent', { content_name: seg, content_type: 'product' });
      }
    } catch {
      /* never block the page */
    }
  }, [pathname, cfg]);

  return null;
}

'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Sparkles, X } from 'lucide-react';
import { Bi } from '@/components/i18n/bi';
import { SOCIAL_PROOF_CLIENTS } from '@/lib/social-proof-clients';

/**
 * Floating social-proof toast showing recent verified purchases (500 male & female clients with city & service).
 * Positioned above the bottom-left eBook badge on desktop and top-right on mobile to avoid overlapping other widgets.
 */
export function RecentPurchasePopup({ bookHref = '#book' }: { bookHref?: string }) {
  const [dismissed, setDismissed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(Math.floor(Math.random() * SOCIAL_PROOF_CLIENTS.length));
  }, []);

  useEffect(() => {
    if (dismissed) return;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let nextTimer: ReturnType<typeof setTimeout> | undefined;

    const showInitial = setTimeout(() => {
      setVisible(true);
      hideTimer = setTimeout(() => setVisible(false), 5200);
    }, 2500);

    const cycle = setInterval(() => {
      setIndex((prev) => (prev + 1 + Math.floor(Math.random() * 17)) % SOCIAL_PROOF_CLIENTS.length);
      setVisible(true);
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => setVisible(false), 5200);
    }, 8200);

    return () => {
      clearTimeout(showInitial);
      clearInterval(cycle);
      if (hideTimer) clearTimeout(hideTimer);
      if (nextTimer) clearTimeout(nextTimer);
    };
  }, [dismissed]);

  if (dismissed) return null;

  const client = SOCIAL_PROOF_CLIENTS[index];

  return (
    <aside
      aria-live="polite"
      aria-label="Recent booking"
      className={`print:hidden fixed top-20 right-3 z-30 w-[calc(100vw-24px)] max-w-[310px] transition-all duration-500 md:top-auto md:bottom-24 md:left-5 md:right-auto ${
        visible ? 'translate-y-0 opacity-100 scale-100' : 'pointer-events-none translate-y-3 opacity-0 scale-95'
      }`}
    >
      <div className="relative flex items-start gap-3 rounded-2xl border border-gold/45 bg-gradient-to-br from-[#1d1029]/95 via-[#2a1333]/95 to-[#160b21]/95 p-3 pr-8 text-xs shadow-[0_10px_35px_rgba(0,0,0,0.55),0_0_24px_hsl(var(--gold)/0.25)] backdrop-blur-md">
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss notification"
          className="absolute right-2 top-2 rounded-full p-1 text-muted-foreground hover:bg-gold/15 hover:text-foreground transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold/50 bg-gold/15 text-gold">
          <Sparkles className="h-4 w-4" />
          <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-background p-0.5">
            <CheckCircle2 className="h-3 w-3 text-success" />
          </span>
        </div>

        <a href={bookHref} className="min-w-0 flex-1 space-y-0.5 group">
          <p className="font-semibold text-foreground leading-snug group-hover:text-gold transition-colors">
            <span>{client.name}</span>{' '}
            <span className="inline-flex items-center gap-0.5 font-normal text-muted-foreground">
              <MapPin className="h-3 w-3 text-gold/80 shrink-0" />
              {client.city}
            </span>
          </p>
          <p className="text-[11px] text-foreground/85 leading-snug">
            <Bi
              en={<>Purchased <span className="font-semibold text-gold">{client.serviceEn}</span></>}
              hi={<>ने <span className="font-semibold text-gold">{client.serviceHi}</span> बुक की</>}
            />
          </p>
          <p className="text-[10px] font-medium text-success/90 flex items-center gap-1 pt-0.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            <Bi
              en={`${client.minsAgo} mins ago · Verified order`}
              hi={`${client.minsAgo} मिनट पहले · सत्यापित ऑर्डर`}
            />
          </p>
        </a>
      </div>
    </aside>
  );
}

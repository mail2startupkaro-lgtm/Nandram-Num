'use client';

import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Sparkles } from 'lucide-react';
import { Bi } from '@/components/i18n/bi';

const TARGET_COUNT = 17750;

/**
 * High-focus animated milestone banner highlighting 17,750+ delivered reports.
 */
export function DeliveredReportsBanner() {
  const [count, setCount] = useState(16950);

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const duration = 1500;
    const from = 16950;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(from + (TARGET_COUNT - from) * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-gold/60 bg-gradient-to-r from-gold/20 via-[#2a1433]/90 to-gold/15 px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_0_32px_hsl(var(--gold)/0.28)]">
      {/* Subtle animated cosmic sheen */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 animate-shimmer bg-[length:200%_100%] bg-gradient-to-r from-transparent via-gold/15 to-transparent"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-gold/60 bg-gold/20 text-gold shadow-[0_0_18px_hsl(var(--gold)/0.4)]">
            <Award className="h-6 w-6 animate-pulse" />
            <span className="absolute -right-1 -top-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-300 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-400" />
            </span>
          </div>

          <div className="leading-tight">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
                <Bi en="Delivered More Than" hi="डिलीवर की गई" />
              </span>
              <span className="font-cinzel text-3xl sm:text-5xl font-extrabold tracking-tight gold-text drop-shadow-[0_2px_14px_hsl(var(--gold)/0.55)]">
                {count.toLocaleString('en-IN')}+
              </span>
              <span className="font-cinzel text-xl sm:text-2xl font-bold text-foreground">
                <Bi en="Reports" hi="रिपोर्ट्स" />
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm text-foreground/85">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-success" />
              <Bi
                en="Trusted by 17,750+ clients across India & 28+ countries · 100% personalized"
                hi="भारत और 28+ देशों में 17,750+ संतुष्ट ग्राहक · 100% व्यक्तिगत विश्लेषण"
              />
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-background/60 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gold shadow-inner">
          <Sparkles className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '5s' }} />
          <Bi en="Verified Milestone" hi="प्रमाणित परिणाम" />
        </span>
      </div>
    </div>
  );
}

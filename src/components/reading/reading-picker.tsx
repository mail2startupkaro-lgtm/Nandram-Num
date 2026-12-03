'use client';
import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Baby, Briefcase, Crown, Orbit, Sigma, Building2, CalendarDays, Gift, Grid3x3, Heart, Landmark, MessageCircle, PenLine, Signature, Smartphone, Sparkles, UserRound, type LucideIcon } from 'lucide-react';
import { useApp } from '@/components/layout/providers';
import { buttonVariants } from '@/components/ui/button';
import { api } from '@/lib/client/api';
import { formatMoney } from '@/lib/billing/currency';
import { useDisplayCurrency } from '@/lib/client/currency';
import { servicePageByCode } from '@/lib/service-pages';
import type { PublicService } from '@/components/services/book-service';
import { DeliveredReportsBanner } from '@/components/services/delivered-reports-banner';
import { RecentPurchasePopup } from '@/components/services/recent-purchase-popup';
import { FLOW } from './labels';

export const SERVICE_ICON: Record<string, LucideIcon> = {
  SVC_PERSONAL_REPORT: UserRound, SVC_NAME_CORRECTION: PenLine, SVC_MOBILE_NUMBER: Smartphone, SVC_BABY_NAME: Baby, SVC_LOSHU: Grid3x3,
  SVC_COUPLE: Heart, SVC_BUSINESS_NAME: Building2, SVC_BUSINESS_COMPAT: Briefcase, SVC_BUSINESS_COMPLETE: Landmark, SVC_PERSONAL_YEAR: CalendarDays, SVC_SIGNATURE: Signature, SVC_DESTINY_MATRIX: Orbit, SVC_BIRTH_CHART: Sigma, SVC_ANGEL_NUMBER: Sparkles,
};

export const inr = (p: number) => `₹${(p / 100).toLocaleString('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** Offer price (and struck-through real price) in the visitor's display currency. */
export function priceOf(s: PublicService, usd: boolean) {
  if (!s.payable || !s.pricePaise) return null;
  if (usd && s.usdCents) return { fee: formatMoney(s.usdCents, 'USD'), mrp: s.usdMrpCents && s.usdMrpCents > s.usdCents ? formatMoney(s.usdMrpCents, 'USD') : null, off: s.usdMrpCents && s.usdMrpCents > s.usdCents ? Math.round((1 - s.usdCents / s.usdMrpCents) * 100) : 0 };
  return { fee: inr(s.pricePaise), mrp: s.mrpPaise && s.mrpPaise > s.pricePaise ? inr(s.mrpPaise) : null, off: s.mrpPaise && s.mrpPaise > s.pricePaise ? Math.round((1 - s.pricePaise / s.mrpPaise) * 100) : 0 };
}

/** Short "we will ask for" list per reading. */
function asks(s: PublicService, lang: 'en' | 'hi') {
  const short: Record<string, string> = lang === 'hi'
    ? { clientName: 'नाम', dob: 'जन्म तिथि', gender: 'लिंग', maritalStatus: 'विवाह', tob: 'जन्म समय', pob: 'जन्म स्थान', mobile: 'मोबाइल', currentName: s.code === 'SVC_SIGNATURE' ? 'हस्ताक्षर-नाम' : s.code === 'SVC_BUSINESS_NAME' ? 'व्यवसाय नाम' : 'वर्तमान नाम', parents: 'माता-पिता', letters: 'अक्षर', partnerName: 'जीवनसाथी', businesses: 'व्यवसाय', businessName: 'व्यवसाय नाम', launchDate: 'शुरुआत तिथि', partners: 'साझेदार', brand: 'ब्रांड', city: 'शहर', state: 'राज्य', email: 'ईमेल', profession: 'पेशा', concerns: 'चिंताएँ', language: 'भाषा', challenges: 'समस्याएँ व चुनौतियाँ', questions: 'प्रश्न' }
    : { clientName: 'Name', dob: 'Date of birth', gender: 'Gender', maritalStatus: 'Marriage', tob: 'Birth time', pob: 'Birth place', mobile: 'Mobile', currentName: s.code === 'SVC_SIGNATURE' ? 'Signed name' : s.code === 'SVC_BUSINESS_NAME' ? 'Business names' : 'Current name', parents: 'Parents', letters: 'Letters', partnerName: 'Partner', businesses: 'Businesses', businessName: 'Business names', launchDate: 'Opening date', partners: 'Partners', brand: 'Brand', city: 'City', state: 'State', email: 'Email', profession: 'Profession', concerns: 'Concerns', language: 'Language', challenges: 'Problems & Challenges', questions: 'Questions' };
  return s.intake.filter((k) => k !== 'partnerDob').map((k) => short[k] ?? k);
}

export interface AnnualCardPricing {
  inr: { price: number; real: number; percent: number };
  usd: { price: number; real: number; percent: number } | null;
}

const DEFAULT_ANNUAL_PRICING: AnnualCardPricing = {
  inr: { price: 99_900, real: 2_49_900, percent: 60 },
  usd: { price: 29_00, real: 59_00, percent: 51 },
};

/** Step 1 of "Get your reading": choose the type of reading. */
export function ReadingPicker({
  onPick,
  initialServices,
  annualPricing = DEFAULT_ANNUAL_PRICING,
}: {
  onPick: (code: string) => void;
  initialServices?: PublicService[];
  annualPricing?: AnnualCardPricing;
}) {
  const { lang } = useApp();
  const t = FLOW[lang];
  const usd = useDisplayCurrency() === 'USD';
  const hasInitial = Boolean(initialServices && initialServices.length > 0);
  const [list, setList] = React.useState<PublicService[] | null>(hasInitial ? initialServices! : null);
  React.useEffect(() => {
    if (hasInitial) return;
    api<{ services: PublicService[] }>('/api/services').then((r) => setList(r.services)).catch(() => setList([]));
  }, [hasInitial]);

  return (
    <div className="container max-w-6xl py-8 sm:py-12">
      <div className="mx-auto mb-6 max-w-2xl text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">{t.pickKicker}</p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">{t.pickTitle}</h1>
        <p className="mt-3 text-muted-foreground">{t.pickSub}</p>
      </div>
      <div className="mx-auto mb-6 max-w-3xl">
        <DeliveredReportsBanner />
      </div>
      <StepBar step={0} />
      <div id="reading-grid" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article
          style={{ '--d': '0s' } as React.CSSProperties}
          className="cz-card cz-mod cz-ex group relative flex flex-col !rounded-xl border !border-success/40 !p-5 transition-all duration-300 hover:-translate-y-1.5 hover:!border-success/80"
        >
          <button type="button" onClick={() => onPick('free')} className="absolute inset-0 z-0 rounded-xl focus:outline-none" aria-label={t.free} tabIndex={-1} />
          <span className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success">{t.freeTag}</span>
          <span className="cz-ic cz-ex-ic relative z-10 !mb-3 !border-success/40 !text-success"><Gift className="h-6 w-6" aria-hidden /></span>
          <h2 className="relative z-10 font-serif text-lg font-semibold transition-colors group-hover:text-success">{t.free}</h2>
          <p className="relative z-10 mt-1 flex-1 text-sm text-muted-foreground">{t.freeShort}</p>
          <p className="relative z-10 mt-3 font-serif text-2xl font-bold text-success">{lang === 'hi' ? '₹0' : 'Free'}</p>
          <button type="button" onClick={() => onPick('free')} className={buttonVariants({ variant: 'outline', className: 'relative z-10 mt-4 w-full' })}>{t.freeCta}</button>
        </article>
        {(() => {
          const ap = usd && annualPricing.usd ? annualPricing.usd : annualPricing.inr;
          const ac = usd && annualPricing.usd ? 'USD' : 'INR';
          return (
            <article
              style={{ '--d': '0.4s' } as React.CSSProperties}
              className="cz-card cz-mod cz-ex group relative flex flex-col !rounded-xl border-2 !border-gold/70 bg-gold/5 !p-5 transition-all duration-300 hover:-translate-y-1.5 hover:!border-gold"
            >
              <Link href="/annual-numerology-package" className="absolute inset-0 z-0 rounded-xl focus:outline-none" aria-label="Sankalp 365 Annual Numerology Suite" tabIndex={-1} />
              {ap.percent > 0 && (
                <span className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-black">
                  {ap.percent}% {t.off}
                </span>
              )}
              <span className="cz-ic cz-ex-ic relative z-10 !mb-3 !border-gold/60 !text-gold"><Crown className="h-6 w-6" aria-hidden /></span>
              <h2 className="relative z-10 pr-14 font-serif text-lg font-semibold leading-snug text-gold transition-colors">
                {lang === 'hi' ? 'संकल्प 365 · वार्षिक अंकज्योतिष पैकेज' : 'Sankalp 365 · Annual Numerology Suite'}
              </h2>
              <p className="relative z-10 mt-1 flex-1 text-sm text-muted-foreground">
                {lang === 'hi'
                  ? '365-दिन शुभ-अशुभ कैलेंडर, कार्य शुभारंभ मुहूर्त, नियम-आधारित पर्सनल असिस्टेंट, मेनिफेस्टेशन गाइड, .ics रिमाइंडर व उपाय।'
                  : '365-Day Good/Bad Calendar, Work Start Planner, Rules-Based Personal Assistant, Manifestation Guide, .ics Reminders & Expert Q&A.'}
              </p>
              <p className="relative z-10 mt-3 text-xs text-muted-foreground">
                <b className="text-foreground/80">{lang === 'hi' ? 'वैधता:' : 'Access:'}</b>{' '}
                {lang === 'hi' ? 'तुरंत स्वचालित · पूरे 365 दिन' : 'Instant automated · Valid 365 days'}
              </p>
              <div className="relative z-10 mt-3 flex items-baseline gap-2">
                <span className="font-serif text-2xl font-bold text-gold">{formatMoney(ap.price, ac)}</span>
                {ap.real > ap.price && <s className="text-sm text-muted-foreground">{formatMoney(ap.real, ac)}</s>}
                <span className="text-xs text-muted-foreground">/ {lang === 'hi' ? 'सदस्य / वर्ष' : 'yr'}</span>
              </div>
              <Link href="/annual-numerology-package" className={buttonVariants({ variant: 'gold', className: 'relative z-10 mt-4 w-full' })}>
                <Crown className="h-4 w-4" />
                {lang === 'hi' ? 'संकल्प 365 देखें' : 'Open Sankalp 365'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </article>
          );
        })()}
        {list === null && Array.from({ length: 5 }, (_, i) => <div key={i} className="h-64 animate-pulse rounded-xl bg-muted/40" />)}
        {list?.filter((s) => s.code !== 'SVC_SANKALP_365').map((s, i) => {
          const Icon = SERVICE_ICON[s.code] ?? Sparkles;
          const p = priceOf(s, usd);
          const text = s[lang];
          return (
            <article
              key={s.code}
              style={{ '--d': `${((i + 1) % 6) * 0.75}s` } as React.CSSProperties}
              className="cz-card cz-mod cz-ex group relative flex flex-col !rounded-xl border !border-gold/30 !p-5 transition-all duration-300 hover:-translate-y-1.5 hover:!border-gold/70"
            >
              <button type="button" onClick={() => onPick(s.code)} className="absolute inset-0 z-0 rounded-xl focus:outline-none" aria-label={text.name} tabIndex={-1} />
              {p?.off ? <span className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-black">{p.off}% {t.off}</span> : null}
              <span className="cz-ic cz-ex-ic relative z-10 !mb-3"><Icon className="h-6 w-6" aria-hidden /></span>
              <h2 className="relative z-10 pr-14 font-serif text-lg font-semibold leading-snug transition-colors group-hover:text-gold">{text.name}</h2>
              <p className="relative z-10 mt-1 flex-1 text-sm text-muted-foreground">{text.short}</p>
              <p className="relative z-10 mt-3 text-xs text-muted-foreground"><b className="text-foreground/80">{t.needs}:</b> {asks(s, lang).join(' · ')}</p>
              <p className="relative z-10 mt-1 text-xs text-muted-foreground"><b className="text-foreground/80">{t.delivery}:</b> {text.delivery}</p>
              <div className="relative z-10 mt-3 flex items-baseline gap-2">{p ? <><span className="font-serif text-2xl font-bold text-gold">{p.fee}</span>{p.mrp && <s className="text-sm text-muted-foreground">{p.mrp}</s>}</> : <span className="text-sm text-muted-foreground">{t.priceSoon}</span>}</div>
              {s.payable
                ? <button type="button" onClick={() => onPick(s.code)} className={buttonVariants({ variant: 'gold', className: 'relative z-10 mt-4 w-full' })}><Sparkles className="h-4 w-4" />{t.choose}</button>
                : <Link href="/contact?topic=service" className={buttonVariants({ variant: 'outline', className: 'relative z-10 mt-4 w-full' })}><MessageCircle className="h-4 w-4" />{t.enquire}</Link>}
            </article>
          );
        })}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-sm">
        <Link href="/services" className={buttonVariants({ variant: 'outline' })}>
          {lang === 'hi' ? 'सभी सेवाएँ और शुल्क देखें' : 'View All Services & Fees Page'} <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/annual-numerology-package" className={buttonVariants({ variant: 'gold' })}>
          <Crown className="h-4 w-4" /> {lang === 'hi' ? 'संकल्प 365 (वार्षिक पैकेज) खोलें' : 'Open Sankalp 365 (Annual Suite)'} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <RecentPurchasePopup bookHref="#reading-grid" />
    </div>
  );
}

/** Reading → Details → Account → Payment progress bar. */
export function StepBar({ step, skipAccount = false }: { step: number; skipAccount?: boolean }) {
  const { lang } = useApp();
  const steps = FLOW[lang].steps.filter((_, i) => !(skipAccount && i === 2));
  const at = skipAccount && step > 2 ? step - 1 : step;
  return (
    <ol className="mx-auto flex max-w-xl items-center justify-between gap-2" aria-label={lang === 'hi' ? 'चरण' : 'Steps'}>
      {steps.map((s, i) => (
        <li key={s} className="flex flex-1 items-center gap-2" aria-current={i === at ? 'step' : undefined}>
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${i < at ? 'bg-success text-white' : i === at ? 'bg-gold text-black' : 'border border-border text-muted-foreground'}`}>{i < at ? '✓' : i + 1}</span>
          <span className={`hidden text-xs sm:inline ${i === at ? 'font-semibold' : 'text-muted-foreground'}`}>{s}</span>
          {i < steps.length - 1 && <span className="h-px flex-1 bg-border" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

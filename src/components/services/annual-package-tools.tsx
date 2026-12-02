'use client';
import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle, Bot, Calendar, CheckCircle2, Crown, Lock, Sparkles, Star,
} from 'lucide-react';
import { useApp } from '@/components/layout/providers';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { FamilyPanel } from '@/components/account/family-panel';
import { api } from '@/lib/client/api';
import { toIsoDate, type PersonLite } from '@/lib/reading/intake';
import { analyseDob, todayIST, toIso, type Gender } from '@/lib/numerology';
import { buildAnnualCalendar, buildManifestationGuide } from '@/lib/member-care/agent';
import { formatMoney, type Currency } from '@/lib/billing/currency';
import { cn } from '@/lib/utils';

interface PriceSummary {
  inr: { price: number; real: number; percent: number };
  usd: { price: number; real: number; percent: number } | null;
  questionLimit: number;
}

/** Live interactive sample preview + member Annual Package activation panel. */
export function AnnualPackageInteractive({ pricing }: { pricing: PriceSummary }) {
  const { lang, me } = useApp();
  const hi = lang === 'hi';
  const L = (en: string, h: string) => (hi ? h : en);

  const [name, setName] = React.useState('Aarav Sharma');
  const [dob, setDob] = React.useState('1992-05-15');
  const [gender, setGender] = React.useState<Gender>('male');
  const [currency, setCurrency] = React.useState<Currency>('INR');

  React.useEffect(() => {
    try {
      const m = document.cookie.match(/(?:^|;\s*)mn_cur=(INR|USD)/);
      if (m?.[1] === 'USD' && pricing.usd) setCurrency('USD');
    } catch { /* ignore */ }
  }, [pricing.usd]);

  React.useEffect(() => {
    if (!me?.user) return;
    let id: string | null = null;
    try { id = new URLSearchParams(window.location.search).get('member'); } catch { /* ignore */ }
    if (!id) return;
    api<{ people: (PersonLite & { id: string })[] }>('/api/people').then((res) => {
      const target = res.people.find((p) => p.id === id);
      if (target) {
        setName(target.fullName);
        setDob(toIsoDate(target.dob));
        setGender(target.gender);
      }
    }).catch(() => {});
  }, [me?.user]);

  const preview = React.useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
    try {
      const asOf = todayIST();
      const asOfIso = toIso(asOf);
      const chart = analyseDob({ dob, gender }, { asOf, yearsAhead: 1 });
      const cal = buildAnnualCalendar(
        { id: 'preview', fullName: name || 'Member', dob, gender },
        asOf,
        40,
      );
      const upcoming = cal.days.filter((d) => d.iso >= asOfIso);
      const next7 = upcoming.slice(0, 7);
      const manifest = buildManifestationGuide(
        { id: 'preview', fullName: name || 'Member', dob, gender },
        chart.moolank.value,
        chart.bhagyank.value,
        chart.kua.value,
        asOfIso,
        cal.days,
      );
      const topWork = upcoming.find((d) => d.rating === 'good' && d.bestFor.length > 0) ?? next7[0];
      return { chart, next7, manifest, topWork };
    } catch {
      return null;
    }
  }, [name, dob, gender]);

  const activePrice = currency === 'USD' && pricing.usd ? pricing.usd : pricing.inr;
  const activeCur: Currency = currency === 'USD' && pricing.usd ? 'USD' : 'INR';

  return (
    <div className="space-y-8">
      {/* Live 7-Day Sample Preview Card */}
      <section aria-labelledby="annual-preview-h" className="glass rounded-2xl border border-gold/40 bg-gold/5 p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">
              {L('Live Interactive Sample', 'लाइव इंटरैक्टिव झलक')}
            </p>
            <h2 id="annual-preview-h" className="font-cinzel text-2xl font-bold sm:text-3xl">
              {L('Preview Your 7-Day Good / Bad Calendar', 'अपना 7-दिन का शुभ-अशुभ कैलेंडर देखें')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {L('Test how our Rules-Based Agent scores each day for your birth chart before unlocking the full 365-day calendar.',
                'पूरा 365-दिन पैकेज अनलॉक करने से पहले देखें कि हमारा नियम-आधारित एजेंट आपकी जन्म कुंडली के हर दिन का विश्लेषण कैसे करता है।')}
            </p>
          </div>
          {pricing.usd && (
            <div className="flex items-center gap-1 rounded-lg border border-gold/30 bg-background/70 p-1 text-xs">
              <button
                type="button"
                onClick={() => setCurrency('INR')}
                className={cn('rounded-md px-2.5 py-1 font-semibold', activeCur === 'INR' ? 'bg-gold text-black' : 'text-muted-foreground')}
              >
                INR (₹)
              </button>
              <button
                type="button"
                onClick={() => setCurrency('USD')}
                className={cn('rounded-md px-2.5 py-1 font-semibold', activeCur === 'USD' ? 'bg-gold text-black' : 'text-muted-foreground')}
              >
                USD ($)
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-3 rounded-xl border border-border/60 bg-background/60 p-4 sm:grid-cols-3">
          <Field label={L('Your Name', 'आपका नाम')} htmlFor="ap-name">
            <Input id="ap-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          </Field>
          <Field label={L('Date of Birth', 'जन्म तिथि')} htmlFor="ap-dob">
            <Input id="ap-dob" type="date" min="1920-01-01" max="2025-12-31" value={dob} onChange={(e) => setDob(e.target.value)} />
          </Field>
          <Field label={L('Gender (for Kua Direction)', 'लिंग (कुआ दिशा हेतु)')} htmlFor="ap-gen">
            <Select id="ap-gen" value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
              <option value="male">{L('Male', 'पुरुष')}</option>
              <option value="female">{L('Female', 'महिला')}</option>
              <option value="other">{L('Other', 'अन्य')}</option>
            </Select>
          </Field>
        </div>

        {preview && (
          <div className="space-y-4">
            <div className="grid gap-2.5 sm:grid-cols-4">
              <div className="rounded-lg border border-border/60 bg-background/60 p-3">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{L('Moolank · Bhagyank', 'मूलांक · भाग्यांक')}</p>
                <p className="mt-1 font-serif text-xl font-bold text-gold">{preview.chart.moolank.value} · {preview.chart.bhagyank.value}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-background/60 p-3">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{L('Personal Year · Kua', 'व्यक्तिगत वर्ष · कुआ')}</p>
                <p className="mt-1 font-serif text-xl font-bold text-gold">PY #{preview.chart.personalCycles.current.personalYear} · Kua {preview.chart.kua.value}</p>
              </div>
              <div className="rounded-lg border border-border/60 bg-background/60 p-3 sm:col-span-2">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{L('Next Best Start Work Window', 'आगामी श्रेष्ठ कार्य शुभारंभ दिन')}</p>
                <p className="mt-1 text-sm font-semibold text-emerald-400">
                  {preview.topWork ? `${hi ? preview.topWork.dateLabel.hi : preview.topWork.dateLabel.en} (${preview.topWork.score}%)` : '—'}
                </p>
              </div>
            </div>

            {/* 7-Day Sample Row */}
            <div className="grid gap-2 sm:grid-cols-7">
              {preview.next7.map((d, idx) => (
                <div
                  key={d.iso}
                  className={cn(
                    'rounded-lg border p-2.5 text-center space-y-1',
                    d.isPowerDay ? 'border-gold bg-gold/15'
                      : d.rating === 'good' ? 'border-emerald-500/50 bg-emerald-500/10'
                        : d.rating === 'bad' ? 'border-danger/50 bg-danger/10'
                          : 'border-border/60 bg-background/50',
                  )}
                >
                  <p className="text-[10px] font-semibold uppercase text-muted-foreground">
                    {idx === 0 ? L('Today', 'आज') : (hi ? d.weekdayLabel.hi : d.weekdayLabel.en.slice(0, 3))}
                  </p>
                  <p className="text-sm font-bold">{d.day}/{d.month}</p>
                  <div className="flex items-center justify-center gap-1 text-[11px] font-semibold">
                    {d.isPowerDay ? <Star className="h-3 w-3 fill-gold text-gold" />
                      : d.rating === 'good' ? <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                        : d.rating === 'bad' ? <AlertTriangle className="h-3 w-3 text-danger" /> : null}
                    <span className={d.rating === 'good' ? 'text-emerald-300' : d.rating === 'bad' ? 'text-danger' : 'text-gold'}>
                      {d.score}%
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {d.rating === 'good' ? L('Good', 'शुभ') : d.rating === 'bad' ? L('Caution', 'सावधानी') : L('Balanced', 'सामान्य')}
                  </p>
                </div>
              ))}
            </div>

            {/* Locked Preview Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gold/40 bg-background/80 p-4">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-gold">
                  <Lock className="h-4 w-4" />
                  {L('Remaining 358 Days, Rules-Based AI Assistant, Manifestation Guide & .ics Reminders Locked',
                    'शेष 358 दिन, नियम-आधारित पर्सनल असिस्टेंट, मेनिफेस्टेशन गाइड व .ics रिमाइंडर लॉक हैं')}
                </p>
                <p className="text-xs text-muted-foreground">
                  {L(`Preview Affirmation: ${preview.manifest.affirmation.en}`, `संकल्प झलक: ${preview.manifest.affirmation.hi}`)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="text-right">
                  <span className="mr-1.5 text-xs text-muted-foreground line-through">{formatMoney(activePrice.real, activeCur)}</span>
                  <span className="font-serif text-2xl font-bold text-gold">{formatMoney(activePrice.price, activeCur)}</span>
                  <span className="ml-1 text-xs text-muted-foreground">/ {L('yr per member', 'सदस्य / वर्ष')}</span>
                </div>
                {me?.user ? (
                  <a href="#activate-annual" className={buttonVariants({ variant: 'gold' })}>
                    <Crown className="h-4 w-4" /> {L('Activate Below', 'नीचे सक्रिय करें')}
                  </a>
                ) : (
                  <Link href="/login?next=/annual-numerology-package" className={buttonVariants({ variant: 'gold' })}>
                    <Crown className="h-4 w-4" /> {L('Sign In & Unlock', 'साइन इन कर अनलॉक करें')}
                  </Link>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Member Activation Box */}
      <section id="activate-annual" className="scroll-mt-24 space-y-3">
        {me?.user ? (
          <FamilyPanel mode="checkout" />
        ) : (
          <div className="glass flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/40 bg-gold/5 p-6">
            <div className="max-w-xl space-y-1">
              <Badge tone="gold"><Bot className="mr-1 inline h-3 w-3" /> {L('Sankalp 365 · 365-Day Pass', 'संकल्प 365 · 365-दिन पास')}</Badge>
              <h3 className="font-serif text-2xl font-bold">
                {L('Ready to Activate Sankalp 365 for Yourself or Family?', 'क्या आप अपने या परिवार के लिए संकल्प 365 सक्रिय करने के लिए तैयार हैं?')}
              </h3>
              <p className="text-sm text-muted-foreground">
                {L(`Sign in or create a free account in 10 seconds to add family members and unlock the full automated calendar, assistant & ${pricing.questionLimit} expert Q&As.`,
                  `परिवार के सदस्यों को जोड़ने और पूरा स्वचालित कैलेंडर, असिस्टेंट व ${pricing.questionLimit} विशेषज्ञ प्रश्न-उत्तर अनलॉक करने के लिए साइन इन करें।`)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/login?next=/annual-numerology-package" className={buttonVariants({ variant: 'gold', size: 'lg' })}>
                <Sparkles className="h-4 w-4" /> {L(`Unlock Sankalp 365 · ${formatMoney(activePrice.price, activeCur)} / yr`, `संकल्प 365 अनलॉक करें · ${formatMoney(activePrice.price, activeCur)} / वर्ष`)}
              </Link>
              <Link href="/dashboard" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                {L('Go to My Reading', 'मेरी रीडिंग पर जाएँ')}
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

'use client';
import * as React from 'react';
import Link from 'next/link';
import { Check, Crown, Languages, Minus, Receipt, ShieldCheck, Sparkles, X, Zap } from 'lucide-react';
import { useApp } from '@/components/layout/providers';
import { INDIAN_STATES } from '@/components/wizard/state';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { api, ApiError } from '@/lib/client/api';
import { DisclaimerNote } from '@/components/legal/disclaimer-note';
import { chooseCurrency, useTimeZone } from '@/lib/client/currency';
import { workingHoursLabel } from '@/lib/client/working-hours';
import { formatMoney, OUTSIDE_INDIA, type Currency, type PriceView } from '@/lib/billing/currency';
import { confirmRazorpayPayment, openRazorpayCheckout } from '@/lib/client/razorpay';

interface Plan { code: string; name: string; description: string; pricePaise: number; intervalDays: number | null; credits: number; features: Record<string, boolean | number | null | undefined>; price: PriceView }
interface Order { gateway: 'cashfree' | 'razorpay' | 'mock'; keyId?: string; mode: string; paymentSessionId: string; mock: boolean; orderId: string; amountPaise: number; currency: Currency; discountPaise: number; plan: { code: string; name: string }; prefill: { name: string; email: string; contact: string } }
type CashfreeResult = { error?: { message?: string }; redirect?: boolean; paymentDetails?: { paymentMessage?: string } };
declare global { interface Window {
  Cashfree?: (o: { mode: string }) => { checkout: (o: { paymentSessionId: string; redirectTarget?: string }) => Promise<CashfreeResult> };
} }

function loadCashfreeJs(): Promise<void> {
  return new Promise((res, rej) => {
    if (window.Cashfree) return res();
    const s = Object.assign(document.createElement('script'), { src: 'https://sdk.cashfree.com/js/v3/cashfree.js', async: true });
    s.onload = () => res(); s.onerror = () => rej(new Error('Could not load Cashfree'));
    document.body.appendChild(s);
  });
}

/** Asks our server (which asks Cashfree) a few times, because UPI confirmations can take a few seconds. */
async function confirmCashfree(orderId: string, tries = 6): Promise<'paid' | 'pending' | 'failed'> {
  for (let i = 0; i < tries; i++) {
    const r = await api<{ status: 'paid' | 'pending' | 'failed' }>('/api/billing/cashfree/verify', { method: 'POST', json: { orderId } });
    if (r.status !== 'pending') return r.status;
    await new Promise((ok) => setTimeout(ok, 2500));
  }
  return 'pending';
}

/** Hindi names for the built-in plans (used only while the admin has not renamed them). */
const PLAN_HI: Record<string, { name: string; en: string; description: string }> = {
  SINGLE: { en: 'Single Report', name: 'एकल रिपोर्ट', description: 'उपायों सहित एक संपूर्ण जीवन रिपोर्ट PDF (सभी मॉड्यूल)।' },
  PACK5: { en: '5 Report Credits', name: '5 रिपोर्ट क्रेडिट', description: 'पाँच पूर्ण रिपोर्ट – परिवार या कभी-कभार परामर्श के लिए।' },
  PRO_MONTHLY: { en: 'Pro Monthly', name: 'प्रो मासिक', description: 'परामर्शदाताओं के लिए: असीमित रिपोर्ट, व्हाइट-लेबल PDF, बल्क इम्पोर्ट/एक्सपोर्ट, शेयर लिंक।' },
  PRO_YEARLY: { en: 'Pro Yearly', name: 'प्रो वार्षिक', description: 'प्रो मासिक की सभी सुविधाएँ, वार्षिक बिलिंग (दो महीने मुफ़्त)।' },
};
function planName(p: { code: string; name: string }, hi: boolean) { const h = PLAN_HI[p.code]; return hi && h && h.en === p.name ? h.name : p.name; }
function planDesc(p: { code: string; name: string; description: string }, hi: boolean) { const h = PLAN_HI[p.code]; return hi && h && h.en === p.name ? h.description : p.description; }


export default function PricingPage() {
  const { t, me, refreshMe, lang } = useApp();
  const hi = lang === 'hi';
  const L = (en: string, h: string) => (hi ? h : en);
  const [plans, setPlans] = React.useState<Plan[]>([]);
  const [currency, setCurrency] = React.useState<Currency>('INR');
  const [usdAvailable, setUsdAvailable] = React.useState(false);
  const [chosen, setChosen] = React.useState<Plan | null>(null);
  const loadPlans = React.useCallback(() => api<{ plans: Plan[]; currency: Currency; usdAvailable: boolean }>('/api/billing/plans')
    .then((r) => { setPlans(r.plans); setCurrency(r.currency); setUsdAvailable(r.usdAvailable); }).catch(() => setPlans([])), []);
  React.useEffect(() => { loadPlans(); }, [loadPlans]);
  const switchCurrency = (c: Currency) => { chooseCurrency(c); setCurrency(c); loadPlans(); };
  const usd = currency === 'USD';
  const tz = useTimeZone();
  const [returned, setReturned] = React.useState<'paid' | 'pending' | 'failed' | 'checking' | null>(null);
  React.useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('cf_order');
    if (!id || !id.startsWith('cf_') || !me?.user) return;
    setReturned('checking');
    confirmCashfree(id).then(async (st) => { setReturned(st); if (st === 'paid') await refreshMe(); }).catch(() => setReturned('pending'))
      .finally(() => window.history.replaceState(null, '', '/pricing'));
  }, [me?.user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const isPro = (p: Plan) => !!p.features.fullReports;
  const publicPlans = plans.filter((p) => p.code !== 'MEMBER_ANNUAL');
  const credit = publicPlans.filter((p) => !isPro(p));
  const pro = publicPlans.filter(isPro);
  const single = credit.filter((p) => p.credits === 1).sort((x, y) => x.price.price - y.price.price)[0];
  const monthly = pro.find((p) => p.intervalDays && p.intervalDays <= 31);
  const perReport = (p: Plan) => (p.credits > 0 ? Math.round(p.price.price / p.credits) : 0);
  const same = (a?: Plan, b?: Plan) => !!a && !!b && a.price.currency === b.price.currency;

  /** Badge, price-per-unit line and saving, all derived from the live plan data (nothing hard-coded). */
  function extras(p: Plan): { badge?: string; hot?: boolean; sub?: string; save?: string } {
    const inr = (m: number) => formatMoney(m, p.price.currency);
    if (isPro(p)) {
      const yearly = !!p.intervalDays && p.intervalDays > 31;
      if (yearly) {
        const sav = monthly && same(monthly, p) ? monthly.price.price * 12 - p.price.price : 0;
        return { badge: sav > 0 ? L('Best value', 'सर्वश्रेष्ठ मूल्य') : undefined, sub: L(`≈ ${inr(Math.round(p.price.price / 12))} / month`, `≈ ${inr(Math.round(p.price.price / 12))} / माह`), save: sav > 0 ? L(`Save ${inr(sav)} a year vs monthly`, `मासिक की तुलना में ${inr(sav)} प्रति वर्ष की बचत`) : undefined };
      }
      return { badge: L('Most popular', 'सबसे लोकप्रिय'), hot: true, sub: L('Billed monthly', 'मासिक बिलिंग') };
    }
    if (p.credits > 1) {
      const pct = single && single.credits === 1 && same(single, p) ? Math.round((1 - perReport(p) / single.price.price) * 100) : 0;
      return { badge: pct > 0 ? L('Best for families', 'परिवारों के लिए सर्वश्रेष्ठ') : undefined, sub: L(`${inr(perReport(p))} per report`, `${inr(perReport(p))} प्रति रिपोर्ट`), save: pct > 0 ? L(`Save ${pct}% per report`, `प्रति रिपोर्ट ${pct}% की बचत`) : undefined };
    }
    return { sub: p.credits === 1 ? L('Try one full report', 'एक पूर्ण रिपोर्ट आज़माएँ') : undefined };
  }

  const featureList = (p: Plan) => isPro(p)
    ? [t.pricing.features.fullReports, t.pricing.features.whiteLabel, t.pricing.features.bulk, t.pricing.features.share, L('Unlimited saved clients', 'असीमित सहेजे गए क्लाइंट'), L('GST invoice for every payment', 'हर भुगतान का GST इनवॉइस')]
    : [`${p.credits} ${p.credits === 1 ? t.pricing.credit : t.pricing.credits}`, t.pricing.features.single, t.pricing.features.credits, L(`Save up to ${p.features.maxProfiles ?? 'unlimited'} readings`, p.features.maxProfiles == null ? 'असीमित रीडिंग सहेजें' : `${p.features.maxProfiles} रीडिंग तक सहेजें`), L('Hindi, English & Hinglish', 'हिंदी, अंग्रेज़ी और हिंग्लिश'), L('GST invoice for every payment', 'हर भुगतान का GST इनवॉइस')];

  function renderCard(p: Plan, i: number) {
    const x = extras(p);
    const pr = isPro(p);
    const pv = p.price;
    const money = (m: number) => formatMoney(m, pv.currency);
    return (
      <div key={p.code} style={{ animationDelay: `${i * 90}ms` }} className={`mk-rise mk-card glass relative flex flex-col rounded-2xl p-6 ${x.hot ? 'border-2 border-gold shadow-[0_0_34px_hsl(var(--gold)/0.28)]' : ''}`}>
        {x.badge && <span className={`absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${x.hot ? 'bg-gradient-to-r from-[hsl(43_75%_42%)] to-[hsl(43_85%_58%)] text-[hsl(250_45%_10%)]' : 'border border-gold/60 bg-background text-gold'}`}>{x.badge}</span>}
        <div className="flex items-center justify-between">
          <p className="font-serif text-xl font-semibold">{planName(p, hi)}</p>
          {pr ? <Crown className="h-5 w-5 text-gold" /> : <Zap className="h-5 w-5 text-gold/70" />}
        </div>

        {/* Pricing: 1 Real Price & 2 Offer Price */}
        <div className="mt-4 rounded-xl border border-gold/30 bg-gold/5 p-3.5 space-y-2">
          {/* Pricing 1: Real Price */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {L('1 · Real Price', '1 · वास्तविक मूल्य')}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-medium text-muted-foreground line-through decoration-danger decoration-[1.5px]">
                {money(pv.real)}
              </span>
              <span className="rounded bg-danger/15 px-1.5 py-0.5 text-[10px] font-bold text-danger">
                {pv.percent}% {L('OFF', 'छूट')}
              </span>
            </div>
          </div>

          {/* Pricing 2: Offer Price */}
          <div className="border-t border-border/40 pt-2">
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xs font-bold uppercase tracking-wider text-gold">
                {L('2 · Offer Price', '2 · ऑफ़र मूल्य')}
              </span>
              <span className="text-[11px] font-semibold text-success">
                {L(`Save ${money(pv.discount)}`, `${money(pv.discount)} की बचत`)}
              </span>
            </div>
            <p className="mt-1 font-serif text-4xl font-extrabold leading-none">
              <span className="gold-text">{money(pv.price)}</span>{' '}
              <span className="font-sans text-xs font-normal text-muted-foreground">
                {p.intervalDays ? (p.intervalDays > 31 ? t.pricing.perYear : t.pricing.perMonth) : t.pricing.oneTime}
              </span>
            </p>
          </div>

          <p className="text-[11px] text-muted-foreground">
            {pv.currency === 'USD' ? L('incl. all taxes', 'सभी कर सहित') : L('incl. 18% GST', '18% GST सहित')}
            {x.sub ? ` · ${x.sub}` : ''}
          </p>
        </div>

        <p className="mt-3 text-sm text-muted-foreground">{planDesc(p, hi)}</p>
        <ul className="my-5 space-y-2 text-sm">{featureList(p).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />{f}</li>)}</ul>
        <Button variant={pr || x.hot ? 'gold' : 'outline'} size="lg" className="mt-auto" onClick={() => setChosen(p)}>
          <Sparkles /> {t.pricing.buy}
        </Button>
      </div>
    );
  }

  const freeCard = (
    <div className="mk-rise mk-card glass flex flex-col rounded-2xl p-6">
      <div className="flex items-center justify-between"><p className="font-serif text-xl font-semibold">{t.pricing.free}</p><Sparkles className="h-5 w-5 text-gold/70" /></div>
      <p className="mt-4 font-serif text-4xl font-bold"><span className="gold-text">{usd ? '$0' : '₹0'}</span></p>
      <p className="text-xs text-muted-foreground">{L('Free forever', 'हमेशा मुफ़्त')}</p>
      <p className="mt-3 text-sm text-muted-foreground">{t.pricing.freeDesc}</p>
      <ul className="my-5 space-y-2 text-sm">{(hi ? ['मुफ़्त अंक ज्योतिष कैलकुलेटर', 'स्क्रीन पर रीडिंग (तुरंत)', '3 सहेजी गई रीडिंग तक'] : ['Free numerology calculators', 'On-screen reading (instant)', 'Up to 3 saved readings']).map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />{f}</li>)}</ul>
      <Link href="/reading" className={buttonVariants({ variant: 'outline', size: 'lg', className: 'mt-auto' })}>{t.nav.reading}</Link>
    </div>
  );

  /** Feature comparison rows, driven by each plan's real feature flags. */
  const cols: { name: string; pro: boolean; paid: boolean; credits: number; f: Plan['features'] }[] = [
    { name: t.pricing.free, pro: false, paid: false, credits: 0, f: { maxProfiles: 3 } },
    ...plans.map((p) => ({ name: planName(p, hi), pro: isPro(p), paid: true, credits: p.credits, f: p.features })),
  ];
  const rows: { label: string; cell: (c: (typeof cols)[number]) => React.ReactNode }[] = [
    { label: L('Calculators & on-screen reading', 'कैलकुलेटर और स्क्रीन पर रीडिंग'), cell: () => 'yes' },
    { label: L('Full Complete Life Report PDF (all chapters)', 'संपूर्ण जीवन रिपोर्ट PDF (सभी अध्याय)'), cell: (c) => (c.paid ? 'yes' : 'no') },
    { label: L('Report credits', 'रिपोर्ट क्रेडिट'), cell: (c) => (c.pro ? L('Unlimited', 'असीमित') : c.credits > 0 ? String(c.credits) : 'no') },
    { label: L('Saved readings', 'सहेजी गई रीडिंग'), cell: (c) => (c.f.maxProfiles == null ? L('Unlimited', 'असीमित') : String(c.f.maxProfiles)) },
    { label: L('White-label PDFs (logo, signature, colours)', 'व्हाइट-लेबल PDF (लोगो, हस्ताक्षर, रंग)'), cell: (c) => (c.f.whiteLabel ? 'yes' : 'no') },
    { label: L('Bulk import & export', 'बल्क इम्पोर्ट और एक्सपोर्ट'), cell: (c) => (c.f.bulk ? 'yes' : 'no') },
    { label: L('Share links for every report', 'हर रिपोर्ट के लिए शेयर लिंक'), cell: (c) => (c.f.share ? 'yes' : 'no') },
    { label: L('Invoice', 'इनवॉइस'), cell: (c) => (c.paid ? 'yes' : 'no') },
  ];
  const cellView = (v: React.ReactNode) => v === 'yes' ? <Check className="mx-auto h-4 w-4 text-success" aria-label={L('Included', 'शामिल')} /> : v === 'no' ? <Minus className="mx-auto h-4 w-4 text-muted-foreground/50" aria-label={L('Not included', 'शामिल नहीं')} /> : <span className="font-medium">{v}</span>;

  const hours = workingHoursLabel(tz, hi);
  const trust = [
    { icon: ShieldCheck, title: L('Secure payment', 'सुरक्षित भुगतान'), text: usd ? L('International debit and credit cards, charged in US dollars through Cashfree Payments.', 'Cashfree Payments द्वारा अंतरराष्ट्रीय डेबिट और क्रेडिट कार्ड, अमेरिकी डॉलर में भुगतान।') : L('UPI, cards and net banking through Cashfree Payments.', 'Cashfree Payments द्वारा UPI, कार्ड और नेट बैंकिंग।') },
    { icon: Receipt, title: usd ? L('Invoice in USD', 'USD में इनवॉइस') : L('Invoice receipt', 'इनवॉइस रसीद'), text: usd ? L('A proper invoice receipt in US dollars for every paid order.', 'हर सशुल्क ऑर्डर के लिए अमेरिकी डॉलर में इनवॉइस रसीद।') : L('A proper invoice receipt for every paid order.', 'हर सशुल्क ऑर्डर के लिए विधिवत इनवॉइस रसीद।') },
    { icon: Languages, title: L('Hindi, English & Hinglish', 'हिंदी, अंग्रेज़ी और हिंग्लिश'), text: L('Choose the language of your report.', 'अपनी रिपोर्ट की भाषा स्वयं चुनें।') },
    { icon: Zap, title: L('Report in about 2 hours', 'लगभग 2 घंटे में रिपोर्ट'), text: L(`Prepared between ${hours} and ready about 2 hours after you submit.`, `${hours} के बीच तैयार, जमा करने के लगभग 2 घंटे बाद।`) },
  ];
  const payFaq: [string, string] = usd
    ? [L('Which payment methods can I use from outside India?', 'भारत के बाहर से मैं किन भुगतान तरीक़ों का उपयोग कर सकता हूँ?'), L('International Visa, Mastercard and other debit or credit cards, charged in US dollars and processed securely by Cashfree Payments. Your bank may show the charge from India.', 'अंतरराष्ट्रीय Visa, Mastercard और अन्य डेबिट या क्रेडिट कार्ड, अमेरिकी डॉलर में, Cashfree Payments द्वारा सुरक्षित रूप से संसाधित। आपके बैंक में भुगतान भारत से दिख सकता है।')]
    : [L('Which payment methods can I use?', 'मैं किन भुगतान तरीक़ों का उपयोग कर सकता हूँ?'), L('UPI, debit and credit cards and net banking, processed securely by Cashfree Payments.', 'UPI, डेबिट और क्रेडिट कार्ड तथा नेट बैंकिंग — सभी Cashfree Payments द्वारा सुरक्षित रूप से संसाधित।')];
  const faq = hi ? [
    ['रिपोर्ट क्रेडिट क्या है?', 'एक क्रेडिट से किसी भी क्लाइंट की एक पूर्ण संपूर्ण जीवन रिपोर्ट PDF खुलती है। एकल रिपोर्ट में 1 क्रेडिट और 5-क्रेडिट पैक में 5 क्रेडिट मिलते हैं।'],
    ['मेरे लिए कौन-सा प्लान सही है?', 'अपने लिए या परिवार के एक सदस्य के लिए एकल रिपोर्ट चुनें, परिवार या कुछ परामर्शों के लिए 5-क्रेडिट पैक, और यदि आप नियमित रूप से रिपोर्ट बनाने वाले परामर्शदाता हैं और व्हाइट-लेबल PDF चाहते हैं तो प्रो चुनें।'],
    payFaq,
    usd ? ['क्या मुझे इनवॉइस मिलेगा?', 'हाँ। चेकआउट पर "भारत के बाहर" चुनें, भुगतान के साथ अमेरिकी डॉलर में इनवॉइस बन जाएगा।'] : ['क्या मुझे इनवॉइस मिलेगा?', 'हाँ। भुगतान पूरा होते ही आपको डाउनलोड करने योग्य इनवॉइस रसीद मिल जाएगी।'],
  ] : [
    ['What is a report credit?', 'One credit unlocks one full Complete Life Report PDF for any client. Single Report gives 1 credit and the 5-credit pack gives 5.'],
    ['Which plan is right for me?', 'Choose Single Report for yourself or one family member, the 5-credit pack for a family or a few consultations, and Pro if you are a consultant who creates reports regularly and wants white-label PDFs.'],
    payFaq,
    usd ? ['Do I get an invoice?', 'Yes. Choose "Outside India" at checkout and an invoice in US dollars is generated with your payment.'] : ['Do I get an invoice?', 'Yes. A downloadable invoice receipt is generated immediately upon payment. You can also view it anytime under My account.'],
  ];

  return (
    <div className="container space-y-12 py-10 sm:py-14">
      <div className="mk-rise mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">{L('Simple · Transparent · All-inclusive', 'सरल · पारदर्शी · सर्वसमावेशी')}</p>
        <h1 className="mt-2 text-4xl font-bold sm:text-5xl"><span className="gold-text">{t.pricing.title}</span></h1>
        <p className="mt-3 text-muted-foreground">{usd ? L('All prices in US dollars (USD). Pay securely by international debit or credit card via Cashfree Payments.', 'सभी मूल्य अमेरिकी डॉलर (USD) में। Cashfree Payments द्वारा अंतरराष्ट्रीय डेबिट या क्रेडिट कार्ड से सुरक्षित भुगतान करें।') : t.pricing.sub}</p>
        {usdAvailable && (
          <div className="mt-5 inline-flex items-center gap-1 rounded-full border border-gold/40 p-1 text-sm" role="group" aria-label={L('Currency', 'मुद्रा')}>
            {(['INR', 'USD'] as const).map((c) => (
              <button key={c} type="button" aria-pressed={currency === c} onClick={() => switchCurrency(c)}
                className={`rounded-full px-4 py-1.5 font-medium transition ${currency === c ? 'bg-gold text-[hsl(250_45%_10%)]' : 'text-muted-foreground hover:text-foreground'}`}>
                {c === 'INR' ? '₹ INR' : '$ USD'}
              </button>
            ))}
          </div>
        )}
        {usdAvailable && <p className="mt-2 text-xs text-muted-foreground">{L('₹ for India · $ for clients outside India', '₹ भारत के लिए · $ भारत के बाहर के क्लाइंट के लिए')}</p>}
      </div>
      {returned && (
        <p role="status" className={`mx-auto max-w-xl rounded-md p-3 text-center text-sm ${returned === 'paid' ? 'bg-success/15 text-success' : returned === 'failed' ? 'bg-danger/10 text-danger' : 'bg-muted'}`}>
          {returned === 'paid' ? t.pricing.success : returned === 'failed' ? t.pricing.failed : t.pricing.pending}
          {returned === 'paid' && <> <Link href="/dashboard" className="underline">{t.nav.dashboard}</Link></>}
        </p>
      )}

      <section className="space-y-5">
        <div className="text-center"><h2 className="font-serif text-2xl font-semibold">{L('For you & your family', 'आपके और आपके परिवार के लिए')}</h2><p className="text-sm text-muted-foreground">{L('Start free, then pay only for the reports you need.', 'मुफ़्त शुरू करें, फिर केवल उन्हीं रिपोर्ट का भुगतान करें जिनकी आपको ज़रूरत है।')}</p></div>
        <div className="mx-auto grid max-w-5xl gap-6 pt-3 md:grid-cols-3">{freeCard}{credit.map((p, i) => renderCard(p, i + 1))}</div>
      </section>

      {pro.length > 0 && (
        <section className="space-y-5">
          <div className="text-center"><h2 className="font-serif text-2xl font-semibold">{L('For consultants & professionals', 'परामर्शदाताओं और पेशेवरों के लिए')}</h2><p className="text-sm text-muted-foreground">{L('Unlimited reports with your own branding on every PDF.', 'हर PDF पर आपकी अपनी ब्रांडिंग के साथ असीमित रिपोर्ट।')}</p></div>
          <div className="mx-auto grid max-w-3xl gap-6 pt-3 md:grid-cols-2">{pro.map((p, i) => renderCard(p, i))}</div>
        </section>
      )}

      {plans.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-center font-serif text-2xl font-semibold">{L('Compare Plans', 'प्लान की तुलना')}</h2>
          <div className="glass mx-auto max-w-5xl overflow-x-auto rounded-2xl border border-gold/20">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-gold/20"><th className="p-3 text-left font-medium text-muted-foreground">{L('Feature', 'सुविधा')}</th>{cols.map((c) => <th key={c.name} className={`p-3 text-center font-serif font-semibold ${c.pro ? 'text-gold' : ''}`}>{c.name}</th>)}</tr></thead>
              <tbody>{rows.map((r) => <tr key={r.label} className="border-b border-border/50 last:border-0 hover:bg-gold/5"><td className="p-3">{r.label}</td>{cols.map((c) => <td key={c.name} className="p-3 text-center">{cellView(r.cell(c))}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {trust.map((x, i) => (
          <div key={x.title} style={{ animationDelay: `${i * 80}ms` }} className="mk-rise mk-card rounded-xl border border-gold/20 p-4 text-center">
            <x.icon className="mx-auto h-6 w-6 text-gold" /><p className="mt-2 font-medium">{x.title}</p><p className="mt-1 text-xs text-muted-foreground">{x.text}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-3xl space-y-3">
        <h2 className="text-center font-serif text-2xl font-semibold">{L('Pricing Questions', 'मूल्य संबंधी प्रश्न')}</h2>
        {faq.map(([q, a]) => <details key={q} className="glass rounded-lg p-4"><summary className="cursor-pointer font-medium">{q}</summary><p className="mt-2 text-sm text-muted-foreground">{a}</p></details>)}
        <p className="text-center text-xs text-muted-foreground">{hi
          ? <>हमारी <Link href="/refund" className="underline">रिफ़ंड नीति</Link> और <Link href="/terms" className="underline">सेवा की शर्तें</Link> देखें।</>
          : <>See our <Link href="/refund" className="underline">Refund Policy</Link> and <Link href="/terms" className="underline">Terms of Service</Link>.</>}</p>
      </section>

      {me?.account && (
        <p className="text-center text-sm text-muted-foreground">
          {t.account.plan}: <b>{me.account.planName ? (me.account.planCode ? planName({ code: me.account.planCode, name: me.account.planName }, hi) : me.account.planName) : t.account.freePlan}</b>{me.account.proUntil ? ` (${t.account.until} ${new Date(me.account.proUntil).toLocaleDateString(hi ? 'hi-IN' : 'en-IN')})` : ''} · {t.account.credits}: <b>{me.account.credits}</b>
        </p>
      )}
      {chosen && <CheckoutDialog plan={chosen} onClose={() => setChosen(null)} onPaid={async () => { await refreshMe(); }} />}
    </div>
  );
}

function CheckoutDialog({ plan, onClose, onPaid }: { plan: Plan; onClose: () => void; onPaid: () => Promise<void> }) {
  const { t, me, lang } = useApp();
  const hi = lang === 'hi';
  const pv = plan.price;
  const intl = pv.currency === 'USD';
  const inr = (m: number) => formatMoney(m, pv.currency);
  const [state, setState] = React.useState(me?.user?.billingState ?? (intl ? OUTSIDE_INDIA : ''));
  const [billingName, setBillingName] = React.useState(me?.user?.name ?? '');
  const [email, setEmail] = React.useState(me?.user?.email ?? '');
  const [phone, setPhone] = React.useState(intl ? (me?.user?.phone ?? '') : (me?.user?.phone ?? '').replace(/^\+91/, ''));
  const [pending, setPending] = React.useState(false);
  const [coupon, setCoupon] = React.useState('');
  const [discount, setDiscount] = React.useState(0);
  const [couponMsg, setCouponMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [order, setOrder] = React.useState<Order | null>(null);
  const [done, setDone] = React.useState<'ok' | 'fail' | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function applyCoupon() {
    setCouponMsg(null);
    try { const r = await api<{ discountPaise: number }>('/api/billing/coupon', { method: 'POST', json: { planCode: plan.code, code: coupon } }); setDiscount(r.discountPaise); setCouponMsg(`-${inr(r.discountPaise)}`); }
    catch (e) { setDiscount(0); setCouponMsg(e instanceof ApiError ? (t.pricing.errors[(e.body as { error?: string }).error ?? ''] ?? (e.body as { error?: string }).error) ?? (hi ? 'अमान्य कूपन' : 'Invalid') : (hi ? 'अमान्य कूपन' : 'Invalid')); }
  }

  async function simulatePayment(orderId: string) {
    await api('/api/billing/mock-pay', { method: 'POST', json: { orderId } });
    setDone('ok'); await onPaid();
  }

  async function pay() {
    setBusy(true); setError(null);
    try {
      const o = await api<Order>('/api/billing/checkout', {
        method: 'POST',
        json: {
          planCode: plan.code,
          billingState: state,
          billingName,
          email: email.trim() || undefined,
          coupon: discount ? coupon : undefined,
          phone: phone || undefined,
        },
      });
      setOrder(o);
      if (o.gateway === 'razorpay') {
        try {
          const resp = await openRazorpayCheckout({
            key: o.keyId || '',
            amount: o.amountPaise,
            currency: o.currency,
            name: 'myNumerologist',
            description: o.plan.name,
            order_id: o.orderId,
            prefill: o.prefill,
            theme: { color: '#d4af37' },
          });
          setPending(true);
          const st = await confirmRazorpayPayment(resp);
          setPending(false);
          if (st === 'paid') { setDone('ok'); await onPaid(); }
          else if (st === 'failed') setDone('fail');
          else setError(t.pricing.pending);
        } catch (err: unknown) {
          setPending(false);
          if ((err as Error)?.message !== 'PAYMENT_CANCELLED') {
            setError(hi ? 'भुगतान पूरा नहीं हुआ।' : 'Payment could not be completed.');
          }
        }
        setBusy(false);
        return;
      }
      if (o.gateway === 'cashfree') {
        await loadCashfreeJs();
        const cf = window.Cashfree!({ mode: o.mode === 'production' ? 'production' : 'sandbox' });
        const r = await cf.checkout({ paymentSessionId: o.paymentSessionId, redirectTarget: '_modal' });
        if (r.redirect) return; // the bank page took over; we check again when the customer returns
        setPending(true);
        const st = await confirmCashfree(o.orderId);
        setPending(false);
        if (st === 'paid') { setDone('ok'); await onPaid(); }
        else if (st === 'failed' || r.error) setDone('fail');
        else setError(t.pricing.pending);
        setBusy(false);
        return;
      }
      setBusy(false); // test mode (no Cashfree keys, development only): the dialog shows a "simulate" button
    } catch (e) { setPending(false); setError(e instanceof ApiError ? (t.pricing.errors[e.body.error ?? ''] ?? e.message) : t.err.server); setBusy(false); }
  }


  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="glass w-full max-w-md rounded-lg bg-background p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-semibold">{planName(plan, hi)}</h2><Button variant="ghost" size="icon" onClick={onClose} aria-label={hi ? 'बंद करें' : 'Close'}><X /></Button></div>
        {done === 'ok' ? (
          <div className="space-y-4 text-center">
            <p className="text-success font-semibold">{t.pricing.success}</p>
            <p className="text-sm text-muted-foreground">
              {hi ? 'आपके खाते में क्रेडिट जोड़ दिए गए हैं। आप अपनी रिपोर्ट बना सकते हैं और स्थिति कतार में देख सकते हैं।' : 'Report credits have been added to your account. You can now generate your report and track queue status.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link href="/reading" className={buttonVariants({ variant: 'gold' })}>{t.nav.reading}</Link>
              <Link href="/dashboard" className={buttonVariants({ variant: 'outline' })}>{t.nav.dashboard}</Link>
              <Link href="/account" className={buttonVariants({ variant: 'ghost' })}>{hi ? 'मेरा खाता' : 'My Account'}</Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Field label={t.pricing.billingName} htmlFor="bn"><Input id="bn" value={billingName} onChange={(e) => setBillingName(e.target.value)} /></Field>
            {!me?.user && (
              <Field label={hi ? 'ईमेल (रिपोर्ट और इनवॉइस के लिए)' : 'Email (for report & invoice)'} htmlFor="em" required>
                <Input id="em" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </Field>
            )}
            <Field label={t.pricing.state} htmlFor="st" required><Select id="st" value={state} onChange={(e) => setState(e.target.value)}><option value="">{t.f.select}</option><option value={OUTSIDE_INDIA}>{hi ? 'भारत के बाहर' : 'Outside India'}</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
            <Field label={t.pricing.phone} htmlFor="ph" required><Input id="ph" type="tel" inputMode="tel" autoComplete={intl || state === OUTSIDE_INDIA ? 'tel' : 'tel-national'} maxLength={18} placeholder={intl || state === OUTSIDE_INDIA ? '+1 555 123 4567' : '98765 43210'} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
            <div className="flex items-end gap-2"><Field label={t.pricing.coupon} htmlFor="cp" className="flex-1"><Input id="cp" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} /></Field><Button variant="outline" onClick={applyCoupon} disabled={!coupon}>{t.pricing.apply}</Button></div>
            {couponMsg && <p className={`text-xs ${discount ? 'text-success' : 'text-danger'}`}>{couponMsg}</p>}
            <div className="rounded-md bg-muted/80 border border-border/60 p-3.5 text-sm space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1 · {hi ? 'वास्तविक मूल्य (Real Price)' : 'Real Price (MRP)'}</span>
                <span className="line-through">{inr(pv.real)}</span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-bold uppercase tracking-wider text-gold">2 · {hi ? 'ऑफ़र मूल्य (Offer Price)' : 'Offer Price'}</span>
                <span className="font-semibold text-foreground">{inr(pv.price)}</span>
              </div>
              {pv.discount > 0 && (
                <div className="flex justify-between text-xs font-medium text-emerald-400">
                  <span>{hi ? `तुरंत बचत (${pv.percent}% छूट)` : `Instant Savings (${pv.percent}% OFF)`}</span>
                  <span>-{inr(pv.discount)}</span>
                </div>
              )}
              {discount > 0 && (
                <div className="flex justify-between text-xs font-medium text-success">
                  <span>{t.pricing.discount} ({coupon})</span>
                  <span>-{inr(discount)}</span>
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-border/80 pt-2 font-bold text-base">
                <span>{t.pricing.total}</span>
                <span className="text-gold">{inr(pv.price - discount)}</span>
              </div>
            </div>
            {order?.mock ? (
              <div className="space-y-2 rounded-md border border-warning/40 bg-warning/10 p-3">
                <p className="text-xs">{t.pricing.mockNote}</p>
                <Button variant="gold" className="w-full" onClick={async () => { try { await simulatePayment(order.orderId); } catch { setDone('fail'); } }}>{t.pricing.simulate}</Button>
              </div>
            ) : (
              <Button variant="gold" className="w-full" disabled={busy || !state || (!me?.user && (!email.trim() || !phone.trim()))} onClick={pay}>{pending ? t.pricing.pending : busy ? t.pricing.paying : `${t.pricing.pay} ${inr(pv.price - discount)}`}</Button>
            )}
            <DisclaimerNote agree />
            {done === 'fail' && <p className="text-sm text-danger">{t.pricing.failed}</p>}
            {error && <p className="text-sm text-danger">{error}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

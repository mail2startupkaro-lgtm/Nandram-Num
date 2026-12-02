'use client';
import * as React from 'react';
import {
  Bell, Bot, Calendar, CheckCircle2, Compass, Crown, HelpCircle, Lock, MessageSquare,
  Send, Sparkles, Sun, Users, X,
} from 'lucide-react';
import { useApp } from '@/components/layout/providers';
import { INDIAN_STATES } from '@/components/wizard/state';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { api, ApiError } from '@/lib/client/api';
import { formatMoney, OUTSIDE_INDIA, type Currency, type PriceView } from '@/lib/billing/currency';
import { confirmRazorpayPayment, openRazorpayCheckout } from '@/lib/client/razorpay';
import {
  MEMBER_EXPERT_NAME,
  QUESTION_TOPICS,
  QUESTION_TOPIC_LABELS,
  WORK_CATEGORIES,
  WORK_CATEGORY_LABELS,
  type QuestionTopic,
  type WorkCategory,
} from '@/lib/member-care/constants';
import type { MemberAnnualGuidance } from '@/lib/member-care/guidance';
import type { MemberSubSummary } from '@/lib/member-care/store';
import type { PersonLite } from '@/lib/reading/intake';
import { ManifestRemindersTab, NumerologyCalendarTab, PersonalAssistantTab } from './member-care-views';
import { cn } from '@/lib/utils';

type MemberPerson = PersonLite & { id: string; updatedAt?: string };

export interface MemberPlanInfo {
  code: string;
  name: string;
  description: string;
  intervalDays: number;
  questionLimit: number;
  price: PriceView;
}

export interface MemberQuestionRow {
  id: string;
  topic: string;
  question: string;
  answer: string | null;
  answeredBy: string;
  answeredAt: string | null;
  status: string;
  createdAt: string;
}

interface MemberHubData {
  person: MemberPerson;
  subscription: MemberSubSummary;
  guidance: MemberAnnualGuidance;
  questions: MemberQuestionRow[];
}

interface CheckoutOrder {
  gateway: 'cashfree' | 'razorpay' | 'mock';
  keyId?: string;
  mode?: string;
  paymentSessionId: string;
  mock: boolean;
  orderId: string;
  amountPaise: number;
  currency: Currency;
  discountPaise: number;
  plan: { code: string; name: string };
  prefill: { name: string; email: string; contact: string };
}

type CashfreeGlobal = (o: { mode: string }) => { checkout: (o: { paymentSessionId: string; redirectTarget?: string }) => Promise<{ error?: { message?: string }; redirect?: boolean }> };
const getCashfreeGlobal = () => (window as unknown as { Cashfree?: CashfreeGlobal }).Cashfree;

function loadCashfreeJs(): Promise<void> {
  return new Promise((res, rej) => {
    if (getCashfreeGlobal()) return res();
    const s = Object.assign(document.createElement('script'), { src: 'https://sdk.cashfree.com/js/v3/cashfree.js', async: true });
    s.onload = () => res();
    s.onerror = () => rej(new Error('Could not load Cashfree'));
    document.body.appendChild(s);
  });
}

async function confirmCashfree(orderId: string, tries = 6): Promise<'paid' | 'pending' | 'failed'> {
  for (let i = 0; i < tries; i++) {
    const r = await api<{ status: 'paid' | 'pending' | 'failed' }>('/api/billing/cashfree/verify', { method: 'POST', json: { orderId } });
    if (r.status !== 'pending') return r.status;
    await new Promise((ok) => setTimeout(ok, 2500));
  }
  return 'pending';
}

const FEATURES_LIST = [
  { en: '365-Day Individual Numerology Calendar (Good Days, Caution Days & .ics Sync)', hi: '365-दिन व्यक्तिगत अंकज्योतिष कैलेंडर (शुभ दिन, सावधानी दिन व .ics रिमाइंडर)' },
  { en: 'Best Work Start Muhurta Planner (Business, Job, Finance, Property, Contracts)', hi: 'सर्वश्रेष्ठ कार्य शुभारंभ मुहूर्त योजना (व्यापार, नौकरी, धन, संपत्ति, अनुबंध)' },
  { en: 'Automated Rules-Based Personal Numerologist Assistant (Unlimited Instant Q&A)', hi: 'स्वचालित व्यक्तिगत अंकज्योतिष सहायक (नियम-आधारित असीमित त्वरित उत्तर)' },
  { en: 'Manifestation Blueprint, Daily Reminders, Lo Shu Remedies & Affirmations', hi: 'मेनिफेस्टेशन गाइड, स्वचालित रिमाइंडर, लो शू उपाय व दैनिक संकल्प' },
  { en: 'Monthly & Birthday-to-Birthday Personal Year Roadmap (9-Year Forecast)', hi: 'मासिक व जन्मदिन-से-जन्मदिन व्यक्तिगत वर्ष मार्गदर्शन (9-वर्षीय चक्र)' },
  { en: 'Limited Personal Questions Answered Personally by Acharya Prashant + Vastu Sync', hi: 'आचार्य प्रशांत द्वारा व्यक्तिगत प्रश्नों के उत्तर + कुआ वास्तु व परिवार मिलान' },
];

export function MemberSubscribeModal({
  person,
  plan,
  onClose,
  onSubscribed,
}: {
  person: MemberPerson;
  plan: MemberPlanInfo;
  onClose: () => void;
  onSubscribed: () => Promise<void> | void;
}) {
  const { me, lang, t } = useApp();
  const hi = lang === 'hi';
  const L = (en: string, h: string) => (hi ? h : en);
  const intl = plan.price.currency === 'USD';

  const [billingName, setBillingName] = React.useState(me?.user?.name || person.fullName);
  const [state, setState] = React.useState(me?.user?.billingState || person.state || (intl ? OUTSIDE_INDIA : 'Delhi'));
  const [phone, setPhone] = React.useState(person.mobile || me?.user?.phone || '');
  const [coupon, setCoupon] = React.useState('');
  const [discount, setDiscount] = React.useState(0);
  const [couponMsg, setCouponMsg] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  const [order, setOrder] = React.useState<CheckoutOrder | null>(null);

  const cur = plan.price.currency;
  const finalPrice = Math.max(100, plan.price.price - discount);

  async function applyCoupon() {
    setCouponMsg(null);
    try {
      const r = await api<{ discountPaise: number }>('/api/billing/coupon', { method: 'POST', json: { planCode: plan.code, code: coupon } });
      setDiscount(r.discountPaise);
      setCouponMsg(`-${formatMoney(r.discountPaise, cur)}`);
    } catch {
      setDiscount(0);
      setCouponMsg(L('Invalid or inapplicable coupon', 'अमान्य कूपन'));
    }
  }

  async function startCheckout() {
    setBusy(true);
    setErr(null);
    try {
      const o = await api<CheckoutOrder>('/api/billing/checkout', {
        method: 'POST',
        json: {
          planCode: plan.code,
          profileId: person.id,
          billingName,
          billingState: state,
          phone: phone || undefined,
          coupon: discount ? coupon : undefined,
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
            description: `${plan.name} — ${person.fullName}`,
            order_id: o.orderId,
            prefill: o.prefill,
            theme: { color: '#d4af37' },
          });
          setPending(true);
          const st = await confirmRazorpayPayment(resp);
          setPending(false);
          if (st === 'paid') await onSubscribed();
          else setErr(L('Payment pending confirmation.', 'भुगतान की पुष्टि लंबित है।'));
        } catch (e: unknown) {
          setPending(false);
          if ((e as Error)?.message !== 'PAYMENT_CANCELLED') {
            setErr(L('Payment could not be completed.', 'भुगतान पूरा नहीं हो सका।'));
          }
        }
        setBusy(false);
        return;
      }
      if (o.gateway === 'cashfree') {
        await loadCashfreeJs();
        const cf = getCashfreeGlobal()!({ mode: o.mode === 'production' ? 'production' : 'sandbox' });
        const r = await cf.checkout({ paymentSessionId: o.paymentSessionId, redirectTarget: '_modal' });
        if (r.redirect) return;
        setPending(true);
        const st = await confirmCashfree(o.orderId);
        setPending(false);
        if (st === 'paid') await onSubscribed();
        else setErr(L('Payment pending or failed.', 'भुगतान विफल या लंबित रहा।'));
        setBusy(false);
        return;
      }
      setBusy(false); // mock test mode
    } catch (e) {
      setPending(false);
      setErr(e instanceof ApiError ? (t.pricing.errors[e.body.error ?? ''] ?? e.message) : L('Server error.', 'सर्वर त्रुटि।'));
      setBusy(false);
    }
  }

  async function completeMockPay(orderId: string) {
    setBusy(true);
    try {
      await api('/api/billing/mock-pay', { method: 'POST', json: { orderId } });
      await onSubscribed();
    } catch {
      setErr(L('Could not activate subscription.', 'सदस्यता सक्रिय नहीं हो सकी।'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="glass w-full max-w-lg rounded-xl border border-gold/40 bg-background p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold">
              {L('Member-Wise Annual Subscription', 'सदस्य-वार वार्षिक सदस्यता')}
            </p>
            <h2 className="font-serif text-xl font-bold">{person.fullName}</h2>
            <p className="text-xs text-muted-foreground">
              {L(`1 Year Pass · Includes ${plan.questionLimit} Questions answered by ${MEMBER_EXPERT_NAME}`, `1 वर्ष पास · ${MEMBER_EXPERT_NAME} द्वारा ${plan.questionLimit} प्रश्नों के उत्तर सहित`)}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={L('Close', 'बंद करें')}><X className="h-4 w-4" /></Button>
        </div>

        <ul className="mb-4 space-y-1.5 rounded-lg border border-gold/25 bg-gold/5 p-3 text-xs">
          {FEATURES_LIST.map((f, i) => (
            <li key={i} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
              <span>{hi ? f.hi : f.en}</span>
            </li>
          ))}
        </ul>

        <div className="space-y-3">
          <Field label={L('Billing name', 'बिलिंग नाम')} htmlFor="mc-bn">
            <Input id="mc-bn" value={billingName} onChange={(e) => setBillingName(e.target.value)} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={L('State', 'राज्य')} htmlFor="mc-st" required>
              <Select id="mc-st" value={state} onChange={(e) => setState(e.target.value)}>
                <option value={OUTSIDE_INDIA}>{L('Outside India', 'भारत के बाहर')}</option>
                {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </Select>
            </Field>
            <Field label={L('Mobile number', 'मोबाइल नंबर')} htmlFor="mc-ph" required>
              <Input id="mc-ph" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" />
            </Field>
          </div>

          <div className="flex items-end gap-2">
            <Field label={L('Coupon code', 'कूपन कोड')} htmlFor="mc-cp" className="flex-1">
              <Input id="mc-cp" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} />
            </Field>
            <Button variant="outline" onClick={applyCoupon} disabled={!coupon}>{L('Apply', 'लागू करें')}</Button>
          </div>
          {couponMsg && <p className={cn('text-xs', discount ? 'text-success' : 'text-danger')}>{couponMsg}</p>}

          <div className="rounded-md border border-border/60 bg-muted/60 p-3 text-sm">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{L('Regular Annual Price', 'नियमित वार्षिक शुल्क')}</span>
              <span className="line-through">{formatMoney(plan.price.real, cur)}</span>
            </div>
            <div className="mt-1 flex justify-between font-bold text-gold">
              <span>{L('Annual Member Offer (365 Days)', 'वार्षिक सदस्य ऑफर (365 दिन)')}</span>
              <span>{formatMoney(finalPrice, cur)}</span>
            </div>
          </div>

          {err && <p className="text-xs text-danger" role="alert">{err}</p>}
          {pending && <p className="text-xs text-gold">{L('Confirming payment…', 'भुगतान की पुष्टि हो रही है…')}</p>}

          {order?.mock ? (
            <Button variant="gold" className="w-full" disabled={busy} onClick={() => completeMockPay(order.orderId)}>
              {L(`Simulate Payment (${formatMoney(order.amountPaise, order.currency)})`, `टेस्ट भुगतान पूरा करें (${formatMoney(order.amountPaise, order.currency)})`)}
            </Button>
          ) : (
            <Button variant="gold" className="w-full" disabled={busy || !state || !phone.trim()} onClick={startCheckout}>
              <Crown className="h-4 w-4" />
              {busy ? L('Starting checkout…', 'प्रक्रिया जारी…') : L(`Activate 1-Year Pass for ${person.fullName.split(' ')[0]} · ${formatMoney(finalPrice, cur)}`, `${person.fullName.split(' ')[0]} के लिए 1-वर्ष पास सक्रिय करें · ${formatMoney(finalPrice, cur)}`)}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

type HubTab = 'calendar' | 'assistant' | 'manifest' | 'tips' | 'work' | 'monthly' | 'year' | 'qa' | 'extra';

export function MemberCareDrawer({
  person,
  initialSub,
  plan,
  onClose,
  onOpenSubscribe,
}: {
  person: MemberPerson;
  initialSub: MemberSubSummary;
  plan: MemberPlanInfo | null;
  onClose: () => void;
  onOpenSubscribe: () => void;
}) {
  const { lang } = useApp();
  const hi = lang === 'hi';
  const L = (en: string, h: string) => (hi ? h : en);

  const [tab, setTab] = React.useState<HubTab>('calendar');
  const [workCat, setWorkCat] = React.useState<WorkCategory>('business');
  const [assistantDate, setAssistantDate] = React.useState<string | null>(null);
  const [data, setData] = React.useState<MemberHubData | null>(null);
  const [locked, setLocked] = React.useState(!initialSub.subscribed);
  const [err, setErr] = React.useState<string | null>(null);

  const [qTopic, setQTopic] = React.useState<QuestionTopic>('work_start');
  const [qText, setQText] = React.useState('');
  const [qBusy, setQBusy] = React.useState(false);
  const [qMsg, setQMsg] = React.useState<{ ok: boolean; text: string } | null>(null);

  const loadHub = React.useCallback(async () => {
    if (!initialSub.subscribed) {
      setLocked(true);
      setData(null);
      return;
    }
    setErr(null);
    try {
      const res = await api<MemberHubData>(`/api/member-care?memberId=${encodeURIComponent(person.id)}`);
      setData(res);
      setLocked(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 402) {
        setLocked(true);
        setData(null);
      } else {
        setErr(L('Could not load member guidance.', 'सदस्य मार्गदर्शन लोड नहीं हो सका।'));
      }
    }
  }, [person.id, initialSub.subscribed, hi]);

  React.useEffect(() => { loadHub(); }, [loadHub]);

  async function submitQuestion(e: React.FormEvent) {
    e.preventDefault();
    setQMsg(null);
    setQBusy(true);
    try {
      const r = await api<{ question: MemberQuestionRow; subscription: MemberSubSummary }>('/api/member-care/questions', {
        method: 'POST',
        json: { profileId: person.id, topic: qTopic, question: qText },
      });
      setData((prev) => prev ? { ...prev, subscription: r.subscription, questions: [r.question, ...prev.questions] } : prev);
      setQText('');
      setQMsg({
        ok: true,
        text: L(`Sent to ${MEMBER_EXPERT_NAME}. You will receive a personal answer here soon.`, `प्रश्न ${MEMBER_EXPERT_NAME} को भेज दिया गया है। उत्तर शीघ्र यहीं दिखेगा।`),
      });
    } catch (e) {
      const code = e instanceof ApiError ? e.body.error : '';
      setQMsg({
        ok: false,
        text: code === 'QUESTION_LIMIT_REACHED'
          ? L('Annual question quota reached for this member.', 'इस सदस्य की वार्षिक प्रश्न सीमा पूर्ण हो चुकी है।')
          : code === 'MEMBER_SUBSCRIPTION_REQUIRED'
            ? L('Active annual subscription required.', 'सक्रिय वार्षिक सदस्यता आवश्यक है।')
            : L('Could not submit question (minimum 8 characters).', 'प्रश्न सबमिट नहीं हो सका (कम से कम 8 अक्षर लिखें)।'),
      });
    } finally {
      setQBusy(false);
    }
  }

  const TABS: { id: HubTab; en: string; hi: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'calendar', en: 'Good / Bad Calendar', hi: 'शुभ-अशुभ कैलेंडर', icon: Calendar },
    { id: 'assistant', en: 'Personal Assistant', hi: 'पर्सनल असिस्टेंट', icon: Bot },
    { id: 'manifest', en: 'Manifest & Reminders', hi: 'संकल्प व रिमाइंडर', icon: Bell },
    { id: 'work', en: 'Work Start Plan', hi: 'कार्य शुभारंभ', icon: CheckCircle2 },
    { id: 'tips', en: 'Remedies & Tips', hi: 'उपाय व टिप्स', icon: Sparkles },
    { id: 'monthly', en: 'Monthly Guide', hi: 'मासिक मार्गदर्शन', icon: Sun },
    { id: 'year', en: 'Personal Year', hi: 'व्यक्तिगत वर्ष', icon: Crown },
    { id: 'extra', en: 'Vastu & Family', hi: 'वास्तु व परिवार', icon: Compass },
    { id: 'qa', en: `Ask ${MEMBER_EXPERT_NAME}`, hi: `${MEMBER_EXPERT_NAME} से पूछें`, icon: MessageSquare },
  ];

  const sub = data?.subscription ?? initialSub;
  const g = data?.guidance;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-5" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="glass flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-gold/40 bg-background shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-gold/5 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-xl font-bold sm:text-2xl">{person.fullName}</h2>
              {sub.subscribed ? (
                <Badge tone="good">{L('Annual Pass Active', 'वार्षिक पास सक्रिय')}</Badge>
              ) : (
                <Badge tone="warn"><Lock className="mr-1 inline h-3 w-3" /> {L('Subscription Required', 'सदस्यता आवश्यक')}</Badge>
              )}
            </div>
            {sub.subscribed && sub.endsAt ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {L(`Valid till ${new Date(sub.endsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · ${sub.questionsRemaining}/${sub.questionLimit} questions left`,
                  `वैधता: ${new Date(sub.endsAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · ${sub.questionsRemaining}/${sub.questionLimit} प्रश्न शेष`)}
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {L('Member-wise subscription unlocks all personalised guidance and expert Q&A.', 'सदस्य-वार वार्षिक पैकेज से सभी मार्गदर्शन और विशेषज्ञ प्रश्न-उत्तर अनलॉक होते हैं।')}
              </p>
            )}
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={L('Close', 'बंद करें')}><X className="h-5 w-5" /></Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {locked ? (
            <div className="mx-auto max-w-xl rounded-xl border border-gold/40 bg-gold/5 p-6 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/50 bg-gold/15 text-gold">
                <Lock className="h-7 w-7" />
              </div>
              <h3 className="font-serif text-2xl font-bold">
                {L(`Annual Numerology Package for ${person.fullName}`, `${person.fullName} के लिए वार्षिक अंकज्योतिष पैकेज`)}
              </h3>
              <p className="text-sm text-muted-foreground">
                {L('All member features (Work Start Muhurta Planning, Monthly & Personal Year Guidance, Remedies & Q&A by Acharya Prashant) are strictly available to actively subscribed members.',
                  'कार्य शुभारंभ मुहूर्त, मासिक व व्यक्तिगत वर्ष मार्गदर्शन, दैनिक उपाय और आचार्य प्रशांत द्वारा प्रश्न-उत्तर केवल सक्रिय वार्षिक सदस्यता पर ही उपलब्ध हैं।')}
              </p>
              <ul className="space-y-2 rounded-lg border border-border/60 bg-background/60 p-4 text-left text-sm">
                {FEATURES_LIST.map((f, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                    <span>{hi ? f.hi : f.en}</span>
                  </li>
                ))}
              </ul>
              {plan && (
                <div className="pt-2">
                  <p className="mb-3 text-lg font-bold text-gold">
                    <span className="mr-2 text-sm font-normal text-muted-foreground line-through">{formatMoney(plan.price.real, plan.price.currency)}</span>
                    {formatMoney(plan.price.price, plan.price.currency)} <span className="text-xs font-normal text-muted-foreground">/ {L('Year', 'वर्ष')}</span>
                  </p>
                  <Button variant="gold" size="lg" onClick={onOpenSubscribe}>
                    <Crown className="h-4 w-4" />
                    {L(`Subscribe Annual Package for ${person.fullName.split(' ')[0]}`, `${person.fullName.split(' ')[0]} के लिए वार्षिक पैकेज लें`)}
                  </Button>
                </div>
              )}
            </div>
          ) : err ? (
            <p className="text-sm text-danger">{err}</p>
          ) : !g ? (
            <div className="h-48 animate-pulse rounded-xl bg-muted/40" />
          ) : (
            <div className="space-y-5">
              {/* Navigation Pills */}
              <div className="flex flex-wrap gap-1.5 border-b border-border/60 pb-3">
                {TABS.map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setTab(tb.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition sm:text-sm',
                      tab === tb.id ? 'border-gold bg-gold/20 text-gold font-semibold' : 'border-border/70 hover:border-gold/40',
                    )}
                  >
                    <tb.icon className="h-3.5 w-3.5" />
                    {hi ? tb.hi : tb.en}
                    {tb.id === 'qa' && (
                      <span className="rounded-full bg-gold/20 px-1.5 py-0.5 text-[10px] font-bold text-gold">
                        {sub.questionsRemaining}/{sub.questionLimit}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* 0A. INDIVIDUAL NUMEROLOGY CALENDAR (GOOD / BAD DAYS) */}
              {tab === 'calendar' && (
                <NumerologyCalendarTab
                  memberName={person.fullName}
                  g={g}
                  onAskAboutDate={(iso) => {
                    setAssistantDate(iso);
                    setTab('assistant');
                  }}
                />
              )}

              {/* 0B. AUTOMATED RULES-BASED PERSONAL NUMEROLOGIST ASSISTANT */}
              {tab === 'assistant' && (
                <PersonalAssistantTab
                  profileId={person.id}
                  g={g}
                  prefillDate={assistantDate}
                  onClearPrefillDate={() => setAssistantDate(null)}
                />
              )}

              {/* 0C. MANIFESTATION GUIDE & AUTOMATED REMINDERS */}
              {tab === 'manifest' && (
                <ManifestRemindersTab memberName={person.fullName} g={g} />
              )}

              {/* 1. HELP & TIPS */}
              {tab === 'tips' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-gold/40 bg-gold/10 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                      {L(`Today's Vibration (Personal Day #${g.helpAndTips.todayVibration})`, `आज की ऊर्जा (व्यक्तिगत दिन अंक ${g.helpAndTips.todayVibration})`)}
                    </p>
                    <p className="mt-1 text-base font-medium">{hi ? g.helpAndTips.todayTip.hi : g.helpAndTips.todayTip.en}</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="rounded-lg border border-border/60 p-3">
                      <p className="text-xs text-muted-foreground">{L('Moolank (Driver)', 'मूलांक')}</p>
                      <p className="text-2xl font-bold text-gold">{g.member.moolank}</p>
                      <p className="text-xs text-muted-foreground">{hi ? g.member.moolankPlanet.hi : g.member.moolankPlanet.en}</p>
                    </div>
                    <div className="rounded-lg border border-border/60 p-3">
                      <p className="text-xs text-muted-foreground">{L('Bhagyank (Conductor)', 'भाग्यांक')}</p>
                      <p className="text-2xl font-bold text-gold">{g.member.bhagyank}</p>
                      <p className="text-xs text-muted-foreground">{hi ? g.member.bhagyankPlanet.hi : g.member.bhagyankPlanet.en}</p>
                    </div>
                    <div className="rounded-lg border border-border/60 p-3">
                      <p className="text-xs text-muted-foreground">{L('Friendly Numbers', 'मित्र अंक')}</p>
                      <p className="mt-1 text-lg font-bold text-success">{g.helpAndTips.friendlyNumbers.join(', ')}</p>
                      <p className="text-xs text-muted-foreground">{L('Avoid:', 'बचें:')} {g.helpAndTips.avoidNumbers.join(', ') || '—'}</p>
                    </div>
                    <div className="rounded-lg border border-border/60 p-3">
                      <p className="text-xs text-muted-foreground">{L('Lucky Colours', 'शुभ रंग')}</p>
                      <p className="mt-1 text-sm font-semibold">{g.helpAndTips.luckyColours.join(', ')}</p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border/60 p-4 space-y-2">
                    <h3 className="font-semibold text-gold">{L('Daily Spiritual Remedy & Mantra', 'दैनिक उपाय व मंत्र')}</h3>
                    <p className="text-sm"><span className="font-medium">{L('Beej Mantra:', 'बीज मंत्र:')}</span> {g.helpAndTips.mantra.beej}</p>
                    <p className="text-sm text-muted-foreground">
                      {L(`Auspicious Days: ${g.helpAndTips.bestWeekdays.map((w) => w.weekday.en).join(', ')} · Deity: ${g.helpAndTips.mantra.deity}`,
                        `शुभ वार: ${g.helpAndTips.bestWeekdays.map((w) => w.weekday.hi).join(', ')} · आराध्य: ${g.helpAndTips.mantra.deity}`)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border/60 p-4 space-y-2.5">
                    <h3 className="font-semibold">{L('Lo Shu Missing Number Help & Remedies', 'लो शू अनुपस्थित अंक सहायता व उपाय')}</h3>
                    {g.helpAndTips.missingRemedies.length === 0 ? (
                      <p className="text-sm text-success">{L('All numbers 1–9 are balanced in your chart!', 'आपकी कुंडली में 1 से 9 सभी अंक उपस्थित हैं!')}</p>
                    ) : (
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {g.helpAndTips.missingRemedies.map((m) => (
                          <div key={m.number} className="rounded-lg bg-muted/40 p-3 text-xs">
                            <p className="font-semibold text-gold">#{m.number} ({hi ? m.planet.hi : m.planet.en})</p>
                            <p className="mt-1 text-muted-foreground">{hi ? m.remedy.hi : m.remedy.en}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* 2. WORK START PLANNING */}
              {tab === 'work' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-semibold">{L('Work Start Planning as per Your Numerology', 'आपकी अंकज्योतिष के अनुसार कार्य शुभारंभ योजना')}</h3>
                      <p className="text-xs text-muted-foreground">{L('Filter auspicious upcoming dates for your exact work goal:', 'अपने कार्य के अनुसार शुभ तिथियाँ चुनें:')}</p>
                    </div>
                    <Select value={workCat} onChange={(e) => setWorkCat(e.target.value as WorkCategory)} className="w-64 text-sm">
                      {WORK_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{hi ? WORK_CATEGORY_LABELS[c].hi : WORK_CATEGORY_LABELS[c].en}</option>
                      ))}
                    </Select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {g.workStartPlanner.byCategory[workCat].map((d) => (
                      <div key={d.iso} className="rounded-xl border border-gold/40 bg-gold/5 p-3.5">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold">{hi ? d.label.hi : d.label.en} · {hi ? d.weekday.hi : d.weekday.en}</p>
                          <Badge tone="good">{d.score}%</Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{hi ? d.reason.hi : d.reason.en}</p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-border/60 p-4">
                    <h4 className="mb-2.5 text-sm font-semibold">{L('Next 30 Days Auspiciousness Map', 'आगामी 30 दिनों का शुभ-अशुभ कैलेंडर')}</h4>
                    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6">
                      {g.workStartPlanner.calendar30.map((d) => (
                        <div
                          key={d.iso}
                          title={hi ? d.reason.hi : d.reason.en}
                          className={cn(
                            'rounded-md border p-2 text-center text-[11px]',
                            d.status === 'auspicious' ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                              : d.status === 'supportive' ? 'border-gold/50 bg-gold/10 text-gold'
                                : d.status === 'avoid' ? 'border-danger/50 bg-danger/10 text-danger'
                                  : 'border-border/50 text-muted-foreground',
                          )}
                        >
                          <p className="font-bold">{d.iso.slice(8, 10)}/{d.iso.slice(5, 7)}</p>
                          <p className="truncate text-[10px]">{hi ? d.weekday.hi : d.weekday.en.slice(0, 3)}</p>
                          <p className="text-[10px]">{d.score}%</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {g.workStartPlanner.avoidDates.length > 0 && (
                    <div className="rounded-xl border border-danger/30 bg-danger/5 p-4">
                      <h4 className="text-sm font-semibold text-danger">{L('Dates to Avoid for Major Launches / Agreements', 'नया कार्य / अनुबंध टालने योग्य तिथियाँ')}</h4>
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {g.workStartPlanner.avoidDates.map((d) => (
                          <p key={d.iso} className="text-xs text-muted-foreground">
                            <strong className="text-foreground">{hi ? d.label.hi : d.label.en}</strong> — {hi ? d.reason.hi : d.reason.en}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 3. MONTHLY GUIDANCE */}
              {tab === 'monthly' && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {g.monthlyGuidance.upcoming.map((m, idx) => (
                      <div key={`${m.year}-${m.month}`} className={cn('rounded-xl border p-4 space-y-2', idx === 0 ? 'border-gold bg-gold/10' : 'border-border/60')}>
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs uppercase tracking-wider text-gold">
                              {idx === 0 ? L('Current Month', 'वर्तमान माह') : L('Upcoming Month', 'आगामी माह')} · PM #{m.personalMonth}
                            </p>
                            <h4 className="font-serif text-lg font-bold">{hi ? m.label.hi : m.label.en}</h4>
                          </div>
                          <Badge tone={m.score >= 70 ? 'good' : 'gold'}>{m.score}%</Badge>
                        </div>
                        <p className="text-sm font-semibold">{hi ? m.theme.hi : m.theme.en}</p>
                        <p className="text-xs text-muted-foreground"><strong>{L('Work & Career:', 'कार्य व करियर:')}</strong> {hi ? m.career.hi : m.career.en}</p>
                        <p className="text-xs text-muted-foreground"><strong>{L('Finance:', 'धन व निर्णय:')}</strong> {hi ? m.finance.hi : m.finance.en}</p>
                        <p className="text-xs text-muted-foreground"><strong>{L('Caution:', 'सावधानी:')}</strong> {hi ? m.wellbeing.hi : m.wellbeing.en}</p>
                        <p className="rounded bg-background/60 px-2.5 py-1.5 text-xs text-gold">✦ {hi ? m.remedy.hi : m.remedy.en}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. PERSONAL YEAR GUIDANCE */}
              {tab === 'year' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-gold/40 bg-gold/10 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-gold">
                          {L(`Active Personal Year #${g.personalYearGuidance.personalYear} (${g.personalYearGuidance.planet.en})`,
                            `सक्रिय व्यक्तिगत वर्ष ${g.personalYearGuidance.personalYear} (${g.personalYearGuidance.planet.hi})`)}
                        </p>
                        <h3 className="font-serif text-2xl font-bold">{hi ? g.personalYearGuidance.title.hi : g.personalYearGuidance.title.en}</h3>
                      </div>
                      <Badge tone="gold">{g.personalYearGuidance.period.label}</Badge>
                    </div>
                    <p className="text-sm">{hi ? g.personalYearGuidance.overview.hi : g.personalYearGuidance.overview.en}</p>
                    <div className="grid gap-3 pt-2 sm:grid-cols-2">
                      <div className="rounded-lg bg-background/70 p-3">
                        <p className="mb-1.5 text-xs font-semibold text-emerald-400">{L('What to Focus On (Do’s)', 'क्या करें (शुभ प्राथमिकताएँ)')}</p>
                        <ul className="space-y-1 text-xs text-muted-foreground">
                          {g.personalYearGuidance.dos.map((d, i) => <li key={i}>• {hi ? d.hi : d.en}</li>)}
                        </ul>
                      </div>
                      <div className="rounded-lg bg-background/70 p-3">
                        <p className="mb-1.5 text-xs font-semibold text-amber-400">{L('What to Avoid (Cautions)', 'क्या सावधानी रखें')}</p>
                        <ul className="space-y-1 text-xs text-muted-foreground">
                          {g.personalYearGuidance.cautions.map((c, i) => <li key={i}>• {hi ? c.hi : c.en}</li>)}
                        </ul>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <strong>{L('Next Year Preview:', 'आगामी वर्ष झलक:')}</strong> PY #{g.personalYearGuidance.nextYear.personalYear} ({g.personalYearGuidance.nextYear.period.label}) — {hi ? g.personalYearGuidance.nextYear.title.hi : g.personalYearGuidance.nextYear.title.en}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border/60 p-4">
                    <h4 className="mb-2.5 text-sm font-semibold">{L('9-Year Numerology Roadmap', '9-वर्षीय अंकज्योतिष चक्र')}</h4>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {g.personalYearGuidance.cycle9.map((y, idx) => (
                        <div key={y.year} className={cn('rounded-lg border p-2.5 text-xs', idx === 0 ? 'border-gold bg-gold/10' : 'border-border/50')}>
                          <p className="font-bold text-gold">PY #{y.personalYear} · {y.year}</p>
                          <p className="text-[11px] text-muted-foreground">{y.label}</p>
                          <p className="mt-1 font-medium">{hi ? y.theme.hi : y.theme.en}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* 5. LIMITED Q&A ANSWERED BY ACHARYA PRASHANT */}
              {tab === 'qa' && (
                <div className="space-y-5">
                  <div className="rounded-xl border border-gold/40 bg-gold/5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="flex items-center gap-1.5 font-semibold text-gold">
                          <HelpCircle className="h-4 w-4" />
                          {L(`Personal Questions Answered by ${MEMBER_EXPERT_NAME}`, `${MEMBER_EXPERT_NAME} द्वारा व्यक्तिगत प्रश्नों के उत्तर`)}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {L(`Limited to ${sub.questionLimit} questions per annual membership for ${person.fullName}.`,
                            `${person.fullName} की वार्षिक सदस्यता में प्रति वर्ष ${sub.questionLimit} प्रश्न सीमित हैं।`)}
                        </p>
                      </div>
                      <Badge tone={sub.questionsRemaining > 0 ? 'good' : 'warn'}>
                        {L(`${sub.questionsRemaining} of ${sub.questionLimit} remaining`, `${sub.questionsRemaining} / ${sub.questionLimit} शेष`)}
                      </Badge>
                    </div>

                    <form onSubmit={submitQuestion} className="mt-4 space-y-3">
                      <div className="grid gap-3 sm:grid-cols-[240px_1fr]">
                        <Field label={L('Topic', 'विषय')}>
                          <Select value={qTopic} onChange={(e) => setQTopic(e.target.value as QuestionTopic)} disabled={sub.questionsRemaining <= 0}>
                            {QUESTION_TOPICS.map((tp) => (
                              <option key={tp} value={tp}>{hi ? QUESTION_TOPIC_LABELS[tp].hi : QUESTION_TOPIC_LABELS[tp].en}</option>
                            ))}
                          </Select>
                        </Field>
                        <Field label={L('Your Question', 'आपका प्रश्न')}>
                          <textarea
                            rows={3}
                            required
                            minLength={8}
                            maxLength={1500}
                            disabled={sub.questionsRemaining <= 0}
                            value={qText}
                            onChange={(e) => setQText(e.target.value)}
                            placeholder={sub.questionsRemaining <= 0
                              ? L('Annual question limit used up for this subscription period.', 'इस वर्ष की प्रश्न सीमा पूरी हो चुकी है।')
                              : L('Ask a clear question about work start, career, business, finances or family…', 'कार्य शुभारंभ, नौकरी, व्यापार, धन या परिवार के बारे में स्पष्ट प्रश्न लिखें…')}
                            className="w-full rounded-md border border-input bg-background/70 p-2.5 text-sm"
                          />
                        </Field>
                      </div>
                      {qMsg && <p className={cn('text-xs', qMsg.ok ? 'text-success' : 'text-danger')}>{qMsg.text}</p>}
                      <Button type="submit" variant="gold" disabled={qBusy || sub.questionsRemaining <= 0 || qText.trim().length < 8}>
                        <Send className="h-4 w-4" />
                        {qBusy ? L('Sending…', 'भेजा जा रहा है…') : L(`Ask ${MEMBER_EXPERT_NAME}`, `${MEMBER_EXPERT_NAME} को प्रश्न भेजें`)}
                      </Button>
                    </form>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-semibold">{L('Question History & Expert Replies', 'प्रश्न इतिहास व विशेषज्ञ उत्तर')}</h4>
                    {data?.questions.length === 0 ? (
                      <p className="text-sm text-muted-foreground">{L('No questions asked yet under this annual pass.', 'इस वार्षिक पास के अंतर्गत अभी कोई प्रश्न नहीं पूछा गया है।')}</p>
                    ) : (
                      data?.questions.map((q) => (
                        <div key={q.id} className="rounded-xl border border-border/60 p-4 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-gold">
                              {hi ? QUESTION_TOPIC_LABELS[q.topic as QuestionTopic]?.hi ?? q.topic : QUESTION_TOPIC_LABELS[q.topic as QuestionTopic]?.en ?? q.topic}
                            </span>
                            <Badge tone={q.status === 'answered' ? 'good' : 'warn'}>
                              {q.status === 'answered' ? L(`Answered by ${q.answeredBy}`, `${q.answeredBy} द्वारा उत्तरित`) : L(`Awaiting ${q.answeredBy}`, `${q.answeredBy} की प्रतीक्षा में`)}
                            </Badge>
                          </div>
                          <p className="text-sm font-medium">{q.question}</p>
                          {q.answer && (
                            <div className="rounded-lg border border-gold/30 bg-gold/5 p-3 text-sm">
                              <p className="mb-1 text-xs font-semibold text-gold">{q.answeredBy} · {q.answeredAt ? new Date(q.answeredAt).toLocaleDateString('en-IN') : ''}</p>
                              <p className="whitespace-pre-wrap">{q.answer}</p>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* 6. VASTU & FAMILY SYNC */}
              {tab === 'extra' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-border/60 p-4 space-y-3">
                    <h3 className="flex items-center gap-1.5 font-semibold text-gold">
                      <Compass className="h-4 w-4" />
                      {L(`Kua #${g.member.kua} Vastu & Lucky Identifiers`, `कुआ #${g.member.kua} वास्तु दिशा व शुभ अंक`)}
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                      <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">{L('Best Desk / Wealth Direction', 'सर्वश्रेष्ठ कार्य/धन दिशा')}</p><p className="mt-1 text-sm font-bold text-gold">{hi ? g.luckyIdentifiers.deskDirection.hi : g.luckyIdentifiers.deskDirection.en}</p></div>
                      <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">{L('Health Direction', 'स्वास्थ्य दिशा')}</p><p className="mt-1 text-sm font-bold">{hi ? g.luckyIdentifiers.healthDirection.hi : g.luckyIdentifiers.healthDirection.en}</p></div>
                      <div className="rounded-lg bg-muted/40 p-3"><p className="text-muted-foreground">{L('Relationship Direction', 'संबंध दिशा')}</p><p className="mt-1 text-sm font-bold">{hi ? g.luckyIdentifiers.relationshipDirection.hi : g.luckyIdentifiers.relationshipDirection.en}</p></div>
                      <div className="rounded-lg bg-danger/10 p-3"><p className="text-danger">{L('Direction to Avoid', 'बचने योग्य दिशा')}</p><p className="mt-1 text-sm font-bold">{hi ? g.luckyIdentifiers.avoidDirection.hi : g.luckyIdentifiers.avoidDirection.en}</p></div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      <strong>{L('Lucky Compound Numbers (for House / Vehicle / Brand):', 'शुभ संयुक्त अंक (घर / वाहन / ब्रांड हेतु):')}</strong> {g.luckyIdentifiers.luckyCompoundTotals.join(', ')}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border/60 p-4 space-y-3">
                    <h3 className="flex items-center gap-1.5 font-semibold">
                      <Users className="h-4 w-4 text-gold" />
                      {L('Family Harmony Sync', 'परिवार सामंजस्य मिलान')}
                    </h3>
                    {g.familySync.length === 0 ? (
                      <p className="text-xs text-muted-foreground">{L('Add another family member to compare joint harmony & launch synergy.', 'संयुक्त तालमेल देखने के लिए परिवार का एक और सदस्य जोड़ें।')}</p>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {g.familySync.map((f) => (
                          <div key={f.memberId} className="rounded-lg border border-border/60 p-3 text-xs">
                            <div className="flex items-center justify-between">
                              <p className="font-semibold">{f.name} <span className="text-muted-foreground">({f.relation})</span></p>
                              <Badge tone={f.harmony >= 75 ? 'good' : f.harmony >= 50 ? 'gold' : 'warn'}>{f.harmony}%</Badge>
                            </div>
                            <p className="mt-1 text-muted-foreground">{L(`Moolank ${f.moolank} · Bhagyank ${f.bhagyank}`, `मूलांक ${f.moolank} · भाग्यांक ${f.bhagyank}`)}</p>
                            <p className="mt-1">{hi ? f.summary.hi : f.summary.en}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

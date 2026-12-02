import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight, Bell, Bot, CalendarDays, CheckCircle2, Compass, Crown,
  Flame, LockKeyhole, MessageSquare, ShieldCheck, Sparkles, Sun, Users,
} from 'lucide-react';
import { Bi } from '@/components/i18n/bi';
import { DisclaimerNote } from '@/components/legal/disclaimer-note';
import { HeroArt } from '@/components/services/hero-art';
import { AnnualPackageInteractive } from '@/components/services/annual-package-tools';
import { DEFAULT_PLANS, getPlan } from '@/lib/billing/plans';
import { formatMoney, planPrice } from '@/lib/billing/currency';
import { DEFAULT_MEMBER_QUESTION_LIMIT, MEMBER_ANNUAL_CODE, MEMBER_EXPERT_NAME } from '@/lib/member-care/constants';
import { memberQuestionLimitFromPlan } from '@/lib/member-care/store';
import { abs, EXPERT, jsonLd as toLd } from '@/lib/seo/site';

const PATH = '/annual-numerology-package';
const TITLE = 'Sankalp 365 – Annual Numerology Suite (Calendar, AI Assistant & Remedies)';
const DESC = 'Sankalp 365 by myNumerologist: Member-wise 365-day Good & Bad Day Calendar, Best Work Start Muhurta Planner, Rules-Based Personal Assistant, Manifestation Guide, .ics Reminders & Expert Q&A.';

export const revalidate = 300;

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: PATH },
  keywords: [
    'annual numerology package',
    'numerology calendar good bad days',
    'best day to start business numerology',
    'personal numerologist assistant',
    'numerology manifestation guide',
    'daily numerology remedies',
    'acharya nandram annual pass',
  ],
  openGraph: {
    title: TITLE,
    description: DESC,
    url: PATH,
    type: 'website',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Annual Numerology Package by myNumerologist' }],
  },
};

const MODULES = [
  {
    icon: CalendarDays,
    en: ['365-Day Good / Bad Calendar', 'Every single day rated for your Moolank, Bhagyank & Personal Day — see Power Days, Supportive Days and Caution Days across 12 months.'],
    hi: ['365-दिन शुभ / अशुभ कैलेंडर', 'आपके मूलांक, भाग्यांक और व्यक्तिगत दिन के अनुसार पूरे वर्ष के हर दिन की शुभता — महाशुभ, सामान्य व सावधानी दिन।'],
  },
  {
    icon: CheckCircle2,
    en: ['Best Work Start Suggestions', 'Filter upcoming highest-scoring dates for Business Launch, Job Switch, Finance, Property, Contracts & Travel with Muhurta windows.'],
    hi: ['कार्य शुभारंभ के श्रेष्ठ दिन', 'नया व्यापार, नौकरी, निवेश, संपत्ति, अनुबंध व यात्रा के लिए आने वाली सर्वश्रेष्ठ शुभ तिथियाँ व समय।'],
  },
  {
    icon: Bot,
    en: ['Rules-Based Personal Assistant', 'Unlimited instant numerology answers powered by our deterministic rule engine — ask about any date, launch, money or family sync.'],
    hi: ['स्वचालित पर्सनल असिस्टेंट', 'हमारे नियम-आधारित इंजन द्वारा किसी भी तिथि, कार्य शुभारंभ, धन या परिवार से जुड़े प्रश्नों के त्वरित असीमित उत्तर।'],
  },
  {
    icon: Flame,
    en: ['Daily Manifestation Blueprint', 'Personalised archetype, daily affirmation, scripting ink colour, facing Kua direction, mantra repetition count & peak manifestation dates.'],
    hi: ['व्यक्तिगत मेनिफेस्टेशन गाइड', 'आपकी ऊर्जा के अनुसार दैनिक संकल्प, लेखन विधि, स्याही का रंग, कुआ मुख दिशा, मंत्र संख्या व श्रेष्ठ तिथियाँ।'],
  },
  {
    icon: Bell,
    en: ['Smart Alerts & Phone (.ics) Sync', 'Automated morning status alerts, upcoming Caution Day warnings, weekly remedy days & 1-click download into Google / Apple Calendar.'],
    hi: ['स्मार्ट अलर्ट और .ics कैलेंडर सिंक', 'स्वचालित शुभ व सावधानी चेतावनी, साप्ताहिक उपाय दिवस और सीधे Google / Apple कैलेंडर में रिमाइंडर सेव।'],
  },
  {
    icon: Sparkles,
    en: ['Lo Shu Missing & Planet Remedies', 'Simple, zero-cost daily habits, colours, Beej mantras and weekly daan tailored to your missing numbers and active Personal Year.'],
    hi: ['लो शू और ग्रह आधारित सरल उपाय', 'आपके अनुपस्थित अंकों और व्यक्तिगत वर्ष के लिए आसान दैनिक उपाय, शुभ रंग, बीज मंत्र व दान।'],
  },
  {
    icon: Sun,
    en: ['Monthly & 9-Year Roadmap', 'Personal Month forecasts for the next 6 months plus your birthday-to-birthday 9-year Personal Year timing cycle.'],
    hi: ['मासिक व 9-वर्षीय समय रोडमैप', 'अगले 6 महीनों का व्यक्तिगत माह मार्गदर्शन और जन्मदिन-से-जन्मदिन 9 वर्षों का जीवन चक्र।'],
  },
  {
    icon: MessageSquare,
    en: ['Personal Q&A with Acharya Prashant', 'Send up to 12 deep questions directly to Acharya Prashant alongside your unlimited automated assistant.'],
    hi: ['आचार्य प्रशांत से व्यक्तिगत प्रश्न-उत्तर', 'स्वचालित सहायक के साथ सीधे आचार्य प्रशांत से अधिकतम 12 व्यक्तिगत प्रश्न पूछने की सुविधा।'],
  },
];

const STEPS = [
  { icon: Users, en: ['Add a Member Profile', 'Add yourself or any family member with Name, Date of Birth & Gender (for Kua Vastu directions).'], hi: ['सदस्य प्रोफ़ाइल जोड़ें', 'अपना या परिवार के किसी सदस्य का नाम, जन्म तिथि व लिंग (कुआ दिशा हेतु) जोड़ें।'] },
  { icon: LockKeyhole, en: ['Activate 365-Day Pass', 'Pay securely once a year via UPI, Card, NetBanking or International Card ($ USD) with GST invoice receipt.'], hi: ['365-दिन पास सक्रिय करें', 'UPI, कार्ड, नेटबैंकिंग या अंतरराष्ट्रीय कार्ड द्वारा सुरक्षित भुगतान करें और तुरंत GST इनवॉइस पाएँ।'] },
  { icon: CalendarDays, en: ['Open Calendar & Sync Alerts', 'Explore Good & Caution days for every month and sync 60-day automated reminders straight to your phone calendar.'], hi: ['कैलेंडर देखें व अलर्ट जोड़ें', 'हर माह के शुभ व सावधानी दिन देखें और 60 दिनों के रिमाइंडर अपने फोन कैलेंडर में जोड़ें।'] },
  { icon: Bot, en: ['Use Assistant & Ask Expert', 'Check any future date or Work Start instantly anytime, plus send limited questions directly to Acharya Prashant.'], hi: ['सहायक व विशेषज्ञ का उपयोग करें', 'कभी भी किसी भी तिथि या कार्य शुभारंभ की जाँच करें और आचार्य प्रशांत से अपने प्रश्न पूछें।'] },
];

const FAQS: { en: [string, string]; hi: [string, string] }[] = [
  {
    en: ['How is the Good / Bad Day Calendar calculated?', 'Every date is scored dynamically against the member’s Moolank (Driver), Bhagyank (Conductor), Lo Shu relations, active Personal Year, Personal Month, Personal Day and weekday planet ruler — completely personalised per birth chart.'],
    hi: ['शुभ / अशुभ कैलेंडर की गणना कैसे होती है?', 'हर तिथि को सदस्य के मूलांक, भाग्यांक, लो शू संबंध, सक्रिय व्यक्तिगत वर्ष, व्यक्तिगत माह, व्यक्तिगत दिन और वार-स्वामी ग्रह के अनुसार जाँचा जाता है — यह हर सदस्य की जन्म कुंडली के अनुसार पूर्णतः व्यक्तिगत होता है।'],
  },
  {
    en: ['Is the Annual Package per family or per member?', 'It is strictly member-wise so every member receives their own birth-chart calendar, Personal Assistant, Manifestation Guide, Remedies and dedicated 12 expert questions — with full Family Harmony Sync across saved members.'],
    hi: ['क्या वार्षिक पैकेज प्रति परिवार है या प्रति सदस्य?', 'यह प्रति सदस्य है ताकि हर व्यक्ति को अपनी जन्म कुंडली के अनुसार अलग कैलेंडर, पर्सनल असिस्टेंट, मेनिफेस्टेशन गाइड, उपाय और 12 विशेषज्ञ प्रश्न मिलें — साथ ही परिवार सामंजस्य मिलान भी।'],
  },
  {
    en: ['How do the Reminders work?', 'Inside your hub, smart reminders highlight today’s status, upcoming Best Start Work dates, Caution days to avoid contracts, weekly planet remedy days and cycle shifts. One click downloads an .ics file with 8:00 AM phone reminders for Google, Apple or Outlook calendars.'],
    hi: ['रिमाइंडर कैसे काम करते हैं?', 'हब में आज की स्थिति, आगामी श्रेष्ठ शुभारंभ तिथियाँ, सावधानी दिवस, साप्ताहिक उपाय दिवस और माह परिवर्तन स्वतः दिखते हैं। एक क्लिक में .ics फ़ाइल डाउनलोड कर Google/Apple कैलेंडर में सुबह 8 बजे के रिमाइंडर जोड़ सकते हैं।'],
  },
  {
    en: ['What is the difference between Personal Assistant and Ask Acharya Prashant?', 'The Rules-Based Personal Assistant answers unlimited questions instantaneously 24×7 using your live numerology rules (date checks, work start timing, manifestation, remedies). Ask Acharya Prashant lets you send up to 12 deeper human-reviewed questions per year.'],
    hi: ['पर्सनल असिस्टेंट और आचार्य प्रशांत से पूछने में क्या अंतर है?', 'नियम-आधारित पर्सनल असिस्टेंट 24×7 असीमित प्रश्नों के त्वरित उत्तर देता है (तिथि जाँच, कार्य शुभारंभ, मेनिफेस्टेशन, उपाय)। वहीं आचार्य प्रशांत टैब से आप प्रति वर्ष 12 गहन व्यक्तिगत प्रश्न सीधे विशेषज्ञ को भेज सकते हैं।'],
  },
];

async function loadPricing() {
  let row;
  try {
    row = await getPlan(MEMBER_ANNUAL_CODE);
  } catch { /* fallback */ }
  const plan = row ?? DEFAULT_PLANS.find((p) => p.code === MEMBER_ANNUAL_CODE)!;
  const inr = planPrice(plan, 'INR');
  const usd = planPrice(plan, 'USD');
  return {
    inr: { price: inr.price, real: inr.real, percent: inr.percent },
    usd: usd.currency === 'USD' ? { price: usd.price, real: usd.real, percent: usd.percent } : null,
    questionLimit: memberQuestionLimitFromPlan(plan as { features?: { questionLimit?: number | null } }) || DEFAULT_MEMBER_QUESTION_LIMIT,
  };
}

export default async function AnnualPackageServicePage() {
  const pricing = await loadPricing();
  const ld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: 'Annual Numerology Package (365 Days)',
      description: DESC,
      serviceType: 'Annual Numerology Subscription',
      provider: { '@type': 'Person', name: EXPERT.name, url: abs('/about') },
      offers: {
        '@type': 'Offer',
        price: (pricing.inr.price / 100).toFixed(2),
        priceCurrency: 'INR',
        availability: 'https://schema.org/InStock',
        url: abs(PATH),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map((f) => ({ '@type': 'Question', name: f.en[0], acceptedAnswer: { '@type': 'Answer', text: f.en[1] } })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: abs('/') },
        { '@type': 'ListItem', position: 2, name: 'Services', item: abs('/services') },
        { '@type': 'ListItem', position: 3, name: 'Annual Numerology Package', item: abs(PATH) },
      ],
    },
  ];

  return (
    <div className="container max-w-6xl space-y-14 pb-20 pt-6 sm:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toLd(ld) }} />

      {/* Hero */}
      <header className="mk-rise grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-5 text-center lg:text-left">
          <div className="inline-flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              <Crown className="h-3.5 w-3.5" /> <Bi en="Sankalp 365 · Automated Suite" hi="संकल्प 365 · स्वचालित पैकेज" />
            </span>
            {pricing.inr.percent > 0 && (
              <span className="rounded-full bg-danger/15 px-3 py-1 text-xs font-bold text-danger">
                {pricing.inr.percent}% <Bi en="OFF" hi="छूट" />
              </span>
            )}
          </div>

          <h1 className="font-cinzel text-3xl font-bold leading-tight sm:text-5xl">
            <span className="gold-text"><Bi en="Sankalp 365" hi="संकल्प 365" /></span>{' '}
            <span className="block text-2xl sm:text-3xl font-semibold text-foreground/90 mt-1">
              <Bi en="Personal Annual Numerology Suite" hi="व्यक्तिगत वार्षिक अंकज्योतिष पैकेज" />
            </span>
          </h1>

          <p className="text-base text-muted-foreground sm:text-lg">
            <Bi
              en="Your personal 365-day numerology command centre: Good & Bad Day Calendar, Best Work Start Planner, Rules-Based Personal Numerologist Assistant, Manifestation Guide, Remedies & Phone Calendar Reminders."
              hi="आपका संपूर्ण 365-दिन का व्यक्तिगत अंकज्योतिष मार्गदर्शक: शुभ-अशुभ कैलेंडर, कार्य शुभारंभ मुहूर्त, नियम-आधारित पर्सनल असिस्टेंट, मेनिफेस्टेशन गाइड, सरल उपाय व फोन रिमाइंडर।"
            />
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 lg:justify-start">
            <div className="rounded-xl border border-gold/40 bg-gold/5 px-4 py-2 text-left">
              <span className="mr-2 text-xs text-muted-foreground line-through">{formatMoney(pricing.inr.real, 'INR')}</span>
              <span className="font-serif text-2xl font-bold text-gold">{formatMoney(pricing.inr.price, 'INR')}</span>
              <span className="ml-1 text-xs text-muted-foreground">/ <Bi en="member / yr" hi="सदस्य / वर्ष" /></span>
              {pricing.usd && (
                <span className="ml-2 border-l border-border/60 pl-2 text-xs text-muted-foreground">
                  Intl: <b className="text-foreground">{formatMoney(pricing.usd.price, 'USD')}</b>
                </span>
              )}
            </div>
            <a
              href="#activate-annual"
              className="inline-flex h-12 items-center gap-2 rounded-md bg-gradient-to-r from-gold to-amber-500 px-6 font-semibold text-black shadow-lg hover:brightness-110"
            >
              <Crown className="h-4 w-4" />
              <Bi en="Unlock Sankalp 365" hi="संकल्प 365 अनलॉक करें" />
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#annual-preview-h"
              className="inline-flex h-12 items-center gap-2 rounded-md border border-gold/50 px-5 font-medium hover:bg-gold/10"
            >
              <CalendarDays className="h-4 w-4 text-gold" />
              <Bi en="Try Live Preview" hi="लाइव झलक देखें" />
            </a>
          </div>

          <div className="flex flex-wrap justify-center gap-2 text-xs lg:justify-start">
            {[
              [ShieldCheck, 'Instant Automated Access', 'तुरंत स्वचालित एक्सेस'],
              [Bot, 'Unlimited Rules-Based Q&A', 'असीमित नियम-आधारित उत्तर'],
              [Compass, 'Kua Vastu & Family Sync', 'कुआ वास्तु व परिवार मिलान'],
            ].map(([Icon, en, hi]) => {
              const I = Icon as typeof ShieldCheck;
              return (
                <span key={en as string} className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 px-3 py-1">
                  <I className="h-3.5 w-3.5 text-gold" /> <Bi en={en as string} hi={hi as string} />
                </span>
              );
            })}
          </div>
        </div>

        <HeroArt kind="calendar" />
      </header>

      {/* Interactive 7-day preview + Member activation */}
      <AnnualPackageInteractive pricing={pricing} />

      {/* 8 Included Automated Modules */}
      <section aria-labelledby="inc-h" className="space-y-6">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">
            <Bi en="Rules-Based Automated Suite" hi="नियम-आधारित स्वचालित प्रणाली" />
          </p>
          <h2 id="inc-h" className="font-cinzel text-2xl font-bold sm:text-3xl">
            <Bi en="Everything Included in Your Annual Package" hi="आपके वार्षिक पैकेज में शामिल सभी सुविधाएँ" />
          </h2>
          <p className="mx-auto mt-1 max-w-2xl text-muted-foreground">
            <Bi
              en={`Calculated individually for each subscribed member, plus ${pricing.questionLimit} personal Q&As answered by ${MEMBER_EXPERT_NAME}.`}
              hi={`प्रत्येक सदस्य की जन्म कुंडली के अनुसार स्वचालित गणना, साथ ही ${MEMBER_EXPERT_NAME} द्वारा ${pricing.questionLimit} व्यक्तिगत प्रश्न-उत्तर।`}
            />
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((m) => (
            <div key={m.en[0]} className="glass rounded-xl border border-gold/25 p-4 space-y-2">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-gold/15 text-gold">
                <m.icon className="h-5 w-5" />
              </span>
              <h3 className="font-semibold"><Bi en={m.en[0]} hi={m.hi[0]} /></h3>
              <p className="text-xs leading-relaxed text-muted-foreground"><Bi en={m.en[1]} hi={m.hi[1]} /></p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section aria-labelledby="how-h" className="space-y-5">
        <h2 id="how-h" className="text-center font-cinzel text-2xl font-bold sm:text-3xl">
          <Bi en="How It Works" hi="यह कैसे काम करता है" />
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((st, idx) => (
            <div key={st.en[0]} className="glass rounded-xl border border-border/70 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-cinzel text-xs font-bold text-gold">STEP {idx + 1}</span>
                <st.icon className="h-4 w-4 text-gold" />
              </div>
              <h3 className="font-semibold"><Bi en={st.en[0]} hi={st.hi[0]} /></h3>
              <p className="text-xs text-muted-foreground"><Bi en={st.en[1]} hi={st.hi[1]} /></p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section aria-labelledby="faq-h" className="space-y-4">
        <h2 id="faq-h" className="text-center font-cinzel text-2xl font-bold sm:text-3xl">
          <Bi en="Frequently Asked Questions" hi="अक्सर पूछे जाने वाले प्रश्न" />
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {FAQS.map((f) => (
            <div key={f.en[0]} className="glass rounded-xl border border-gold/25 p-5 space-y-1.5">
              <h3 className="font-semibold text-gold"><Bi en={f.en[0]} hi={f.hi[0]} /></h3>
              <p className="text-sm text-muted-foreground"><Bi en={f.en[1]} hi={f.hi[1]} /></p>
            </div>
          ))}
        </div>
      </section>

      {/* Related Links & Disclaimer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/50 p-4 text-sm">
        <div className="flex flex-wrap gap-3">
          <Link href="/services" className="font-medium text-gold hover:underline"><Bi en="All Numerology Services →" hi="सभी अंकज्योतिष सेवाएँ →" /></Link>
          <Link href="/dashboard" className="text-muted-foreground hover:text-gold"><Bi en="Open My Dashboard →" hi="मेरा डैशबोर्ड खोलें →" /></Link>
        </div>
        <DisclaimerNote />
      </div>
    </div>
  );
}

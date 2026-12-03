'use client';
import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Award, BadgeCheck, Briefcase, Calculator, CalendarDays, CheckCircle, ChevronLeft, ChevronRight, Heart, Orbit, ScrollText, Smartphone, Sparkles, Star, Type } from 'lucide-react';
import { SERVICE_PAGES } from '@/lib/service-pages';
import { api } from '@/lib/client/api';
import { useDisplayCurrency } from '@/lib/client/currency';
import { priceOf } from '@/components/reading/reading-picker';
import type { PublicService } from '@/components/services/book-service';
import { useApp } from '@/components/layout/providers';
import { Reveal } from '@/components/layout/cosmic-bg';
import { YantraWheel } from '@/components/home/yantra-wheel';
import { QuickReading } from '@/components/home/quick-reading';
import { ServiceReportCover } from '@/components/home/service-report-cover';
import { planetOf } from '@/lib/numerology/data/planets';
import { Bi } from '@/components/i18n/bi';
import { tr } from '@/lib/i18n/hi-terms';

const ICONS = [CalendarDays, Type, Smartphone, Briefcase, Heart, ScrollText];
const ORB: Record<number, string> = { 1: '#ffb347', 2: '#dfe7ff', 3: '#f6d365', 4: '#8fa3b8', 5: '#7ed6a5', 6: '#ff9ecb', 7: '#c7a6ff', 8: '#7f8cff', 9: '#ff6b5b' };

const C = {
  en: {
    h1a: 'Online Numerology Reading –', h1b: 'every number carries a divine message',
    sub: 'Discover what your date of birth, name and mobile number reveal about your',
    words: ['career', 'relationships', 'wealth', 'health habits', 'life purpose'],
    cta1: 'Reveal my numbers', cta2: 'See plans & report',
    trust: ['Exact traditional calculations', 'Private & encrypted', 'English · हिंदी · Hinglish'],
    modK: 'Six sacred readings', modH: 'Choose your path of insight', modP: 'Start with a single reading or receive them all in one complete life report.',
    mods: [
      ['Date of Birth', 'Moolank, Bhagyank, Kua number, Lo Shu grid, personal year and the cycles of your life.'],
      ['Name Numerology', 'Chaldean and Pythagorean values, with spelling suggestions that harmonise with your birth numbers.'],
      ['Mobile Number', 'A clear score for your mobile number and whether its vibration supports your goals.'],
      ['Business Compatibility', 'Discover which business sectors suit your Moolank, Bhagyank & Lo Shu grid – with timing, direction and remedies.'],
      ['Couple Compatibility', 'How two people’s numbers, planets and grids blend for marriage and partnership.'],
      ['Complete Life Report', 'Every module in one beautifully designed PDF with personal remedies.'],
    ],
    explore: 'Explore',
    plK: 'Navagraha', plH: 'Nine numbers, nine planets', plP: 'Each number from 1 to 9 is ruled by a planet that colours your nature.',
    calcK: 'Free instant reading', calcH: 'Reveal your numbers', calcP: 'The calculation happens instantly, right on your screen.',
    howK: 'How it works', howH: 'From your birth date to your blueprint',
    steps: [['Share your details', 'Date of birth, name and optional mobile number, with your consent.'], ['Exact calculation', 'Traditional Vedic and Chaldean rules applied precisely, every time.'], ['Your personal report', 'Prepared using Acharya Nandram’s method, built on 15+ years of practice – with remedies, in a beautiful PDF.']],
    repK: 'The life report', repH: 'A keepsake, not just a printout', repP: 'A print-ready A4 report with charts, grids and personal remedies.',
    stats: [['18', 'report sections'], ['6', 'reading modules'], ['3', 'languages'], ['4', 'report themes']],
    faqK: 'Questions', faqH: 'Frequently asked',
    faq: [
      ['What is the difference between Moolank and Bhagyank?', 'Moolank (driver number) comes from your day of birth and describes your inner nature and strengths. Bhagyank (conductor or destiny number) comes from your full date of birth and reveals the overall direction, opportunities and purpose of your life.'],
      ['What is included in a Complete Life Numerology Report?', 'Your PDF report covers Moolank, Bhagyank, Kua number & lucky directions, Lo Shu Grid & Raj Yog analysis, Chaldean & Pythagorean name harmony, mobile number vibration, Destiny Matrix, current Personal Year + next 3-year timing, career/marriage insights, answers to your personal questions, and zero-cost daily remedies.'],
      ['How are Personal Questions Answered prepared?', 'Each question you submit is read directly against your birth chart — checking your Moolank–Bhagyank planetary harmony, missing Lo Shu numbers, Kua directions and upcoming Personal Year & Month windows — to provide realistic timing and practical guidance.'],
      ['What is Sankalp 365 (Annual Numerology Suite)?', 'Sankalp 365 is our member-wise 1-year suite providing a personalised 365-day Good & Caution calendar, Best Work Start Muhurta planner, 24×7 Rules-Based Personal Numerology Assistant, Manifestation Guide, .ics phone calendar alerts, and 12 personal questions answered by Acharya Nandram.'],
      ['How long does report delivery take?', 'Automated reports are generated quickly, and Acharya Nandram’s personally reviewed service reports are delivered to your email and Telegram within 3 hours (and also saved in your My Reports dashboard).'],
      ['Can I get my report in Hindi or Hinglish?', 'Yes. Every report can be generated in English, Hindi (Devanagari), or Hinglish — you can select your preferred language before checkout or while ordering.'],
      ['Should I change my legal name or just my everyday spelling?', 'In most cases you do not need a legal gazette name change. Using the harmonised spelling consistently on signatures, visiting cards, social profiles, email and business branding brings alignment cleanly.'],
      ['Is my date of birth, mobile or Aadhaar data safe?', 'Yes. All personal details are stored encrypted and never shared or sold. The Aadhaar check is completely optional with your explicit consent — processed in memory and only the last four digits (XXXX-XXXX-1234) are shown.'],
      ['Can clients outside India pay and order reports?', 'Yes. Clients outside India see pricing in US Dollars ($ USD) and can pay via international cards, receiving full digital reports and Sankalp 365 access anywhere in the world.'],
    ],
    bandH: 'Your numbers are waiting', bandP: 'It takes less than a minute to begin.', bandC: 'Begin my free reading',
  },
  hi: {
    h1a: 'ऑनलाइन अंक ज्योतिष – हर अंक में छिपा है', h1b: 'आपका भाग्य',
    sub: 'जानिए आपकी जन्म तिथि, नाम और मोबाइल नंबर क्या बताते हैं आपके',
    words: ['करियर', 'रिश्तों', 'धन', 'स्वास्थ्य', 'जीवन उद्देश्य'],
    cta1: 'मेरे अंक जानें', cta2: 'प्लान और रिपोर्ट',
    trust: ['सटीक पारंपरिक गणना', 'निजी और एन्क्रिप्टेड', 'अंग्रेज़ी · हिंदी · हिंग्लिश'],
    modK: 'छह पवित्र रीडिंग', modH: 'अपना मार्ग चुनें', modP: 'एक रीडिंग से शुरू करें या सभी को एक संपूर्ण जीवन रिपोर्ट में पाएँ।',
    mods: [
      ['जन्म तिथि', 'मूलांक, भाग्यांक, कुआ अंक, लो शू ग्रिड, व्यक्तिगत वर्ष और जीवन चक्र।'],
      ['नाम अंक ज्योतिष', 'कैल्डियन और पाइथागोरियन मान, और आपके अंकों के अनुरूप वर्तनी सुझाव।'],
      ['मोबाइल नंबर', 'आपके मोबाइल नंबर का स्कोर और यह आपके लक्ष्यों का साथ देता है या नहीं।'],
      ['व्यवसाय अनुकूलता', 'जानें कौन-सा व्यवसाय आपके मूलांक, भाग्यांक और लो शू ग्रिड के अनुकूल है – शुभ समय, दिशा और उपायों सहित।'],
      ['जोड़ी मिलान', 'विवाह और साझेदारी के लिए दो लोगों के अंकों, ग्रहों और ग्रिड का मेल।'],
      ['संपूर्ण जीवन रिपोर्ट', 'सभी मॉड्यूल और व्यक्तिगत उपाय एक सुंदर PDF में।'],
    ],
    explore: 'देखें',
    plK: 'नवग्रह', plH: 'नौ अंक, नौ ग्रह', plP: '1 से 9 तक हर अंक का एक स्वामी ग्रह है जो आपके स्वभाव को रंग देता है।',
    calcK: 'मुफ़्त तुरंत रीडिंग', calcH: 'अपने अंक जानें', calcP: 'गणना तुरंत आपकी स्क्रीन पर होती है।',
    howK: 'प्रक्रिया', howH: 'जन्म तिथि से जीवन के नक्शे तक',
    steps: [['विवरण दें', 'जन्म तिथि, नाम और वैकल्पिक मोबाइल नंबर, आपकी सहमति से।'], ['सटीक गणना', 'पारंपरिक वैदिक और कैल्डियन नियम, हर बार सटीक।'], ['आपकी रिपोर्ट', 'आचार्य नंदराम की 15+ वर्षों के अनुभव पर आधारित पद्धति से तैयार – उपायों सहित, सुंदर PDF में।']],
    repK: 'जीवन रिपोर्ट', repH: 'सिर्फ़ प्रिंटआउट नहीं, एक यादगार', repP: 'चार्ट, ग्रिड और व्यक्तिगत उपायों के साथ प्रिंट-योग्य A4 रिपोर्ट।',
    stats: [['18', 'रिपोर्ट खंड'], ['6', 'रीडिंग मॉड्यूल'], ['3', 'भाषाएँ'], ['4', 'रिपोर्ट थीम']],
    faqK: 'प्रश्न', faqH: 'अक्सर पूछे जाने वाले प्रश्न',
    faq: [
      ['मूलांक और भाग्यांक में क्या अंतर है?', 'मूलांक आपके जन्म के दिन से निकलता है और आपके स्वभाव व मूल ऊर्जा को दर्शाता है। भाग्यांक पूरी जन्म तिथि के योग से बनता है और जीवन की समग्र दिशा, करियर और भाग्य मार्ग बताता है।'],
      ['संपूर्ण जीवन अंक ज्योतिष रिपोर्ट में क्या-क्या मिलता है?', 'रिपोर्ट PDF में मूलांक, भाग्यांक, कुआ अंक व शुभ दिशाएँ, लो शू ग्रिड व राज योग, कैल्डियन व पाइथागोरस नाम विश्लेषण, मोबाइल नंबर जांच, डेस्टिनी मैट्रिक्स, वर्तमान व्यक्तिगत वर्ष + 3 वर्षों का पूर्वानुमान, करियर-विवाह मार्गदर्शन, आपके व्यक्तिगत प्रश्नों के उत्तर और बिना महँगे रत्नों वाले सरल उपाय शामिल होते हैं।'],
      ['रिपोर्ट में व्यक्तिगत प्रश्नों के उत्तर कैसे तैयार होते हैं?', 'आपका हर प्रश्न आपके मूलांक-भाग्यांक ग्रह तालमेल, लो शू ग्रिड के अनुपस्थित अंक, कुआ दिशा और आने वाले व्यक्तिगत वर्ष व माह चक्र के आधार पर जाँचकर व्यावहारिक और यथार्थवादी सुझावों के साथ उत्तरित किया जाता है।'],
      ['संकल्प 365 (वार्षिक अंकज्योतिष पैकेज) क्या है?', 'संकल्प 365 प्रति सदस्य 1 वर्ष का पूर्ण पैकेज है जिसमें व्यक्तिगत 365-दिन शुभ व सावधानी कैलेंडर, कार्य शुभारंभ मुहूर्त प्लानर, 24×7 नियम-आधारित पर्सनल असिस्टेंट, मेनिफेस्टेशन गाइड, .ics फोन रिमाइंडर और आचार्य नंदराम से 12 व्यक्तिगत प्रश्न-उत्तर मिलते हैं।'],
      ['रिपोर्ट कितने समय में मिल जाती है?', 'आचार्य नंदराम की सेवा रिपोर्ट्स 3 घंटे के भीतर आपके ईमेल और Telegram पर भेज दी जाती हैं और आपके My Reports डैशबोर्ड में भी उपलब्ध रहती हैं।'],
      ['क्या रिपोर्ट हिंदी या हिंग्लिश में मिल सकती है?', 'हाँ। रिपोर्ट अंग्रेज़ी, शुद्ध हिंदी (देवनागरी) और हिंग्लिश – तीनों भाषाओं में उपलब्ध है।'],
      ['क्या नाम सुधार के लिए क़ानूनी रूप से नाम बदलना ज़रूरी है?', 'अधिकतर मामलों में क़ानूनी बदलाव ज़रूरी नहीं होता। हस्ताक्षर, विज़िटिंग कार्ड, ईमेल, व्यवसाय और सोशल मीडिया पर सुधारी हुई वर्तनी का नियमित उपयोग ही पर्याप्त रहता है।'],
      ['क्या मेरी जन्म तिथि, मोबाइल और आधार जानकारी सुरक्षित है?', 'हाँ। आपका पूरा डेटा एन्क्रिप्टेड रहता है और कभी साझा नहीं किया जाता। आधार जाँच पूरी तरह वैकल्पिक और आपकी सहमति से होती है – पूरा नंबर कभी सेव नहीं होता, केवल अंतिम 4 अंक (XXXX-XXXX-1234) दिखते हैं।'],
      ['क्या भारत के बाहर रहने वाले ग्राहक भी सेवा ले सकते हैं?', 'हाँ। विदेश में रहने वाले क्लाइंट्स $ USD में भुगतान कर सकते हैं और अपनी सभी रिपोर्ट व संकल्प 365 पैकेज ऑनलाइन प्राप्त कर सकते हैं।'],
    ],
    bandH: 'आपके अंक आपका इंतज़ार कर रहे हैं', bandP: 'शुरू करने में एक मिनट से भी कम लगता है।', bandC: 'मुफ़्त रीडिंग शुरू करें',
  },
};

function Head({ k, h, p }: { k: string; h: string; p?: string }) {
  return (
    <Reveal className="mx-auto mb-12 max-w-2xl text-center">
      <span className="cz-kicker">{k}</span>
      <h2 className="font-cinzel mt-2 text-3xl font-bold sm:text-[42px] sm:leading-tight">{h}</h2>
      <div className="cz-divider my-3">✦</div>
      {p && <p className="font-cormorant text-xl text-muted-foreground">{p}</p>}
    </Reveal>
  );
}

function Typer({ words }: { words: string[] }) {
  const [txt, setTxt] = React.useState(words[0]);
  React.useEffect(() => {
    // Split into grapheme clusters so Devanagari letters + matras are typed together.
    const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter() : null;
    const parts = words.map((w) => (seg ? Array.from(seg.segment(w), (x) => x.segment) : Array.from(w)));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let wi = 0, c = parts[0].length, del = true, wait = 18;
    const id = setInterval(() => {
      if (wait > 0) { wait--; return; }
      const w = parts[wi];
      if (del) { c--; setTxt(w.slice(0, c).join('')); if (c === 0) { del = false; wi = (wi + 1) % parts.length; } }
      else { const nw = parts[wi]; c++; setTxt(nw.slice(0, c).join('')); if (c === nw.length) { del = true; wait = 22; } }
    }, 75);
    return () => clearInterval(id);
  }, [words]);
  return <span className="cz-caret font-cinzel text-gold">{txt}</span>;
}

const EXPLORE_ICONS = [Sparkles, Orbit, Award, Calculator];
const EXPLORE_MARKS = ['111', 'M 1–9', 'B 1–9', '∑'];

function Counter({ to }: { to: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [v, setV] = React.useState(to);
  React.useEffect(() => {
    const el = ref.current; if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setV(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      let c = 0; const id = setInterval(() => { c++; setV(c); if (c >= to) clearInterval(id); }, Math.max(30, 900 / to));
    }, { threshold: 0.5 });
    io.observe(el); return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{v}</span>;
}

/** 3D tilt on pointer move. */
function useTilt() {
  return {
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'mouse') return;
      const c = e.currentTarget, r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-6px)`;
    },
    onPointerLeave: (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.transform = ''; },
  };
}

function ServicesSlider({ lang }: { lang: 'en' | 'hi' }) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const [paused, setPaused] = React.useState(false);
  const [svcMap, setSvcMap] = React.useState<Record<string, PublicService>>({});
  const usd = useDisplayCurrency() === 'USD';
  const hi = lang === 'hi';

  React.useEffect(() => {
    api<{ services: PublicService[] }>('/api/services')
      .then((r) => {
        const m: Record<string, PublicService> = {};
        for (const s of r.services) m[s.code] = s;
        setSvcMap(m);
      })
      .catch(() => {});
  }, []);

  const scrollBy = React.useCallback((dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    if (dir === 1 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 16) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }
    el.scrollBy({ left: dir * Math.max(310, Math.round(el.clientWidth * 0.72)), behavior: 'smooth' });
  }, []);

  React.useEffect(() => {
    if (paused) return;
    const id = setInterval(() => scrollBy(1), 4000);
    return () => clearInterval(id);
  }, [paused, scrollBy]);

  return (
    <section
      className="container pb-10 pt-14"
      aria-labelledby="svc-slider-h"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="cz-kicker">{hi ? 'व्यक्तिगत परामर्श' : 'Expert Consultations'}</span>
          <h2 id="svc-slider-h" className="font-cinzel mt-1 text-2xl font-bold sm:text-4xl">
            {hi ? 'हमारी विशेषज्ञ सेवाएँ' : 'Explore Our Numerology Services'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            aria-label={hi ? 'पिछली सेवाएँ' : 'Previous services'}
            className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 bg-background/60 text-gold transition hover:bg-gold/15"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollBy(1)}
            aria-label={hi ? 'अगली सेवाएँ' : 'Next services'}
            className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 bg-background/60 text-gold transition hover:bg-gold/15"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <Link href="/services" className="ml-2 text-sm font-medium text-gold hover:underline">
            {hi ? 'सभी देखें →' : 'View all →'}
          </Link>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 scrollbar-none"
        style={{ scrollbarWidth: 'none' }}
      >
        {SERVICE_PAGES.map((sp) => {
          const live = svcMap[sp.serviceCode];
          const p = live ? priceOf(live, usd) : null;
          const title = live ? live[lang].name : sp.menu[lang];
          const desc = live ? live[lang].short : sp.menuSub[lang];
          return (
            <Link
              key={sp.slug}
              href={`/${sp.slug}`}
              className="cz-card cz-mod group relative flex w-[285px] shrink-0 snap-start flex-col justify-between sm:w-[315px]"
            >
              {p?.off ? (
                <span className="absolute right-6 top-6 z-10 rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-bold text-black shadow">
                  {p.off}% {hi ? 'छूट' : 'OFF'}
                </span>
              ) : null}
              <div>
                <ServiceReportCover code={sp.serviceCode} lang={lang} title={title} />
                <h3 className="font-cinzel text-lg font-bold leading-snug group-hover:text-gold">{title}</h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{desc}</p>
              </div>
              <div className="mt-4 space-y-2 border-t border-gold/15 pt-3">
                {p && (
                  <div className="flex items-baseline gap-2">
                    <span className="font-serif text-xl font-bold text-gold">{p.fee}</span>
                    {p.mrp && <s className="text-xs text-muted-foreground">{p.mrp}</s>}
                  </div>
                )}
                <span className="cz-go inline-block text-[13px] font-medium tracking-wide text-gold">
                  {hi ? 'सेवा पेज देखें' : 'View Service Page'}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function HomeClient() {
  const { lang } = useApp();
  const c = C[lang];
  const tilt = useTilt();

  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="container grid min-h-[calc(100vh-4rem)] items-center gap-8 py-10 lg:grid-cols-[1.08fr_.92fr] lg:py-12">
          <div className="text-center lg:text-left">
            <Reveal>
              <Link
                href="/about"
                className="group relative mb-5 flex flex-col items-center gap-4 overflow-hidden rounded-2xl border border-gold/45 bg-gradient-to-br from-[#2a0f1c]/90 via-card/85 to-[#221509]/90 p-3.5 text-center shadow-[0_12px_36px_rgba(245,158,11,0.16)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/80 hover:shadow-[0_16px_42px_rgba(245,158,11,0.24)] sm:flex-row sm:p-4 sm:text-left"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold/15 blur-2xl transition-opacity group-hover:opacity-100" />
                <div className="relative h-20 w-20 shrink-0 sm:h-24 sm:w-24">
                  <span className="mk-spin absolute inset-0 rounded-full border border-dashed border-gold/70" />
                  <span className="mk-spin-rev absolute inset-1.5 rounded-full border border-gold/30" />
                  <div className="absolute inset-2.5 overflow-hidden rounded-full border-2 border-gold/75 bg-gradient-to-b from-[#4a1828] via-[#2b0f1b] to-[#170910] shadow-[0_0_18px_rgba(245,158,11,0.3)]">
                    <Image
                      src="/images/acharya-nandram.png"
                      alt={lang === 'hi' ? 'आचार्य नंदराम – प्रमुख अंक ज्योतिषी' : 'Acharya Nandram – Lead Numerologist'}
                      width={120}
                      height={120}
                      priority
                      className="h-full w-full scale-105 object-cover object-top transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                  <span
                    className="absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-full border border-background bg-gradient-to-br from-amber-400 to-gold text-black shadow"
                    title={lang === 'hi' ? 'सत्यापित विशेषज्ञ' : 'Verified Numerologist'}
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className="relative min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <span className="font-cinzel text-lg font-bold tracking-wide text-foreground sm:text-xl">
                      {lang === 'hi' ? 'आचार्य नंदराम' : 'Acharya Nandram'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/15 px-2.5 py-0.5 text-[11px] font-semibold text-gold">
                      <Award className="h-3 w-3" />
                      {lang === 'hi' ? 'अनुभव: 15+ वर्ष' : 'Experience: 15+ Years'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                      <Star className="h-3 w-3 fill-emerald-300 text-emerald-300" />
                      4.9/5 · 25,000+ {lang === 'hi' ? 'चार्ट्स' : 'Charts'}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-gold/95 sm:text-sm">
                    {lang === 'hi'
                      ? 'प्रमुख वैदिक, कैल्डियन व लो शू अंक ज्योतिषी · संस्थापक, myNumerologist.com'
                      : 'Lead Vedic, Chaldean & Lo Shu Numerologist · Founder, myNumerologist.com'}
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground sm:justify-start">
                    <span className="inline-flex items-center gap-1"><CheckCircle className="h-3 w-3 text-gold" /> {lang === 'hi' ? 'करियर व व्यापार' : 'Career & Business'}</span>
                    <span className="inline-flex items-center gap-1"><CheckCircle className="h-3 w-3 text-gold" /> {lang === 'hi' ? 'नाम व हस्ताक्षर' : 'Name & Signature'}</span>
                    <span className="inline-flex items-center gap-1"><CheckCircle className="h-3 w-3 text-gold" /> {lang === 'hi' ? 'विवाह व लो शू' : 'Marriage & Lo Shu'}</span>
                    <span className="font-semibold text-gold underline-offset-2 group-hover:underline">
                      {lang === 'hi' ? 'प्रोफ़ाइल देखें →' : 'View Profile →'}
                    </span>
                  </div>
                </div>
              </Link>
            </Reveal>
            <Reveal delay={0.1}>
              <h1 className="font-cinzel text-[34px] font-bold leading-[1.15] sm:text-5xl xl:text-[56px]">{c.h1a}<br className="hidden sm:block" /> <span className="cz-shine">{c.h1b}</span></h1>
            </Reveal>
            <Reveal delay={0.2}><p className="font-cormorant mx-auto mt-5 max-w-xl text-xl text-muted-foreground sm:text-2xl lg:mx-0">{c.sub} <Typer key={lang} words={c.words} /></p></Reveal>
            <Reveal delay={0.3} className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
              <Link href="#quick" className="cz-btn cz-btn-primary"><Sparkles className="h-4 w-4" />{c.cta1}</Link>
              <Link href="/services" className="cz-btn cz-btn-ghost">{c.cta2}</Link>
            </Reveal>
            <Reveal delay={0.4} className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] text-muted-foreground lg:justify-start">
              {c.trust.map((x) => <span key={x}><span className="text-gold">✦</span> {x}</span>)}
            </Reveal>
          </div>
          <Reveal delay={0.2}><YantraWheel lang={lang} /></Reveal>
        </div>
      </section>

      {/* SERVICES SLIDER */}
      <ServicesSlider lang={lang} />

      {/* MODULES */}
      <section className="container py-20">
        <Head k={c.modK} h={c.modH} p={c.modP} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {c.mods.map(([title, desc], i) => {
            const Icon = ICONS[i];
            return (
              <Reveal key={title} delay={0.08 * (i % 3)}>
                <Link href={i === 3 ? '/business-compatibility-numerology' : i === 5 ? '/pricing' : '/reading'} className="cz-card cz-mod h-full" {...tilt}>
                  <span className="cz-num">{i + 1}</span>
                  <span className="cz-ic"><Icon className="h-6 w-6" /></span>
                  <h3 className="font-cinzel text-xl font-bold">{title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
                  <span className="cz-go mt-4 inline-block text-[13px] tracking-wide text-gold">{c.explore}</span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* EXPLORE – internal links to the free guides */}
      <section className="container pb-8">
        <Head k={lang === 'hi' ? 'मुफ़्त गाइड' : 'Free numerology guides'} h={lang === 'hi' ? 'अंक ज्योतिष सीखें और जानें' : 'Explore numerology'} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(lang === 'hi' ? [
            ['/angel-numbers', 'एंजेल नंबर का अर्थ', '222, 777, 444, 1111 और 1,400+ नंबरों का अर्थ – प्रेम, करियर और ट्विन फ्लेम।'],
            ['/mulank', 'मूलांक 1 से 9', 'जन्म तिथि के दिन से मूलांक, स्वभाव, ग्रह, शुभ दिन, रंग और उपाय।'],
            ['/bhagyank', 'भाग्यांक 1 से 9', 'पूरी जन्म तिथि से भाग्यांक, जीवन पथ, करियर, विवाह सामंजस्य और शुभ अंक।'],
            ['/calculators', 'मुफ़्त कैलकुलेटर', 'मूलांक, भाग्यांक, लो शू ग्रिड, नाम और मोबाइल नंबर कैलकुलेटर।'],
          ] : [
            ['/angel-numbers', 'Angel number meanings', 'Meanings of 222, 777, 444, 1111 and 1,400+ numbers for love, career and twin flames.'],
            ['/mulank', 'Mulank 1 to 9', 'Your root number from your day of birth: nature, planet, lucky days, colours and remedies.'],
            ['/bhagyank', 'Bhagyank 1 to 9', 'Your destiny number from full birth date: life direction, career suitability, love harmony and lucky dates.'],
            ['/calculators', 'Free numerology calculators', 'Moolank, Bhagyank, Lo Shu grid, name, mobile number and Kua calculators.'],
          ]).map(([href, t, d], i) => {
            const Icon = EXPLORE_ICONS[i];
            return (
              <Reveal key={href} delay={0.12 * i} className="h-full">
                <Link href={href} className="cz-card cz-mod cz-ex h-full" style={{ '--d': `${i * 0.8}s` } as React.CSSProperties} {...tilt}>
                  <span className="cz-num cz-ex-num">{EXPLORE_MARKS[i]}</span>
                  <span className="cz-ic cz-ex-ic"><Icon className="h-6 w-6" /></span>
                  <h3 className="font-cinzel text-lg font-bold">{t}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{d}</p>
                  <span className="cz-go mt-3 inline-block text-[13px] text-gold">{c.explore}</span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* NAVAGRAHA */}
      <section className="container py-12">
        <Head k={c.plK} h={c.plH} p={c.plP} />
        <div className="grid grid-cols-3 gap-3 lg:grid-cols-9">
          {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => {
            const p = planetOf(n);
            return (
              <Reveal key={n} delay={n * 0.05} className="cz-pl">
                <div className="cz-orb" style={{ background: `radial-gradient(circle at 30% 30%, #fff, ${ORB[n]})`, boxShadow: `0 0 22px ${ORB[n]}` }}>{n}</div>
                <b className="font-cinzel block text-sm">{lang === 'hi' ? p.devanagari : p.name}</b>
                <small className="text-[11px] text-muted-foreground">{tr(lang, p.weekday)}</small>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* QUICK READING */}
      <section id="quick" className="container scroll-mt-20 py-20">
        <Head k={c.calcK} h={c.calcH} p={c.calcP} />
        <Reveal><QuickReading lang={lang} /></Reveal>
      </section>

      {/* HOW */}
      <section className="container py-16">
        <Head k={c.howK} h={c.howH} />
        <div className="cz-steps grid gap-8 md:grid-cols-3">
          {c.steps.map(([h, p], i) => (
            <Reveal key={h} delay={0.1 * i} className="px-4 text-center">
              <div className="cz-circ">{i + 1}</div>
              <h3 className="font-cinzel text-lg font-bold">{h}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{p}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* REPORT */}
      <section className="container py-20">
        <Head k={c.repK} h={c.repH} p={c.repP} />
        <Reveal className="cz-pdfs" >
          <div className="cz-page"><div className="s"><Bi en="Section 02" hi="खंड 02" /></div><div className="t"><Bi en="Lo Shu Grid" hi="लो शू ग्रिड" /></div><div className="ln" /><div className="ln sh" />
            <div className="mini">{[4, 9, 2, 3, 5, 7, 8, 1, 6].map((n) => <i key={n} className={[9, 2, 8, 1].includes(n) ? 'on' : ''}>{n}</i>)}</div>
            <div className="ln" /><div className="ln" /><div className="ln sh" /><div className="ft"><Bi en="Numerology offers guidance based on traditional methods." hi="अंक ज्योतिष पारंपरिक विधियों पर आधारित मार्गदर्शन देता है।" /></div></div>
          <div className="cz-page cover"><div className="s"><Bi en="Complete Life Report" hi="संपूर्ण जीवन रिपोर्ट" /></div><div className="big">1</div><div className="t"><Bi en="Rahul Sharma" hi="राहुल शर्मा" /></div><div className="s mt-1.5">28 · 08 · 1990</div></div>
          <div className="cz-page"><div className="s"><Bi en="Section 14" hi="खंड 14" /></div><div className="t"><Bi en="Remedies" hi="उपाय" /></div><div className="ln" /><div className="ln sh" />
            <div className="my-2 flex gap-1.5">{['#e9a23b', '#c33c54', '#f2d16b'].map((x) => <span key={x} className="h-6 flex-1 rounded" style={{ background: x }} />)}</div>
            <div className="ln" /><div className="ln" /><div className="ln sh" /><div className="ln" /><div className="ft"><Bi en="Numerology offers guidance based on traditional methods." hi="अंक ज्योतिष पारंपरिक विधियों पर आधारित मार्गदर्शन देता है।" /></div></div>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {c.stats.map(([n, l], i) => (
            <Reveal key={l} delay={0.1 * i} className="cz-card py-6 text-center">
              <b className="font-cinzel cz-shine block text-4xl font-black"><Counter to={+n} /></b>
              <span className="text-[13px] text-muted-foreground">{l}</span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ABOUT EXPERT: ACHARYA NANDRAM */}
      <section className="container py-16">
        <Reveal>
          <div className="cz-card relative overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-br from-card/90 via-card/75 to-card/90 p-8 sm:p-12 shadow-[0_0_40px_rgba(245,158,11,0.14)]">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold/10 blur-3xl pointer-events-none" />
            <div className="grid items-center gap-8 md:grid-cols-[auto_1fr_auto]">
              <div className="relative mx-auto h-40 w-40 shrink-0">
                <span className="mk-spin absolute inset-0 rounded-full border border-dashed border-gold/60" />
                <span className="mk-spin-rev absolute inset-3 rounded-full border border-gold/30" />
                <div className="absolute inset-5 overflow-hidden rounded-full border border-gold/40 bg-gradient-to-br from-[#2a0e1b] via-[#1a0b12] to-[#24130a] shadow-[0_0_20px_rgba(245,158,11,0.25)]">
                  <Image
                    src="/images/acharya-nandram.png"
                    alt="Acharya Nandram – Lead Numerologist"
                    width={160}
                    height={160}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
              <div>
                <span className="cz-kicker text-gold">
                  {lang === 'hi' ? 'अंक ज्योतिष विशेषज्ञ' : 'Lead Numerologist & Guide'}
                </span>
                <h2 className="font-cinzel mt-2 text-3xl font-bold sm:text-4xl text-foreground">
                  {lang === 'hi' ? 'आचार्य नंदराम' : 'Acharya Nandram'}
                </h2>
                <div className="mt-3 inline-flex items-center gap-2 rounded-md bg-gold/15 px-3 py-1 text-sm font-semibold text-gold">
                  <Award className="h-4 w-4" />
                  <span>{lang === 'hi' ? 'अनुभव: 15+ वर्ष' : 'Experience: 15+ Years'}</span>
                </div>
                <p className="font-cormorant mt-4 max-w-2xl text-lg text-muted-foreground sm:text-xl leading-relaxed">
                  {lang === 'hi' 
                    ? 'वैदिक अंक ज्योतिष, कैल्डियन पद्धति और लो शू ग्रिड के गहन अध्ययन के साथ, आचार्य नंदराम ने पिछले 15+ वर्षों में हज़ारों जातकों को उनके करियर, व्यवसाय, विवाह, स्वास्थ्य और नाम सुधार में सटीक और व्यावहारिक मार्गदर्शन प्रदान किया है।' 
                    : 'With more than 15 years of dedicated mastery in Vedic, Chaldean, and Lo Shu grid systems, Acharya Nandram has guided thousands of individuals and families toward clarity, success, and prosperity through precise number vibrations and personalized remedies.'}
                </p>
                <div className="mt-6 flex flex-wrap gap-3 text-xs sm:text-sm text-foreground/85">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-3 py-1 border border-border">
                    <CheckCircle className="h-3.5 w-3.5 text-gold" /> {lang === 'hi' ? 'जन्म तिथि व मूलांक-भाग्यांक' : 'Date of Birth & Moolank Analysis'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-3 py-1 border border-border">
                    <CheckCircle className="h-3.5 w-3.5 text-gold" /> {lang === 'hi' ? 'नाम व हस्ताक्षर सुधार' : 'Name & Signature Harmony'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-3 py-1 border border-border">
                    <CheckCircle className="h-3.5 w-3.5 text-gold" /> {lang === 'hi' ? 'मोबाइल व आधार वाइब्रेशन' : 'Mobile & Aadhaar Vibration'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-3 py-1 border border-border">
                    <CheckCircle className="h-3.5 w-3.5 text-gold" /> {lang === 'hi' ? 'विवाह व जोड़ी अनुकूलता' : 'Couple Compatibility'}
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col shrink-0">
                <Link href="#quick" className="cz-btn cz-btn-primary whitespace-nowrap text-center">
                  <Sparkles className="h-4 w-4" />
                  {lang === 'hi' ? 'मुफ़्त अंक विश्लेषण करें' : 'Start Free Reading'}
                </Link>
                <Link href="/pricing" className="cz-btn cz-btn-ghost whitespace-nowrap text-center">
                  {lang === 'hi' ? 'संपूर्ण जीवन रिपोर्ट' : 'Complete Life Report'}
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* FAQ */}
      <section className="container py-16">
        <Head k={c.faqK} h={c.faqH} />
        <Reveal className="cz-faq mx-auto max-w-3xl">
          {c.faq.map(([q, a], i) => <details key={q} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}
        </Reveal>
      </section>

      {/* CTA BAND */}
      <section className="container pb-6 pt-8">
        <Reveal className="cz-band">
          <h2 className="font-cinzel relative text-3xl font-bold sm:text-4xl">{c.bandH}</h2>
          <p className="font-cormorant relative mb-6 mt-2 text-xl opacity-90">{c.bandP}</p>
          <Link href="/reading" className="cz-btn cz-btn-primary relative"><Sparkles className="h-4 w-4" />{c.bandC}</Link>
        </Reveal>
      </section>
    </div>
  );
}

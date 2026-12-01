'use client';

import * as React from 'react';

interface CoverSpec {
  bg: string;
  accent: string;
  kicker: { en: string; hi: string };
  line1: { en: string; hi: string };
  line2: { en: string; hi: string };
  motif: 'life' | 'name' | 'loshu' | 'mobile' | 'baby' | 'couple' | 'biz' | 'bizfull' | 'compat' | 'year' | 'sig' | 'matrix' | 'pyth';
}

const COVERS: Record<string, CoverSpec> = {
  SVC_PERSONAL_REPORT: {
    bg: 'linear-gradient(155deg,#5a1020 0%,#2b0811 58%,#160409 100%)',
    accent: '#e5be67',
    kicker: { en: 'COMPLETE EDITION', hi: 'संपूर्ण संस्करण' },
    line1: { en: 'Complete', hi: 'संपूर्ण' },
    line2: { en: 'Life Report', hi: 'जीवन रिपोर्ट' },
    motif: 'life',
  },
  SVC_NAME_CORRECTION: {
    bg: 'linear-gradient(155deg,#182447 0%,#0c1328 60%,#070b18 100%)',
    accent: '#f0cb75',
    kicker: { en: 'CHALDEAN SPELLING', hi: 'कैल्डियन वर्तनी' },
    line1: { en: 'Lucky Name', hi: 'शुभ नाम' },
    line2: { en: 'Correction', hi: 'सुधार रिपोर्ट' },
    motif: 'name',
  },
  SVC_LOSHU: {
    bg: 'linear-gradient(155deg,#2a1647 0%,#150a28 60%,#0b0516 100%)',
    accent: '#f2c96d',
    kicker: { en: 'VEDIC LO SHU', hi: 'लो शू ग्रिड' },
    line1: { en: 'Lo Shu Grid', hi: 'लो शू ग्रिड' },
    line2: { en: 'Analysis', hi: 'विश्लेषण' },
    motif: 'loshu',
  },
  SVC_MOBILE_NUMBER: {
    bg: 'linear-gradient(155deg,#0f2b3a 0%,#081924 60%,#040e15 100%)',
    accent: '#e8c468',
    kicker: { en: 'MOBILE VIBRATION', hi: 'मोबाइल ऊर्जा' },
    line1: { en: 'Mobile Number', hi: 'मोबाइल नंबर' },
    line2: { en: 'Numerology', hi: 'अंक ज्योतिष' },
    motif: 'mobile',
  },
  SVC_BABY_NAME: {
    bg: 'linear-gradient(155deg,#5b1b2c 0%,#300c17 60%,#1a060d 100%)',
    accent: '#f4d384',
    kicker: { en: 'BLESSED NAMING', hi: 'शुभ नामकरण' },
    line1: { en: 'Baby Name', hi: 'शिशु नाम' },
    line2: { en: 'Selection', hi: 'चयन रिपोर्ट' },
    motif: 'baby',
  },
  SVC_COUPLE: {
    bg: 'linear-gradient(155deg,#591327 0%,#2d0814 60%,#18040a 100%)',
    accent: '#f1c777',
    kicker: { en: 'RELATIONSHIP', hi: 'दांपत्य मिलान' },
    line1: { en: 'Couple', hi: 'जोड़ी' },
    line2: { en: 'Compatibility', hi: 'अनुकूलता' },
    motif: 'couple',
  },
  SVC_BUSINESS_NAME: {
    bg: 'linear-gradient(155deg,#103329 0%,#081d17 60%,#04110d 100%)',
    accent: '#e6c56f',
    kicker: { en: 'BRAND DESTINY', hi: 'ब्रांड नाम' },
    line1: { en: 'Business Name', hi: 'व्यवसाय नाम' },
    line2: { en: 'Numerology', hi: 'अंक ज्योतिष' },
    motif: 'biz',
  },
  SVC_BUSINESS_COMPLETE: {
    bg: 'linear-gradient(155deg,#3d2608 0%,#211404 60%,#120a02 100%)',
    accent: '#f6d27a',
    kicker: { en: 'EXECUTIVE BLUEPRINT', hi: 'व्यापार ब्लूप्रिंट' },
    line1: { en: 'Complete', hi: 'संपूर्ण' },
    line2: { en: 'Business Report', hi: 'व्यवसाय रिपोर्ट' },
    motif: 'bizfull',
  },
  SVC_BUSINESS_COMPAT: {
    bg: 'linear-gradient(155deg,#0f302c 0%,#081c1a 60%,#04100f 100%)',
    accent: '#e8c468',
    kicker: { en: '1000+ SECTORS', hi: '1000+ क्षेत्र' },
    line1: { en: 'Business', hi: 'व्यवसाय' },
    line2: { en: 'Compatibility', hi: 'अनुकूलता' },
    motif: 'compat',
  },
  SVC_PERSONAL_YEAR: {
    bg: 'linear-gradient(155deg,#1f234d 0%,#10132b 60%,#080917 100%)',
    accent: '#f0c86d',
    kicker: { en: '12-MONTH TIMING', hi: '12 माह समय' },
    line1: { en: 'Personal Year', hi: 'व्यक्तिगत वर्ष' },
    line2: { en: 'Consultancy', hi: 'परामर्श' },
    motif: 'year',
  },
  SVC_SIGNATURE: {
    bg: 'linear-gradient(155deg,#431120 0%,#220810 60%,#120408 100%)',
    accent: '#ecc56e',
    kicker: { en: 'GRAPHOLOGY', hi: 'हस्तलेख विज्ञान' },
    line1: { en: 'Signature', hi: 'हस्ताक्षर' },
    line2: { en: 'Analysis', hi: 'विश्लेषण' },
    motif: 'sig',
  },
  SVC_DESTINY_MATRIX: {
    bg: 'linear-gradient(155deg,#25164a 0%,#130b29 60%,#090516 100%)',
    accent: '#f2ca70',
    kicker: { en: '22 ARCANA STAR', hi: '22 आर्काना' },
    line1: { en: 'Destiny', hi: 'डेस्टिनी' },
    line2: { en: 'Matrix', hi: 'मैट्रिक्स' },
    motif: 'matrix',
  },
  SVC_BIRTH_CHART: {
    bg: 'linear-gradient(155deg,#132743 0%,#0a1526 60%,#050b14 100%)',
    accent: '#e7c169',
    kicker: { en: 'PSYCHOMATRIX', hi: 'पाइथागोरस वर्ग' },
    line1: { en: 'Pythagorean', hi: 'पाइथागोरस' },
    line2: { en: 'Birth Chart', hi: 'जन्म चार्ट' },
    motif: 'pyth',
  },
};

function CoverMotif({ motif, accent }: { motif: CoverSpec['motif']; accent: string }) {
  switch (motif) {
    case 'loshu':
    case 'pyth': {
      const nums = motif === 'loshu' ? ['4', '9', '2', '3', '5', '7', '8', '1', '6'] : ['1', '4', '7', '2', '5', '8', '3', '6', '9'];
      return (
        <div className="mx-auto grid w-[44px] grid-cols-3 gap-[1.5px] rounded border p-[2px]" style={{ borderColor: `${accent}88` }}>
          {nums.map((n) => (
            <span key={n} className="grid h-[11px] place-items-center bg-black/25 font-serif text-[7px] font-bold" style={{ color: accent }}>
              {n}
            </span>
          ))}
        </div>
      );
    }
    case 'sig':
      return (
        <svg viewBox="0 0 80 28" className="mx-auto h-6 w-16" fill="none" aria-hidden>
          <path d="M8 22 C14 6, 22 6, 20 20 C25 14, 30 14, 34 19 C40 12, 46 18, 54 14 C60 11, 66 9, 72 6" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M10 25 L70 21" stroke={accent} strokeWidth="1.2" strokeOpacity="0.8" strokeLinecap="round" />
        </svg>
      );
    case 'matrix':
      return (
        <svg viewBox="0 0 40 40" className="mx-auto h-8 w-8" fill="none" aria-hidden>
          <rect x="8" y="8" width="24" height="24" stroke={accent} strokeWidth="1.2" strokeOpacity="0.85" />
          <rect x="8" y="8" width="24" height="24" transform="rotate(45 20 20)" stroke={accent} strokeWidth="1.2" strokeOpacity="0.85" />
          <circle cx="20" cy="20" r="3" fill={accent} />
        </svg>
      );
    case 'couple':
      return (
        <svg viewBox="0 0 60 32" className="mx-auto h-6 w-12" fill="none" aria-hidden>
          <circle cx="23" cy="16" r="10" stroke={accent} strokeWidth="1.5" />
          <circle cx="37" cy="16" r="10" stroke={accent} strokeWidth="1.5" />
        </svg>
      );
    case 'name':
    case 'baby': {
      const letters = motif === 'baby' ? ['A', 'R', 'Y'] : ['N', 'A', 'M'];
      return (
        <div className="flex justify-center gap-1">
          {letters.map((ch) => (
            <span key={ch} className="grid h-5 w-4 place-items-center rounded-[2px] border bg-white/95 font-serif text-[9px] font-bold text-[#4a0e1a]" style={{ borderColor: accent }}>
              {ch}
            </span>
          ))}
        </div>
      );
    }
    case 'mobile':
      return (
        <div className="mx-auto inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[8px] font-bold tracking-wider" style={{ borderColor: `${accent}88`, color: accent }}>
          <span>9</span><span>8</span><span>7</span><span>•</span><span>1</span><span>5</span><span>9</span>
        </div>
      );
    case 'compat':
    case 'biz':
    case 'bizfull':
      return (
        <div className="mx-auto flex h-6 w-12 items-end justify-center gap-1">
          <span className="w-1.5 rounded-t bg-white/40" style={{ height: '40%' }} />
          <span className="w-1.5 rounded-t bg-white/60" style={{ height: '65%' }} />
          <span className="w-1.5 rounded-t" style={{ height: '95%', background: accent }} />
        </div>
      );
    case 'year':
      return (
        <div className="mx-auto grid h-7 w-7 place-items-center rounded-full border font-cinzel text-[10px] font-bold" style={{ borderColor: accent, color: accent }}>
          1–9
        </div>
      );
    default:
      return (
        <div className="flex justify-center gap-1">
          {['1', '5', '9'].map((n) => (
            <span key={n} className="grid h-5 w-4 place-items-center rounded-[2px] border bg-white/95 font-serif text-[9px] font-bold text-[#4a0e1a]" style={{ borderColor: accent }}>
              {n}
            </span>
          ))}
        </div>
      );
  }
}

/** Miniature A4 PDF report cover shown inside the Home Page Services Slider. */
export function ServiceReportCover({ code, lang, title }: { code: string; lang: 'en' | 'hi'; title: string }) {
  const spec = COVERS[code] ?? {
    bg: 'linear-gradient(155deg,#5a1020 0%,#2b0811 60%,#160409 100%)',
    accent: '#e5be67',
    kicker: { en: 'PERSONAL REPORT', hi: 'व्यक्तिगत रिपोर्ट' },
    line1: { en: title.split(' ')[0] || 'Numerology', hi: title.split(' ')[0] || 'अंक ज्योतिष' },
    line2: { en: title.split(' ').slice(1, 3).join(' ') || 'Report', hi: 'रिपोर्ट' },
    motif: 'life' as const,
  };

  return (
    <div className="relative mb-3 flex w-full items-center justify-center overflow-hidden rounded-xl border border-gold/20 bg-gradient-to-b from-gold/[0.08] via-background/40 to-transparent px-4 py-4">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{ background: `radial-gradient(circle at 50% 45%, ${spec.accent}30 0%, transparent 65%)` }}
      />
      {/* 3D Mini A4 Booklet */}
      <div
        className="relative flex h-[154px] w-[116px] flex-col justify-between overflow-hidden rounded-[4px] p-2.5 text-center transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-1deg]"
        style={{
          background: spec.bg,
          boxShadow: '3px 3px 0 0 rgba(246, 236, 212, 0.88), 5px 5px 0 0 rgba(212, 175, 55, 0.35), 0 12px 24px -6px rgba(0, 0, 0, 0.72)',
        }}
      >
        {/* Outer & inner gold border */}
        <div className="pointer-events-none absolute inset-[4px] rounded-[2px] border" style={{ borderColor: `${spec.accent}99` }} />
        <div className="pointer-events-none absolute inset-[6.5px] rounded-[1px] border" style={{ borderColor: `${spec.accent}44` }} />

        {/* Subtle mandala watermark */}
        <svg viewBox="0 0 100 100" className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 opacity-15" fill="none" aria-hidden>
          <circle cx="50" cy="50" r="42" stroke={spec.accent} strokeWidth="0.8" strokeDasharray="3 2" />
          <circle cx="50" cy="50" r="30" stroke={spec.accent} strokeWidth="0.7" />
          <circle cx="50" cy="50" r="16" stroke={spec.accent} strokeWidth="0.7" />
        </svg>

        {/* Wordmark */}
        <div className="relative pt-0.5">
          <p className="font-serif text-[7px] tracking-wide text-white/90">
            <span className="italic" style={{ color: spec.accent }}>my</span>Numerologist
          </p>
          <p className="mt-0.5 text-[5.2px] font-semibold uppercase tracking-[0.16em]" style={{ color: spec.accent }}>
            {spec.kicker[lang]}
          </p>
        </div>

        {/* Cover Title */}
        <div className="relative my-auto space-y-1.5">
          <div>
            <p className="font-cinzel text-[11px] font-bold leading-none text-white">{spec.line1[lang]}</p>
            <p className="mt-0.5 font-cinzel text-[8.5px] font-semibold leading-tight" style={{ color: spec.accent }}>
              {spec.line2[lang]}
            </p>
          </div>
          <CoverMotif motif={spec.motif} accent={spec.accent} />
        </div>

        {/* Footer seal */}
        <div className="relative pb-0.5">
          <span
            className="inline-block rounded-sm px-1.5 py-[1px] text-[5.2px] font-bold uppercase tracking-[0.12em] text-[#1a0b05]"
            style={{ background: spec.accent }}
          >
            Acharya Nandram · PDF
          </span>
        </div>
      </div>
    </div>
  );
}

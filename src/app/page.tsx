import type { Metadata } from 'next';
import { HomeClient } from '@/components/home/home-client';
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, EXPERT, SITE_NAME, SITE_URL, jsonLd } from '@/lib/seo/site';

export const metadata: Metadata = {
  title: { absolute: DEFAULT_TITLE },
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_IN', url: SITE_URL, title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
};

const FAQ = [
  ['What is the difference between Moolank and Bhagyank?', 'Moolank (driver number) comes from your day of birth and describes your inner nature and strengths. Bhagyank (conductor or destiny number) comes from your full date of birth and reveals the overall direction, opportunities and purpose of your life.'],
  ['What is included in a Complete Life Numerology Report?', 'Your PDF report covers Moolank, Bhagyank, Kua number & lucky directions, Lo Shu Grid & Raj Yog analysis, Chaldean & Pythagorean name harmony, mobile number vibration, Destiny Matrix, current Personal Year + next 3-year timing, career/marriage insights, answers to your personal questions, and zero-cost daily remedies.'],
  ['How are Personal Questions Answered prepared?', 'Each question you submit is read directly against your birth chart — checking your Moolank–Bhagyank planetary harmony, missing Lo Shu numbers, Kua directions and upcoming Personal Year & Month windows — to provide realistic timing and practical guidance.'],
  ['What is Sankalp 365 (Annual Numerology Suite)?', 'Sankalp 365 is our member-wise 1-year suite providing a personalised 365-day Good & Caution calendar, Best Work Start Muhurta planner, 24×7 Rules-Based Personal Numerology Assistant, Manifestation Guide, .ics phone calendar alerts, and 12 personal questions answered by Acharya Nandram.'],
  ['How long does report delivery take?', 'Automated reports are generated quickly, and Acharya Nandram’s personally reviewed service reports are delivered to your email and Telegram within 3 hours (and also saved in your My Reports dashboard).'],
  ['Can I get my report in Hindi or Hinglish?', 'Yes. Every report can be generated in English, Hindi (Devanagari), or Hinglish — you can select your preferred language before checkout or while ordering.'],
  ['Should I change my legal name or just my everyday spelling?', 'In most cases you do not need a legal gazette name change. Using the harmonised spelling consistently on signatures, visiting cards, social profiles, email and business branding brings alignment cleanly.'],
  ['Is my date of birth, mobile or Aadhaar data safe?', 'Yes. All personal details are stored encrypted and never shared or sold. The Aadhaar check is completely optional with your explicit consent — processed in memory and only the last four digits (XXXX-XXXX-1234) are shown.'],
  ['Can clients outside India pay and order reports?', 'Yes. Clients outside India see pricing in US Dollars ($ USD) and can pay via international cards, receiving full digital reports and Sankalp 365 access anywhere in the world.'],
];

export default function Home() {
  const ld = [
    { '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': `${SITE_URL}/#service`, name: `${SITE_NAME} – Numerology by ${EXPERT.name}`, url: SITE_URL, description: DEFAULT_DESCRIPTION,
      areaServed: { '@type': 'Country', name: 'India' }, availableLanguage: ['English', 'Hindi'], founder: { '@id': `${SITE_URL}/#expert` }, priceRange: '₹₹',
      serviceType: ['Numerology reading', 'Name numerology', 'Mobile number numerology', 'Marriage compatibility', 'Signature analysis'] },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <HomeClient />
    </>
  );
}

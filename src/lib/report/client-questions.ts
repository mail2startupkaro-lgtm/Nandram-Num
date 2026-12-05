/**
 * "Your Questions Answered" – answers the client's personal questions and challenges in a realistic,
 * human numerology-consultant voice grounded in their actual engine calculations:
 *   • Moolank & Bhagyank planets and their internal harmony (friend / neutral / enemy)
 *   • Birthday-to-birthday Personal Year & Personal Months + planetary friendship with the chart
 *   • Relevant Lo Shu missing-number habits, Kua directions, Name/Mobile/Couple context (when present)
 *   • Practical real-world guidance + tailored numerological timing and remedies (never false promises)
 */
import { generateNumerology, type DateParts } from '@/lib/numerology';
import { LOSHU_NUMBER_INFO } from '@/lib/numerology/data/grids';
import { planetOf } from '@/lib/numerology/data/planets';
import { relationOf, type Relation } from '@/lib/numerology/data/relations';
import { tr } from '@/lib/i18n/hi-terms';
import { configFromEnv, providerFromConfig } from '@/lib/narrative/providers/llm';
import { checkNumbers, collectNumbers } from '@/lib/narrative/validate';

export type QaLang = 'en' | 'hi';
export interface QA { q: string; a: string }
export interface BusinessQaContext {
  businessName?: string | null;
  topMatches?: { label: string; score: number }[];
  bestSectors?: string[];
  shortlisted?: { label: string; score: number; verdict: string }[];
}
export interface QuestionInput {
  questions?: string | null;
  challenges?: string | null;
  name?: string | null;
  dob: string;
  gender?: string | null;
  serviceCode?: string;
  lang: QaLang;
  asOf?: DateParts;
  mobile?: string | null;
  partnerName?: string | null;
  partnerDob?: string | null;
  businessContext?: BusinessQaContext;
}

export const MAX_QUESTIONS = 6;

/** Splits the client's text into separate questions (numbered lists, lines, question marks). */
export function parseQuestions(questions?: string | null, challenges?: string | null): string[] {
  const split = (s: string) => s
    .replace(/\r/g, '')
    .split(/\n+|(?<=[?।])\s+|(?:^|\s)(?:q?\d{1,2}|[a-z])[.):]\s+/i)
    .map((x) => x.replace(/^[\s\-•*–]+/, '').replace(/^(?:q?\d{1,2}|[a-z])[.):]\s+/i, '').trim())
    .filter((x) => x.replace(/[^\p{L}\p{N}]/gu, '').length >= 6);
  const qs = split(questions ?? '');
  const ch = split(challenges ?? '');
  const seen = new Set<string>();
  return [...qs, ...ch]
    .filter((x) => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, MAX_QUESTIONS)
    .map((x) => x.slice(0, 400));
}

/* ---------- topics & intent signals ---------- */
export type Topic =
  | 'marriage' | 'love' | 'children' | 'business' | 'career' | 'money'
  | 'property' | 'health' | 'education' | 'travel' | 'legal' | 'name'
  | 'mobile' | 'family' | 'remedies' | 'general';

const TOPIC_WORDS: [Topic, RegExp][] = [
  ['marriage', /marri|wedding|shaadi|shadi|vivah|विवाह|शादी|rishta|रिश्ता|spouse|husband|wife|pati|patni|पति|पत्नी|divorce|talaq|तलाक/i],
  ['business', /business|vyapar|vyavsay|व्यापार|व्यवसाय|dukan|दुकान|shop|startup|company|firm|partnership|co-?founder|sajhedar|साझेदार|brand|client|customer|dhandha|धंधा/i],
  ['love', /love|relationship|partner|boyfriend|girlfriend|breakup|pyar|प्यार|प्रेम|prem/i],
  ['children', /child|baby|pregnan|conceiv|santan|संतान|bachch|बच्च|beta|beti|बेटा|बेटी|son\b|daughter/i],
  ['career', /job|career|naukri|नौकरी|promotion|transfer|interview|office|boss|salary|government job|sarkari|सरकारी|profession|work|काम|kaam/i],
  ['money', /money|paisa|पैसा|dhan|धन|loan|debt|karz|कर्ज़|कर्ज|finance|invest|saving|income|loss|nuksan|नुकसान|stock|share market|wealth/i],
  ['health', /health|sehat|सेहत|स्वास्थ्य|disease|illness|bimari|बीमारी|stress|anxiety|depress|sleep|neend|नींद|weight|pain|surgery|operation|doctor|mental peace|overthink/i],
  ['education', /study|studies|exam|education|padhai|पढ़ाई|college|school|degree|admission|competitive|upsc|neet|jee|result|marks|course/i],
  ['travel', /abroad|foreign|videsh|विदेश|visa|travel|settle|immigrat|canada|usa|america|uk\b|australia|dubai|relocat|shift/i],
  ['legal', /court|case|legal|kanoon|कानून|मुकदमा|mukadma|police|dispute|vivad|विवाद|litigation|lawyer/i],
  ['family', /family|parivar|परिवार|parents|mother|father|\bmaa\b|papa|saas|सास|in-?law|brother|sister|bhai|behen|argument|quarrel|fight|jhagd|झगड़|kalah|कलह|at home|ghar me|घर में|peace/i],
  ['name', /name|naam|नाम|spelling|signature|hastakshar|हस्ताक्षर/i],
  ['mobile', /mobile|phone|sim\b|मोबाइल/i],
  ['property', /property|house|flat\b|plot|land\b|zameen|ज़मीन|जमीन|makaan|मकान|vehicle|\bcar\b|gaadi|गाड़ी|buy (?:a |my )?home|new home|ghar (?:lena|kharid)|घर (?:लेना|खरीद)/i],
  ['remedies', /gemstone|stone|ratna|रत्न|panna|neelam|pukhraj|moti|gomed|moonga|rudraksha|रुद्राक्ष|remedy|remedies|upay|उपाय|lucky colou?r|lucky number|lucky day/i],
];

export function topicOf(q: string, serviceCode?: string): Topic {
  for (const [t, re] of TOPIC_WORDS) if (re.test(q)) {
    if (t === 'career' && serviceCode?.startsWith('SVC_BUSINESS') && /(?:leave|quit|chhod|start|open|शुरू|खोल)/i.test(q)) return 'business';
    return t;
  }
  return serviceCode?.startsWith('SVC_BUSINESS') ? 'business' : 'general';
}

interface QuestionSignals {
  jobToBusiness: boolean;
  delay: boolean;
  debtOrLoss: boolean;
  partnership: boolean;
  expansion: boolean;
  lossOrSlowdown: boolean;
  fundingOrLoan: boolean;
  nameOrBrand: boolean;
  whichBusiness: boolean;
}

function detectSignals(q: string): QuestionSignals {
  return {
    jobToBusiness: /(?:job|naukri|नौकरी).*(?:business|startup|vyapar|व्यापार|own|start|open|शुरू|खोल)|(?:leave|quit|switch|chhod).*(?:business|startup|vyapar|व्यापार|own|start|open|शुरू|खोल)/i.test(q),
    delay: /delay|late|deri|देरी|kab|when|stuck|ruka|रुका|blocked/i.test(q),
    debtOrLoss: /loan|debt|karz|कर्ज़|कर्ज|loss|nuksan|नुकसान|emi|udhar|उधार/i.test(q),
    partnership: /partner|co-?founder|sajhedar|hissedar|साझेदार|हिस्सेदार|पार्टनर/i.test(q),
    expansion: /expand|expansion|scale|branch|franchise|grow|growth|बढ़ा|विस्तार|ब्रांच/i.test(q),
    lossOrSlowdown: /loss|slow|down|stuck|decline|no sale|customer|client|sales|revenue|profit|nuksan|नुकसान|मंदी|ग्राहक|घाटा|बिक्री|मुनाफा/i.test(q),
    fundingOrLoan: /loan|capital|invest|fund|credit|budget|पूँजी|पूंजी|निवेश|लोन|कर्ज़|कर्ज/i.test(q),
    nameOrBrand: /business name|brand|shop name|company name|firm name|दुकान का नाम|कंपनी का नाम|ब्रांड/i.test(q),
    whichBusiness: /which business|what business|suit|start.*business|new business|कौन[- ]सा व्यवसाय|कौन[- ]सा धंधा|क्या शुरू/i.test(q),
  };
}

/** Personal years that support each kind of step (house rules: marriage 2/6, job change 1/5, business 1/3/5, property 4/6/8). */
const TOPIC_YEARS: Record<Topic, number[]> = {
  marriage: [2, 6],
  love: [2, 6, 3],
  children: [2, 6],
  career: [1, 5, 8],
  business: [1, 3, 5, 8],
  money: [8, 4, 1],
  property: [4, 6, 8],
  health: [4, 7, 9],
  education: [3, 7, 1],
  travel: [5, 9],
  legal: [8, 9, 4],
  name: [1, 3],
  mobile: [1, 5],
  family: [6, 2, 4],
  remedies: [1, 3, 5, 6],
  general: [1, 3, 5, 8],
};

/** Most relevant Lo Shu missing digits per topic so the expert references the chart's real gaps. */
const TOPIC_RELEVANT_NUMBERS: Record<Topic, number[]> = {
  marriage: [2, 6, 5],
  love: [2, 6, 3],
  children: [2, 6, 3],
  career: [1, 5, 8, 9],
  business: [5, 1, 6, 3],
  money: [4, 6, 8, 5],
  property: [2, 5, 8, 4],
  health: [1, 5, 9, 2],
  education: [3, 7, 1, 4],
  travel: [5, 9, 4],
  legal: [8, 4, 9],
  name: [1, 5, 3],
  mobile: [1, 5, 6],
  family: [2, 6, 3, 5],
  remedies: [5, 6, 3, 1],
  general: [5, 1, 6],
};

const PY_THEME: Record<number, { en: string; hi: string }> = {
  1: { en: 'fresh starts, self-initiative and taking charge of your own direction', hi: 'नई शुरुआत, पहल करने और अपनी दिशा खुद तय करने का समय' },
  2: { en: 'patience, partnerships and steady relationship-building rather than forcing pace', hi: 'धैर्य, साझेदारी और रिश्तों को शांत ढंग से सँभालने का समय' },
  3: { en: 'expansion through communication, learning, visibility and supportive mentors', hi: 'संवाद, सीखने, पहचान बढ़ाने और सही मार्गदर्शन मिलने का समय' },
  4: { en: 'disciplined groundwork, budgeting and building durable systems step by step', hi: 'अनुशासन, योजना, बचत और पक्की नींव रखने का समय' },
  5: { en: 'movement, change, networking and smart adaptability without impulsive leaps', hi: 'बदलाव, यात्रा, नए अवसर और तेज़ निर्णय लेने का समय (जल्दबाज़ी से बचकर)' },
  6: { en: 'home, marriage, family stability, comfort and loyal commitments', hi: 'परिवार, विवाह, घर-परिवार की सुख-शांति और ज़िम्मेदारी निभाने का समय' },
  7: { en: 'reflection, deeper study, health awareness and quiet preparation over big risks', hi: 'आत्मचिंतन, गहन अध्ययन, स्वास्थ्य के ध्यान और भीतर से मज़बूत होने का समय' },
  8: { en: 'tangible rewards, authority and financial accountability driven by consistent effort', hi: 'मेहनत का ठोस फल, आर्थिक निर्णय और अनुशासित प्रगति का समय' },
  9: { en: 'completion, clearing pending baggage and preparing cleanly for the next nine-year cycle', hi: 'अधूरे काम पूरे करने, पुराने बोझ हल्के करने और अगले चक्र की तैयारी का समय' },
};

const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
};

const HI_MON: Record<string, string> = { Jan: 'जन॰', Feb: 'फ़र॰', Mar: 'मार्च', Apr: 'अप्रैल', May: 'मई', Jun: 'जून', Jul: 'जुलाई', Aug: 'अग॰', Sep: 'सित॰', Oct: 'अक्टू॰', Nov: 'नव॰', Dec: 'दिस॰' };
const hiDates = (s: string) => s.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b/g, (m) => HI_MON[m.slice(0, 3)] ?? m);

export interface QaFacts {
  name: string;
  firstName: string;
  moolank: number;
  bhagyank: number;
  planet: string;
  bhagyankPlanet: string;
  mbRelation: Relation;
  personalYear: number;
  pyPlanet: string;
  pyPeriod: string;
  pyRelationToMoolank: Relation;
  pyRelationToBhagyank: Relation;
  timeline: { year: number; personalYear: number; planet: string; harmony: Relation; label: string }[];
  months: { month: number; year: number; personalMonth: number }[];
  lucky: { numbers: number[]; days: string[]; colours: string[]; dates: number[] };
  directions: { success: string; health: string; relationships: string; personalGrowth: string; avoid: string[] };
  difficult: number[];
  mantra: string;
  daan: string[];
  careers: string[];
  missing: number[];
  loShuMissing: { number: number; planet: string; direction: string; dailyHabit: string }[];
  yogs: string[];
  gemstone: { name: string; alternatives: string[]; metal: string; finger: string; rudraksha: string };
  fastingDay: string;
  deity: string;
  signatureTip: string;
  nameSummary?: { chaldeanSingle: number; chaldeanCompound: number; score: number; needsCorrection: boolean };
  mobileSummary?: { masked: string; single: number; totalCompound: number; score: number; verdict: string };
  coupleSummary?: { partnerName: string; overall: number; partnerMoolank: number; partnerBhagyank: number };
  businessContext?: BusinessQaContext;
  serviceCode?: string;
  asOf?: string;
}

const firstWord = (s?: string | null) => (s ?? '').trim().split(/\s+/).filter(Boolean)[0] ?? '';

/** The client's numbers the answers are built from (engine only). */
export function questionFacts(i: Pick<QuestionInput, 'name' | 'dob' | 'gender' | 'asOf' | 'mobile' | 'partnerName' | 'partnerDob' | 'businessContext' | 'serviceCode'>): QaFacts {
  const g = i.gender === 'female' || i.gender === 'girl' ? 'female' : i.gender === 'other' ? 'other' : 'male';
  const rawName = (i.name ?? '').trim();
  const fullName = /[A-Za-z]{2}/.test(rawName) ? rawName : 'Client';
  const hasRealName = /[A-Za-z]{2}/.test(rawName);
  const mobileDigits = (i.mobile ?? '').replace(/\D/g, '');
  const hasValidMobile = mobileDigits.length >= 10;
  const hasPartner = Boolean(i.partnerDob && /^\d{4}-\d{2}-\d{2}$/.test(i.partnerDob));
  const modules: ('dob' | 'name' | 'mobile' | 'couple')[] = ['dob'];
  if (hasRealName) modules.push('name');
  if (hasValidMobile) modules.push('mobile');
  if (hasPartner) modules.push('couple');

  const r = generateNumerology({
    fullName,
    gender: g,
    dob: i.dob,
    language: 'en',
    concerns: [],
    aadhaarConsent: false,
    ...(hasValidMobile ? { mobile: mobileDigits } : {}),
    ...(hasPartner ? { partner: { name: i.partnerName?.trim() || 'Partner', gender: g === 'female' ? 'male' : 'female', dob: i.partnerDob! } } : {}),
  }, { modules, ...(i.asOf ? { asOf: i.asOf } : {}) });

  const d = r.results.dob, rm = r.results.remedies;
  const cyc = d.personalCycles;
  const m = d.moolank.value, b = d.bhagyank.value, py = cyc.current.personalYear;
  const mp = planetOf(m), bp = planetOf(b), pyp = planetOf(py);

  return {
    name: rawName,
    firstName: firstWord(rawName),
    moolank: m,
    bhagyank: b,
    planet: mp.name,
    bhagyankPlanet: bp.name,
    mbRelation: d.moolankBhagyankRelation,
    personalYear: py,
    pyPlanet: pyp.name,
    pyPeriod: cyc.current.label,
    pyRelationToMoolank: relationOf(m, py),
    pyRelationToBhagyank: relationOf(b, py),
    timeline: cyc.timeline.slice(0, 6).map((t) => ({
      year: t.year,
      personalYear: t.personalYear,
      planet: planetOf(t.personalYear).name,
      harmony: relationOf(b, t.personalYear),
      label: t.label,
    })),
    months: cyc.detailed[0]?.months ?? [],
    lucky: {
      numbers: rm.lucky.numbers,
      days: rm.lucky.days,
      colours: rm.lucky.colours.slice(0, 3),
      dates: rm.lucky.dates.slice(0, 6),
    },
    directions: {
      ...d.kua.favourable,
      avoid: [d.kua.unfavourable.totalLoss, d.kua.unfavourable.fiveGhosts],
    },
    asOf: r.asOf,
    difficult: rm.relationship.challengingPartnerNumbers,
    mantra: rm.mantra.mantra,
    daan: rm.daan.slice(0, 2),
    careers: rm.career.suitableFields.slice(0, 5),
    missing: d.loShu.missing,
    loShuMissing: d.loShu.missing.map((num) => ({
      number: num,
      planet: planetOf(num).name,
      direction: LOSHU_NUMBER_INFO[num].direction,
      dailyHabit: LOSHU_NUMBER_INFO[num].dailyHabit,
    })),
    yogs: d.loShu.yogs.map((y) => y.name),
    gemstone: {
      name: mp.gemstone.name,
      alternatives: mp.gemstone.alternatives,
      metal: mp.gemstone.metal,
      finger: mp.gemstone.finger,
      rudraksha: mp.rudraksha,
    },
    fastingDay: mp.fastingDay,
    deity: mp.deity,
    signatureTip: mp.signatureTip,
    ...(r.results.name ? {
      nameSummary: {
        chaldeanSingle: r.results.name.chaldean.nameNumber.single,
        chaldeanCompound: r.results.name.chaldean.nameNumber.compound,
        score: r.results.name.compatibilityScore,
        needsCorrection: r.results.name.needsCorrection,
      },
    } : {}),
    ...(r.results.mobile ? {
      mobileSummary: {
        masked: r.results.mobile.masked,
        single: r.results.mobile.total.single,
        totalCompound: r.results.mobile.total.compound,
        score: r.results.mobile.score,
        verdict: r.results.mobile.verdict,
      },
    } : {}),
    ...(r.results.couple ? {
      coupleSummary: {
        partnerName: i.partnerName?.trim() || r.results.couple.partnerB.name,
        overall: r.results.couple.overall,
        partnerMoolank: r.results.couple.partnerB.moolank,
        partnerBhagyank: r.results.couple.partnerB.bhagyank,
      },
    } : {}),
    ...(i.businessContext ? { businessContext: i.businessContext } : {}),
    ...(i.serviceCode ? { serviceCode: i.serviceCode } : {}),
  };
}

function mbDynamicText(f: QaFacts, lang: QaLang): string {
  const hi = lang === 'hi';
  if (f.moolank === f.bhagyank) {
    return hi
      ? `दोनों के एक होने से ${tr('hi', f.planet)} की ऊर्जा आपमें दोगुनी स्पष्ट है`
      : `having both ruled by ${f.planet} gives you strong single-minded clarity once you commit`;
  }
  if (f.mbRelation === 'friend') {
    return hi
      ? `${tr('hi', f.planet)} और ${tr('hi', f.bhagyankPlanet)} की मित्रता आपके स्वभाव और भाग्य में सहज तालमेल बनाती है`
      : `${f.planet} and ${f.bhagyankPlanet} are natural friends, so your inner drive and life path reinforce each other well`;
  }
  if (f.mbRelation === 'enemy') {
    return hi
      ? `${tr('hi', f.planet)} और ${tr('hi', f.bhagyankPlanet)} में स्वाभाविक खिंचाव रहता है, इसलिए जल्दबाज़ी के बजाय संतुलन और धैर्य से काम लेने पर ही स्थायी सफलता मिलती है`
      : `${f.planet} and ${f.bhagyankPlanet} pull in different directions, so steady pacing and conscious planning give far better results than rushed decisions`;
  }
  return hi
    ? `${tr('hi', f.planet)} और ${tr('hi', f.bhagyankPlanet)} का संतुलित (सम) योग आपके प्रयासों के अनुरूप परिणाम देता है`
    : `${f.planet} and ${f.bhagyankPlanet} sit in a balanced relationship, meaning your outcomes closely follow disciplined effort`;
}

function relevantMissingHint(topic: Topic, f: QaFacts, lang: QaLang): string {
  const pref = TOPIC_RELEVANT_NUMBERS[topic];
  const hit = pref.map((n) => f.loShuMissing.find((m) => m.number === n)).find(Boolean) ?? f.loShuMissing[0];
  if (!hit) return '';
  if (lang === 'hi') {
    return `लो शू ग्रिड में अंक ${hit.number} (${tr('hi', hit.planet)}) की कमी को संतुलित करने के लिए यह सरल दैनिक अभ्यास अपनाएँ: ${tr('hi', hit.dailyHabit)}`;
  }
  return `Because number ${hit.number} (${hit.planet}) is missing in your Lo Shu grid, strengthening it helps this area noticeably: ${hit.dailyHabit}`;
}

function topicLensText(topic: Topic, sig: QuestionSignals, f: QaFacts, lang: QaLang): string {
  const hi = lang === 'hi';
  const T = (s: string) => tr(lang, s);
  const missSet = new Set(f.missing);

  switch (topic) {
    case 'marriage':
    case 'love': {
      const has6 = !missSet.has(6), has2 = !missSet.has(2);
      const coupleLine = f.coupleSummary
        ? (hi
          ? ` साथी (${f.coupleSummary.partnerName}, मूलांक ${f.coupleSummary.partnerMoolank} / भाग्यांक ${f.coupleSummary.partnerBhagyank}) के साथ कुंडली-अंक मिलान स्कोर ${f.coupleSummary.overall}/100 है।`
          : ` With ${f.coupleSummary.partnerName} (Moolank ${f.coupleSummary.partnerMoolank}, Bhagyank ${f.coupleSummary.partnerBhagyank}), your compatibility score sits at ${f.coupleSummary.overall}/100.`)
        : '';
      if (hi) {
        const venusNote = !has6
          ? 'आपकी जन्म-तिथि के लो शू ग्रिड में अंक 6 (शुक्र – विवाह, स्नेह और पारिवारिक सहयोग) अनुपस्थित है, जिससे रिश्तों की बात तय होने में समय लग सकता है या सही पहल करनी पड़ती है।'
          : !has2
            ? 'ग्रिड में अंक 2 (चंद्र – भावनात्मक जुड़ाव) की कमी के कारण बातचीत में संवेदनशीलता और खुलापन रखना आवश्यक है।'
            : 'आपकी जन्म-कुंडली में संबंधों और पारिवारिक स्थिरता के मूल अंक मौजूद हैं, बस सही समय और आपसी समझ चुनना मुख्य बात है।';
        return venusNote + coupleLine;
      }
      const venusNote = !has6
        ? 'Number 6 (Venus – marriage, warmth and family support) is absent in your Lo Shu grid, which often explains delays or hesitation until intentional effort is made.'
        : !has2
          ? 'Number 2 (Moon – emotional receptivity) is absent in your grid, so calm, patient listening helps proposals move smoothly.'
          : 'Your chart carries supportive relationship numbers, so timing and clear mutual alignment matter more than forcing events.';
      return venusNote + coupleLine;
    }

    case 'career':
    case 'business': {
      const fieldText = f.businessContext?.bestSectors?.length
        ? f.businessContext.bestSectors.slice(0, 3).join(', ')
        : f.careers.slice(0, 4).map(T).join(', ');
      const topBizText = f.businessContext?.topMatches?.length
        ? f.businessContext.topMatches.slice(0, 3).map((x) => `${x.label} (${x.score}/100)`).join(', ')
        : '';
      const shortlistText = f.businessContext?.shortlisted?.length
        ? f.businessContext.shortlisted.slice(0, 2).map((x) => `${x.label} (${x.score}/100 – ${x.verdict})`).join(', ')
        : '';

      if (sig.jobToBusiness) {
        return hi
          ? `नौकरी छोड़कर व्यवसाय शुरू करने का निर्णय भावना के बजाय नकदी प्रवाह (cash flow) पर आधारित होना चाहिए। आपकी प्रकृति (${T(f.planet)} और ${T(f.bhagyankPlanet)}) के लिए ${topBizText || fieldText} जैसे क्षेत्र अधिक व्यावहारिक हैं — पर तुरंत नौकरी छोड़ने के बजाय पहले 6 महीने का घर-खर्च व बिज़नेस बफ़र अलग रखें और साइड में कम लागत के पायलट से नियमित ग्राहक व मुनाफ़ा सिद्ध करें।`
          : `Leaving a steady salary for business should be a cash-flow decision, not just an impulse. Your chart (${f.planet} and ${f.bhagyankPlanet}) aligns best with ${topBizText || fieldText} — before resigning, build a 6-month personal runway and validate paying customers on the side so your business covers basic fixed costs first.`;
      }
      if (topic === 'business') {
        const has5 = !missSet.has(5);
        const gridNote = hi
          ? (has5 ? 'आपके ग्रिड में अंक 5 (बुध) की उपस्थिति ग्राहकों से संवाद और बाज़ार समझने में मदद करती है।' : 'लो शू में अंक 5 (बुध) न होने के कारण उधारी, इन्वेंट्री और हर महीने के खर्च का लिखित हिसाब रखना अनिवार्य है, वरना मुनाफ़ा कागज़ पर रह जाता है।')
          : (has5 ? 'Number 5 (Mercury) in your grid supports client communication and commercial adaptability.' : 'Because number 5 (Mercury) is missing in your grid, strict bookkeeping, written vendor/credit terms, and weekly cash-flow tracking are non-negotiable so profit does not leak into receivables.');

        if (sig.partnership) {
          const friendNums = f.lucky.numbers.filter((n) => n !== f.bhagyank).slice(0, 3).join(', ');
          return hi
            ? `साझेदारी में केवल भरोसे या संख्याओं पर निर्भर न रहें — लिखित पार्टनरशिप डीड, स्पष्ट कार्य-विभाजन (बिक्री बनाम संचालन) और बाहर निकलने की शर्तें पहले तय करें। अंकों की दृष्टि से ${friendNums || f.lucky.numbers.join(', ')} मूलांक/भाग्यांक वाले साझेदार बेहतर तालमेल बनाते हैं। ${gridNote}`
            : `In any business partnership, clear written roles (sales vs operations), transparent accounting, and an exit clause matter as much as personal trust. Numerologically, partners with Moolank or Bhagyank ${friendNums || f.lucky.numbers.join(', ')} complement your rhythm best. ${gridNote}`;
        }
        if (sig.lossOrSlowdown) {
          return hi
            ? `व्यवसाय में मंदी या नुकसान के समय केवल उपाय बदलने से बिक्री नहीं बढ़ती — पहले यह जाँचें कि समस्या ग्राहक आने (marketing), कीमत/मार्जिन (pricing), या बार-बार खरीद न होने (repeat value) में से कहाँ है। ${gridNote}${f.mbRelation === 'enemy' ? ' मूलांक और भाग्यांक के खिंचाव के कारण एक साथ कई प्रयोग करने के बजाय एक मुख्य उत्पाद/सेवा पर ध्यान केंद्रित करना अधिक तेज़ी से स्थिरता लाता है।' : ''}`
            : `When a business slows down or faces losses, numbers only show the pressure phase — real recovery comes from auditing unit economics: whether the bottleneck is lead flow, pricing/margins, credit stuck in the market, or customer retention. ${gridNote}${f.mbRelation === 'enemy' ? ' Because your Moolank and Bhagyank pull in different directions, cutting scattered side-offers and focusing on one core profitable line turns cash flow around faster.' : ''}`;
        }
        if (sig.fundingOrLoan) {
          return hi
            ? `व्यवसाय के लिए कर्ज़ या बड़ी पूँजी लगाने से पहले यह सुनिश्चित करें कि वर्तमान मॉडल बिना उधार के भी इकाई स्तर पर (unit economics) मुनाफ़े में है। ${missSet.has(4) || missSet.has(8) ? 'लो शू में अंक 4/8 की कमी बताती है कि ईएमआई का दबाव बढ़ने पर निर्णय प्रभावित हो सकते हैं — इसलिए पहले छोटी पूँजी से माँग जाँचें और केवल ज़रूरत पड़ने पर चरणबद्ध निवेश करें।' : 'आपके अंक चरणबद्ध और हिसाब-किताब वाले विस्तार का समर्थन करते हैं — एकमुश्त बड़ा लोन लेने के बजाय छोटे पायलट से रिटर्न सिद्ध करें।'}`
            : `Before taking a loan or locking in heavy capital, prove that your business model is profitable at small scale without debt. ${missSet.has(4) || missSet.has(8) ? 'With 4 or 8 missing in your Lo Shu grid, heavy fixed EMIs can strain decisions early — test demand leanly and keep at least 4–6 months of working capital in reserve.' : 'Your numbers favour disciplined, staged capital deployment — scale investment only after repeat demand is proven.'}`;
        }
        if (sig.expansion) {
          return hi
            ? `व्यवसाय विस्तार (नई ब्रांच, उत्पाद या फ़्रैंचाइज़ी) तभी टिकाऊ होता है जब वर्तमान इकाई बिना आपकी रोज़मर्रा की मौजूदगी के भी मुनाफ़े में चल रही हो। ${gridNote} विस्तार के लिए अपनी मज़बूत श्रेणियों (${topBizText || fieldText}) के भीतर ही अगला कदम चुनना जोखिम कम रखता है।`
            : `Expanding a business (new branch, product line, or franchise) only works when your existing unit runs profitably on systems rather than your daily firefighting. ${gridNote} Expanding within your strongest aligned areas (${topBizText || fieldText}) keeps execution risk low.`;
        }
        if (sig.nameOrBrand) {
          return hi
            ? `व्यवसाय या ब्रांड का नाम आपके भाग्यांक (${f.bhagyank}) और मूलांक (${f.moolank}) के मित्र अंक (${f.lucky.numbers.join(', ')}) पर होना शुभ माना जाता है — पर नाम केवल पहचान और आत्मविश्वास को सहारा देता है, असली ग्राहक गुणवत्ता, कीमत और सेवा से ही जुड़ते हैं।${f.businessContext?.businessName ? ` वर्तमान नाम "${f.businessContext.businessName}" के साथ भी उत्पाद-गुणवत्ता और साफ़ ब्रांडिंग मुख्य आधार रहेगी।` : ''}`
            : `Aligning a business or brand name with numbers friendly to your Bhagyank (${f.bhagyank}) and Moolank (${f.moolank}) — such as ${f.lucky.numbers.join(', ')} — supports brand recall, though customers ultimately stay for product quality, pricing, and reliability.${f.businessContext?.businessName ? ` Alongside refining "${f.businessContext.businessName}" if needed, keep your market positioning clear and memorable.` : ''}`;
        }
        return hi
          ? `${shortlistText ? `आपके विचाराधीन व्यवसाय (${shortlistText}) के साथ-साथ ` : ''}आपके अंकों के लिए सबसे मज़बूत क्षेत्र ${fieldText} हैं${topBizText ? ` (शीर्ष 80+ मेल: ${topBizText})` : ''}। ${gridNote} वास्तविक सफलता के लिए वही क्षेत्र चुनें जहाँ आपकी पूँजी, स्थानीय बाज़ार की माँग और व्यावहारिक अनुभव तीनों मेल खाते हों।`
          : `${shortlistText ? `Looking at your shortlist (${shortlistText}), ` : ''}your strongest numerological alignment lies in ${fieldText}${topBizText ? ` (top 80+ matches: ${topBizText})` : ''}. ${gridNote} In practice, the best choice is where this alignment overlaps with real local demand, your available capital, and domain experience you already understand.`;
      }
      return hi
        ? `करियर के संदर्भ में आपका मूलांक ${f.moolank} (${T(f.planet)}) और भाग्यांक ${f.bhagyank} (${T(f.bhagyankPlanet)}) आपको ${fieldText} जैसे क्षेत्रों में आगे बढ़ने की क्षमता देते हैं${missSet.has(1) ? ', बस अपनी उपलब्धियों को खुलकर सामने रखने और समय पर आवेदन करने की आदत बढ़ाएँ' : ''}।`
        : `Career-wise, Moolank ${f.moolank} (${f.planet}) paired with Bhagyank ${f.bhagyank} (${f.bhagyankPlanet}) fits ${fieldText}${missSet.has(1) ? '; since 1 is missing in your grid, self-advocacy and visible initiative make a real difference' : ''}.`;
    }

    case 'money':
      return hi
        ? `आर्थिक स्थिति और ${sig.debtOrLoss ? 'कर्ज़/नुकसान' : 'बचत व निवेश'} के संदर्भ में ${f.yogs.includes('Golden Yog') ? 'आपके चार्ट में स्वर्ण योग (4-5-6) धन निर्माण की अच्छी क्षमता दिखाता है' : missSet.has(4) || missSet.has(8) ? 'लो शू ग्रिड में अंक 4/8 की कमी बताती है कि बिना लिखित बजट और चरणबद्ध बचत के पैसा हाथ से फिसल सकता है' : 'आपका भाग्यांक धीरे-धीरे पर ठोस आर्थिक स्थिरता बनाने के पक्ष में है'}।`
        : `On finances${sig.debtOrLoss ? ' and clearing debt' : ''}, ${f.yogs.includes('Golden Yog') ? 'your Golden Yog (4-5-6) supports wealth creation over time' : missSet.has(4) || missSet.has(8) ? 'missing 4 or 8 in your Lo Shu grid means money slips quickly unless you use a strict written budget and automated savings' : 'your numbers favour steady accumulation over speculative windfalls'}.`;

    case 'property':
      return hi
        ? `संपत्ति या वाहन के विषय में ${f.yogs.includes('Silver Yog') ? 'आपकी जन्म-कुंडली में रजत योग (2-5-8) भूमि और घर के सुख का अच्छा संकेत देता है' : 'अंकों के अनुसार संपत्ति का निर्णय धैर्य, कागज़ात की पूरी जाँच और सही दिशा के चुनाव से मजबूत होता है'}। आपके कुआ नंबर के अनुसार सफलता की दिशा ${T(f.directions.success)} और विकास की दिशा ${T(f.directions.personalGrowth)} शुभ है।`
        : `For property or vehicle purchases, ${f.yogs.includes('Silver Yog') ? 'your Silver Yog (2-5-8) is a classic indicator for real-estate stability' : 'patient financial preparation and clean documentation protect you best'}. By your Kua chart, ${f.directions.success} (success) and ${f.directions.personalGrowth} (stability) are supportive facing/entrance directions.`;

    case 'name':
      return f.nameSummary
        ? (hi
          ? `वर्तमान नाम का कैल्डियन योग ${f.nameSummary.chaldeanCompound}/${f.nameSummary.chaldeanSingle} और संगति स्कोर ${f.nameSummary.score}/100 है — ${f.nameSummary.needsCorrection ? 'इसे भाग्यांक के मित्र अंक पर लाना सहायक हो सकता है, पर केवल एकरूप वर्तनी व लगातार अभ्यास से ही असर दिखता है' : 'वर्तमान नाम की ऊर्जा पहले से संतुलित है, केवल हस्ताक्षर साफ़ और ऊपर उठता रखें'}।`
          : `Your current name adds up to Chaldean ${f.nameSummary.chaldeanCompound}/${f.nameSummary.chaldeanSingle} with a compatibility score of ${f.nameSummary.score}/100 — ${f.nameSummary.needsCorrection ? 'tuning the spelling toward a friendly total can align it better, provided you adopt it consistently everywhere' : 'it is already harmonious, so focus on keeping your signature clear and consistent'}.`)
        : (hi
          ? `नाम या हस्ताक्षर में किसी भी बदलाव का असली लाभ तभी मिलता है जब नई वर्तनी आपके भाग्यांक (${f.bhagyank}) और मूलांक (${f.moolank}) की मित्र संख्या (${f.lucky.numbers.join(', ')}) पर आए और आप कम से कम 40 दिन नियमित अभ्यास करें।`
          : `A spelling or signature adjustment only works when it harmonises with your Moolank (${f.moolank}) and Bhagyank (${f.bhagyank}) — aiming for friendly numbers (${f.lucky.numbers.join(', ')}) and practising daily for at least 40 days.`);

    case 'mobile':
      return f.mobileSummary
        ? (hi
          ? `आपका वर्तमान नंबर (${f.mobileSummary.masked}) कुल ${f.mobileSummary.totalCompound}/${f.mobileSummary.single} पर है और स्कोर ${f.mobileSummary.score}/100 (${T(f.mobileSummary.verdict)}) मिला है — ${f.mobileSummary.score < 65 ? `बदलाव करने पर कुल योग ${f.lucky.numbers.join(', ')} में से चुनें और ${f.difficult.join(', ')} से बचें` : 'यह नंबर आपके अंकों के अनुकूल है'}।`
          : `Your current number (${f.mobileSummary.masked}) totals ${f.mobileSummary.totalCompound}/${f.mobileSummary.single}, scoring ${f.mobileSummary.score}/100 (${f.mobileSummary.verdict}) — ${f.mobileSummary.score < 65 ? `if switching, aim for a total matching ${f.lucky.numbers.join(', ')} and avoid challenging totals ${f.difficult.join(', ')}` : 'your existing vibration already supports your core numbers well'}.`)
        : (hi
          ? `मोबाइल नंबर का कुल योग आपके मूलांक (${f.moolank}) और भाग्यांक (${f.bhagyank}) के मित्र अंक (${f.lucky.numbers.join(', ')}) पर होना और बार-बार दोहराए गए कठिन अंकों से बचना संवाद और अवसरों को सहज बनाता है।`
          : `A mobile number works best when its total harmonises with your Moolank (${f.moolank}) and Bhagyank (${f.bhagyank}) through friendly digits (${f.lucky.numbers.join(', ')}), without heavy repeated difficult numbers.`);

    case 'health':
      return hi
        ? `स्वास्थ्य और मानसिक शांति के लिए आपका मूलांक ${f.moolank} (${T(f.planet)}) ${missSet.has(2) || missSet.has(4) || missSet.has(7) ? 'बताता है कि अधिक सोचने, अनियमित दिनचर्या या नींद की कमी से ऊर्जा जल्दी प्रभावित होती है' : 'नियमित दिनचर्या से बहुत अच्छी रिकवरी और संतुलन दिखाता है'}। ध्यान रहे कि अंक ज्योतिष केवल संवेदनशील समय दिखा सकता है — किसी भी शारीरिक समस्या में डॉक्टर की सलाह और नियमित जाँच सर्वोपरि है।`
        : `On health and mental ease, your Moolank ${f.moolank} (${f.planet}) ${missSet.has(2) || missSet.has(4) || missSet.has(7) ? 'points to stress building up silently when sleep or routine slips' : 'responds very well to steady daily discipline'}. Numerology only flags periods needing extra care; always rely on your doctor for medical guidance and check-ups.`;

    case 'education':
      return hi
        ? `पढ़ाई और परीक्षा में एकाग्रता के लिए ${missSet.has(3) || missSet.has(7) ? 'लो शू में अंक 3/7 की अनुपस्थिति के कारण समय-सारिणी लिखित में रखना और विषय को लिखकर दोहराना विशेष लाभ देता है' : 'आपकी मानसिक व विश्लेषण क्षमता अच्छी है, बस नियमित पुनरावृत्ति बनाए रखें'}। अपने कुआ विकास दिशा ${T(f.directions.personalGrowth)} की ओर मुख करके पढ़ना सहायक रहता है।`
        : `For studies and competitive exams, ${missSet.has(3) || missSet.has(7) ? 'having 3 or 7 missing in your grid means structured notes and daily written revision keep focus sharp' : 'your numbers naturally support analytical study once distractions are trimmed'}. Facing ${f.directions.personalGrowth} (your Kua personal-growth direction) while studying is supportive.`;

    case 'travel':
      return hi
        ? `विदेश यात्रा, वीज़ा या स्थान परिवर्तन के लिए ${f.lucky.numbers.includes(5) || f.moolank === 4 || f.bhagyank === 4 || f.moolank === 5 || f.bhagyank === 5 ? 'आपके अंक गति, यात्रा और दूर के अवसरों का अच्छा समर्थन करते हैं' : 'अंकों के अनुसार अवसर सही दस्तावेज़, स्पष्ट उद्देश्य और अनुकूल वर्ष में प्रयास करने से खुलते हैं'}।`
        : `For travel, visa or relocation, ${f.lucky.numbers.includes(5) || [4, 5].includes(f.moolank) || [4, 5].includes(f.bhagyank) ? 'your chart naturally responds well to movement and opportunities away from your birthplace' : 'progress depends closely on thorough paperwork and applying in an active travel cycle'}.`;

    case 'legal':
      return hi
        ? `कानूनी या विवाद के मामलों में अंक ज्योतिष केवल सही समय और धैर्य की ओर संकेत कर सकता है — हमेशा अपने वकील की सलाह और लिखित प्रमाणों को प्राथमिकता दें। व्यक्तिगत वर्ष ${f.personalYear} (${T(f.pyPlanet)}) में बिना सोचे-समझे बहस या आवेश में निर्णय टालना हितकर है।`
        : `In legal or formal disputes, numerology only illuminates timing and patience — always follow your lawyer's advice and keep every communication documented rather than reacting emotionally.`;

    case 'children':
      return hi
        ? `संतान और पारिवारिक विस्तार के विषय में ${missSet.has(2) || missSet.has(6) ? 'लो शू में चंद्र (2) या शुक्र (6) की कमी शांत पारिवारिक वातावरण और धैर्य बनाए रखने की सलाह देती है' : 'आपके अंक पारिवारिक स्नेह और सहयोग को दर्शाते हैं'}। हर चिकित्सा निर्णय में डॉक्टर का परामर्श अवश्य मानें।`
        : `For children and family planning, ${missSet.has(2) || missSet.has(6) ? 'strengthening emotional calm and harmony at home helps counterbalance missing 2 or 6 energy' : 'your chart supports warmth and family continuity'}; follow your doctor's guidance for all medical decisions.`;

    case 'family':
      return hi
        ? `घर-परिवार के माहौल में मतभेद कम करने के लिए आपकी शुभ संबंध दिशा ${T(f.directions.relationships)} और धैर्यपूर्ण संवाद महत्वपूर्ण हैं। जब ${T(f.planet)} और ${T(f.bhagyankPlanet)} की ऊर्जा तनाव में आती है, तो छोटे-छोटे विवादों को उसी दिन शांत कर लेना सबसे बेहतर उपाय है।`
        : `For peace at home, your Kua relationships direction (${f.directions.relationships}) and calm timing make a visible difference. Notice how tensions shrink when urgent discussions are held on balanced days rather than in moments of frustration.`;

    case 'remedies':
      return hi
        ? `आपके मूलांक ${f.moolank} (${T(f.planet)}) के अनुसार मुख्य रत्न ${T(f.gemstone.name)} (या उपरत्न ${f.gemstone.alternatives.map(T).join(' / ')}, ${T(f.gemstone.metal)}, ${T(f.gemstone.finger)}) तथा ${T(f.gemstone.rudraksha)} रुद्राक्ष पारंपरिक विकल्प हैं — कोई भी रत्न धारण करने से पहले योग्य विशेषज्ञ से परीक्षण अवश्य कराएँ।`
        : `For your Moolank ${f.moolank} (${f.planet}), traditional options include ${f.gemstone.name} (or ${f.gemstone.alternatives.join(' / ')} in ${f.gemstone.metal} on the ${f.gemstone.finger}) and a ${f.gemstone.rudraksha} Rudraksha — always test a gemstone or consult a qualified expert before wearing it permanently.`;

    case 'general':
    default:
      return hi
        ? `आपकी कुंडली के अनुसार ${mbDynamicText(f, 'hi')}। बड़े निर्णयों में अपने शुभ अंक (${f.lucky.numbers.join(', ')}) और सही समय चक्र का साथ लेना हमेशा परिणाम को बेहतर बनाता है।`
        : `Looking at your overall chart, ${mbDynamicText(f, 'en')}, so pairing clear practical effort with supportive personal cycles gives you the strongest leverage.`;
  }
}

function timingParagraph(topic: Topic, f: QaFacts, lang: QaLang, isFirst: boolean): string {
  const hi = lang === 'hi';
  const T = (s: string) => tr(lang, s);
  const want = TOPIC_YEARS[topic];
  const period = (label: string) => (hi ? hiDates(label) : label);
  const nowFits = want.includes(f.personalYear);
  const nowKey = f.asOf ? f.asOf.slice(0, 7) : '';
  const goodMonths = f.months
    .filter((m) => want.includes(m.personalMonth) && `${m.year}-${String(m.month).padStart(2, '0')}` >= nowKey)
    .slice(0, 4)
    .map((m) => `${MONTHS[lang][m.month - 1]} ${m.year}`);

  // Prefer upcoming years that match the topic AND harmonise cleanly with Bhagyank.
  const goodYears = f.timeline
    .filter((t) => want.includes(t.personalYear))
    .slice(0, 3);

  const pyTone = f.pyRelationToBhagyank === 'enemy' || f.pyRelationToMoolank === 'enemy'
    ? (hi
      ? `चूँकि इस वर्ष के स्वामी ${T(f.pyPlanet)} आपके मूल अंकों से थोड़ा कड़ा तालमेल रखते हैं, इसलिए नतीजे धैर्य और पक्की योजना से ही आएँगे।`
      : `Because ${f.pyPlanet} challenges your natal rhythm slightly, avoid shortcuts or rushed commitments and verify details twice.`)
    : f.pyRelationToBhagyank === 'friend'
      ? (hi
        ? `इस वर्ष के स्वामी ${T(f.pyPlanet)} आपके भाग्यांक ${f.bhagyank} (${T(f.bhagyankPlanet)}) के मित्र हैं, जिससे सही प्रयास तेज़ी से आगे बढ़ते हैं।`
        : `Because ${f.pyPlanet} is friendly to your Bhagyank ${f.bhagyank} (${f.bhagyankPlanet}), sincere steps tend to receive better momentum.`)
      : (hi
        ? `इस वर्ष के स्वामी ${T(f.pyPlanet)} से मिलने वाले परिणाम पूरी तरह आपकी निरंतर मेहनत पर निर्भर रहेंगे।`
        : `${f.pyPlanet} sits neutrally toward your chart, so clear discipline shapes the result.`);

  const theme = PY_THEME[f.personalYear][lang];

  if (nowFits) {
    if (hi) {
      return `वर्तमान समय (${period(f.pyPeriod)}) में आपका व्यक्तिगत वर्ष ${f.personalYear} (${T(f.pyPlanet)}) चल रहा है, जो ${theme} का संकेत देता है। यह वर्ष इस विषय के लिए अनुकूल है${goodMonths.length ? ` — खासकर ${goodMonths.join(', ')} के महीने पहल करने या निर्णय पक्का करने के लिए बेहतर हैं` : ''}। ${pyTone}`;
    }
    const lead = isFirst
      ? `Right now you are in Personal Year ${f.personalYear} (${f.pyPeriod}, ruled by ${f.pyPlanet}) — ${theme}. This year supports thoughtful progress here`
      : `In your current Personal Year ${f.personalYear} (${f.pyPeriod}, ruled by ${f.pyPlanet}), this year supports purposeful action`;
    return `${lead}${goodMonths.length ? `, with ${goodMonths.join(', ')} standing out as sharper windows to initiate or finalise steps` : ''}. ${pyTone}`;
  }

  if (goodYears.length) {
    const winText = goodYears.map((t) => (hi
      ? `${period(t.label)} (व्यक्तिगत वर्ष ${t.personalYear}, ${T(t.planet)})`
      : `${t.label} (Personal Year ${t.personalYear}, ${t.planet})`)).join('; ');
    if (hi) {
      return `अभी आप व्यक्तिगत वर्ष ${f.personalYear} (${period(f.pyPeriod)}, ${T(f.pyPlanet)}) में हैं — ${theme}। ${pyTone} इस विषय में सबसे मजबूत व अनुकूल समय ${winText} रहेगा${goodMonths.length ? `; वर्तमान चक्र में भी ${goodMonths.join(', ')} तैयारी, बातचीत और नींव रखने के लिए बेहतर महीने हैं` : ' — तब तक पूरी तैयारी और आधार मजबूत रखने पर ध्यान दें'}।`;
    }
    return `You are currently in Personal Year ${f.personalYear} (${f.pyPeriod}, ${f.pyPlanet}), a phase focused on ${theme}. ${pyTone} Stronger milestone windows ahead appear during ${winText}${goodMonths.length ? `; within the current cycle, ${goodMonths.join(', ')} are supportive months for groundwork and early conversations` : ' — use the current period for steady preparation rather than forcing premature results'}.`;
  }

  return hi
    ? `वर्तमान व्यक्तिगत वर्ष ${f.personalYear} (${period(f.pyPeriod)}, ${T(f.pyPlanet)}) में जल्दबाज़ी के बजाय ${goodMonths.length ? `${goodMonths.join(', ')} जैसे अनुकूल महीनों में` : 'कदम-दर-कदम'} आगे बढ़ना अधिक फलदायी रहेगा।`
    : `During Personal Year ${f.personalYear} (${f.pyPeriod}, ${f.pyPlanet}), measured progress${goodMonths.length ? ` around supportive months like ${goodMonths.join(', ')}` : ''} will serve you better than hurried leaps.`;
}

function guidanceParagraph(topic: Topic, sig: QuestionSignals, f: QaFacts, lang: QaLang, isFirst: boolean): string {
  const hi = lang === 'hi';
  const T = (s: string) => tr(lang, s);
  const dates = f.lucky.dates.slice(0, 5).join(', ');
  const days = f.lucky.days.map(T).join(', ');
  const colours = f.lucky.colours.map(T).join(', ');
  const avoidDates = f.difficult.join(', ');
  const missingTip = relevantMissingHint(topic, f, lang);

  let action: string;
  if (hi) {
    switch (topic) {
      case 'marriage':
      case 'love':
        action = `व्यावहारिक कदम: गंभीर बातचीत या पहली मुलाकात अपने शुभ दिन (${days}) या तिथि (${dates}) पर रखें, और रिश्ते को आगे बढ़ाने से पहले मूल्य, परिवार और कामकाजी तालमेल पर खुलकर चर्चा करें।`;
        break;
      case 'career':
        action = `व्यावहारिक कदम: आवेदन, इंटरव्यू या वेतन बातचीत अपनी शुभ तिथियों (${dates}) और शुभ दिनों (${days}) पर रखें; साथ ही लिंक्डइन/रिज़्यूमे और कौशल को नियमित रूप से निखारते रहें।`;
        break;
      case 'business':
        action = sig.jobToBusiness
          ? `व्यावहारिक कदम: पहले छोटे पायलट से लगातार 3 महीने तक ग्राहक और मार्जिन सिद्ध करें, 6 महीने का निजी व बिज़नेस बफ़र अलग रखें, पंजीकरण शुभ तिथियों (${dates}) पर करें और ${T(f.directions.success)} दिशा की ओर मुख करके काम करें।`
          : sig.partnership
            ? `व्यावहारिक कदम: हिस्सेदारी, निर्णय-अधिकार, पूँजी और बाहर निकलने की शर्तें लिखित समझौते में तय करें; समझौते पर हस्ताक्षर शुभ तिथियों (${dates}) / दिन (${days}) पर करें।`
            : sig.lossOrSlowdown
              ? `व्यावहारिक कदम: निजी और व्यवसाय का खाता अलग करें, कम मार्जिन या उधार फँसाने वाले उत्पाद कम करें, और 90 दिनों का साप्ताहिक कैश-फ्लो ट्रैकर चलाएँ; महत्वपूर्ण मीटिंग ${T(f.directions.success)} दिशा में बैठकर करें।`
              : sig.fundingOrLoan
                ? `व्यावहारिक कदम: भारी ईएमआई से पहले छोटी पूँजी से बाज़ार की माँग परखें, कम से कम 4–6 महीने का वर्किंग कैपिटल बफ़र रखें और बड़े अनुबंध शुभ तिथियों (${dates}) पर करें।`
                : `व्यावहारिक कदम: छोटे पायलट और लिखित बजट से शुरुआत करें, पहले 10 ग्राहकों से फीडबैक लेकर मॉडल सुधारें, लॉन्च व अनुबंध शुभ तिथियों (${dates}) पर रखें और ${T(f.directions.success)} दिशा की ओर मुख करके बैठें।`;
        break;
      case 'money':
        action = `व्यावहारिक कदम: पहले ऊँचे ब्याज वाला कर्ज़ या व्यर्थ खर्च कम करें, मासिक बचत की तारीख अपनी शुभ तिथि (${dates}) के अनुसार तय करें और बड़े निवेश से पहले योग्य वित्तीय सलाहकार की राय अवश्य लें।`;
        break;
      case 'property':
        action = `व्यावहारिक कदम: प्रॉपर्टी देखने, टोकन या रजिस्ट्री के लिए अपनी शुभ तिथियाँ (${dates}) और दिन (${days}) चुनें; लोन शर्तें व कानूनी दस्तावेज़ दो बार जाँचें और मुख्य द्वार की दिशा (${f.directions.avoid.map(T).join(', ')} से बचते हुए) पर ध्यान दें।`;
        break;
      case 'health':
        action = `व्यावहारिक कदम: डॉक्टर की जांच व सलाह के साथ-साथ सोने-उठने का समय निश्चित रखें, सुबह 20–30 मिनट टहलें और हल्के व शांत रंग (${colours}) अधिक प्रयोग करें।`;
        break;
      case 'education':
        action = `व्यावहारिक कदम: परीक्षा फ़ॉर्म या नया विषय शुभ दिन (${days}) / तिथि (${dates}) से शुरू करें, रोज़ निश्चित समय-सारिणी पर लिखकर अभ्यास करें और ध्यान भटकाने वाले साधनों को सीमित रखें।`;
        break;
      case 'travel':
        action = `व्यावहारिक कदम: वीज़ा या आवेदन से जुड़े कागज़ात अपनी शुभ तिथि (${dates}) पर जमा करें, सभी पात्रता शर्तें पूरी रखें और यात्रा से पहले ${T(f.deity)} का स्मरण करें।`;
        break;
      case 'legal':
        action = `व्यावहारिक कदम: सभी दस्तावेज़ व प्रमाण क्रमबद्ध रखें, संभव होने पर सुनवाई या समझौता-वार्ता शुभ दिन (${days}) पर रखें और केवल वकील की सलाह के अनुसार लिखित कदम उठाएँ।`;
        break;
      default:
        action = `व्यावहारिक कदम: महत्वपूर्ण शुरुआत के लिए अपने शुभ दिन (${days}) और शुभ तिथियाँ (${dates}) चुनें${avoidDates ? `, तथा ${avoidDates} योग वाली तारीखों पर बड़े जोखिम टालें` : ''}।`;
    }
  } else {
    switch (topic) {
      case 'marriage':
      case 'love':
        action = `Practical guidance: schedule important meetings or family talks on your lucky days (${days}) and lucky dates (${dates}), while weighing shared values, life goals and family comfort alongside number compatibility.`;
        break;
      case 'career':
        action = `Practical guidance: target job applications, interviews and salary discussions for your lucky days (${days}) and dates (${dates}), and keep measurable achievements ready to show.`;
        break;
      case 'business':
        action = sig.jobToBusiness
          ? `Practical guidance: validate paying clients and real margins for at least 3 months on the side before quitting your job, keep a 6-month cash buffer, register agreements on your lucky dates (${dates}) and face ${f.directions.success} while working.`
          : sig.partnership
            ? `Practical guidance: put equity split, daily responsibilities, capital rules and exit terms into a signed partnership deed before investing; schedule formal signing on your lucky dates (${dates}) or days (${days}).`
            : sig.lossOrSlowdown
              ? `Practical guidance: separate personal and business bank accounts, tighten credit terms, drop low-margin lines that tie up cash, and track cash flow weekly; hold key client or strategy talks facing ${f.directions.success}.`
              : sig.fundingOrLoan
                ? `Practical guidance: prove demand with a lean pilot before taking fixed-EMI debt, keep 4–6 months of operating expenses in reserve, and time formal filings or launches for your lucky dates (${dates}).`
                : `Practical guidance: start lean with a clear 90-day budget, test real customer willingness to pay before locking long leases, time major contracts for your lucky dates (${dates}) and face ${f.directions.success} at your main desk.`;
        break;
      case 'money':
        action = `Practical guidance: trim high-interest debt first, automate monthly savings right after payday on a lucky date (${dates}), and consult a qualified financial adviser before locking capital into long commitments.`;
        break;
      case 'property':
        action = `Practical guidance: prefer lucky dates (${dates}) and days (${days}) for booking or registration, verify title deeds and loan terms thoroughly, and favour entrances in ${f.directions.success} or ${f.directions.personalGrowth} while avoiding ${f.directions.avoid.join(' / ')}.`;
        break;
      case 'health':
        action = `Practical guidance: alongside following your doctor's treatment and regular tests, protect a consistent sleep window, walk daily, and keep calm colours (${colours}) in your immediate space.`;
        break;
      case 'education':
        action = `Practical guidance: submit applications or start new study modules on your lucky days (${days}) or dates (${dates}), stick to written timed revision blocks, and reduce late-night screen fatigue.`;
        break;
      case 'travel':
        action = `Practical guidance: submit visa or admission files cleanly on your lucky dates (${dates}) with verified financial and eligibility paperwork well ahead of deadlines.`;
        break;
      case 'legal':
        action = `Practical guidance: keep all notices, receipts and correspondence strictly organised, prefer lucky days (${days}) for calm settlement talks where possible, and follow your lawyer's counsel closely.`;
        break;
      default:
        action = `Practical guidance: anchor key starts around your lucky days (${days}) and lucky dates (${dates})${avoidDates ? `, while avoiding major decisions on dates adding up to ${avoidDates}` : ''}.`;
    }
  }

  if (isFirst) {
    if (topic === 'business') {
      const bizRemedy = hi
        ? `सहायक संतुलन: महत्वपूर्ण शुरुआत ${days} को करें, कार्यस्थल/ब्रांडिंग में ${colours} रंगों का हल्का प्रयोग रखें${avoidDates ? ` और अंक ${avoidDates} वाली तारीखों पर बड़े वित्तीय अनुबंध टालें` : ''}।${missingTip ? ` ${missingTip}` : ''}`
        : `Supporting alignment: anchor key launches on ${days}, use your supportive colours (${colours}) subtly in your workspace or branding${avoidDates ? `, and avoid signing major financial commitments on dates summing to ${avoidDates}` : ''}.${missingTip ? ` ${missingTip}` : ''}`;
      return `${action}\n\n${bizRemedy}`;
    }
    const remedyLine = hi
      ? `व्यक्तिगत उपाय: शुभ रंग ${colours} रखें, रोज़ "${T(f.mantra)}" का 108 बार स्मरण करें${f.daan.length ? ` और ${T(f.fastingDay)} को ${f.daan.map(T).join(', ')} का दान करें` : ''}।${avoidDates ? ` अंक ${avoidDates} वाली तारीखों पर बड़े निर्णय टालें।` : ''}${missingTip ? ` ${missingTip}` : ''}`
      : `Supporting remedies: wear or keep your lucky colours (${colours}), keep your lucky days (${days}) for fresh initiatives, chant "${f.mantra}" calmly${f.daan.length ? ` and donate ${f.daan.join(', ')} on ${f.fastingDay}s` : ''}.${avoidDates ? ` Avoid major commitments on dates summing to ${avoidDates}.` : ''}${missingTip ? ` ${missingTip}` : ''}`;
    return `${action}\n\n${remedyLine}`;
  }

  return missingTip ? `${action} ${missingTip}` : action;
}

/** Rule-based answer for one question (always available, no AI). */
export function ruleAnswer(q: string, f: QaFacts, lang: QaLang, opts: { first?: boolean } = {}): string {
  const hi = lang === 'hi';
  const T = (s: string) => tr(lang, s);
  const topic = topicOf(q, f.serviceCode);
  const sig = detectSignals(q);
  const isFirst = opts.first !== false;
  const who = f.firstName ? (hi ? `${f.firstName} जी, ` : `${f.firstName}, `) : '';

  const p1Core = isFirst
    ? (hi
      ? `${who}आपका मूलांक ${f.moolank} (${T(f.planet)}) और भाग्यांक ${f.bhagyank} (${T(f.bhagyankPlanet)}) है — ${mbDynamicText(f, 'hi')}। `
      : `${who}your Moolank is ${f.moolank} (${f.planet}) and your Bhagyank is ${f.bhagyank} (${f.bhagyankPlanet}) — ${mbDynamicText(f, 'en')}. `)
    : '';
  const p1 = p1Core + topicLensText(topic, sig, f, lang);
  const p2 = timingParagraph(topic, f, lang, isFirst);
  const p3 = guidanceParagraph(topic, sig, f, lang, isFirst);

  return [p1, p2, p3].filter(Boolean).join('\n\n');
}

const SAFE = /guarantee|100%|definitely will|miracle cure|सुनिश्चित रूप से|पक्का होगा|गारंटी|death|मृत्यु/i;

function qaAllowedNumbers(f: QaFacts): Set<number> {
  return collectNumbers([
    f.moolank, f.bhagyank, f.personalYear,
    f.timeline.map((t) => [t.year, t.personalYear]),
    f.months.map((m) => [m.year, m.month, m.personalMonth]),
    f.lucky.numbers, f.lucky.dates, f.difficult, f.missing,
    f.nameSummary ? [f.nameSummary.chaldeanSingle, f.nameSummary.chaldeanCompound, f.nameSummary.score] : [],
    f.mobileSummary ? [f.mobileSummary.single, f.mobileSummary.totalCompound, f.mobileSummary.score] : [],
    f.coupleSummary ? [f.coupleSummary.overall, f.coupleSummary.partnerMoolank, f.coupleSummary.partnerBhagyank] : [],
    f.businessContext?.topMatches?.map((x) => x.score) ?? [],
    f.businessContext?.shortlisted?.map((x) => x.score) ?? [],
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20, 30, 40, 80, 90, 100, 108],
  ]);
}

/** Answers for the client's questions in the report language (AI from the engine facts when configured, else rules). */
export async function answerClientQuestions(i: QuestionInput, opts: { useAi?: boolean; fetchImpl?: typeof fetch } = {}): Promise<QA[]> {
  const qs = parseQuestions(i.questions, i.challenges);
  if (!qs.length || !/^\d{4}-\d{2}-\d{2}$/.test(i.dob)) return [];
  let facts: QaFacts;
  try { facts = questionFacts(i); } catch { return []; }
  const rules = qs.map((q, k) => ({ q, a: ruleAnswer(q, facts, i.lang, { first: k === 0 }) }));
  if (opts.useAi === false) return rules;
  const provider = providerFromConfig(configFromEnv(), opts.fetchImpl);
  if (!provider) return rules;
  try {
    const hi = i.lang === 'hi';
    const allowed = qaAllowedNumbers(facts);
    const hasBiz = Boolean(i.serviceCode?.startsWith('SVC_BUSINESS')) || qs.some((q) => topicOf(q) === 'business');
    const bizRule = hasBiz
      ? '\n4. Business realism rule: For business questions, be candid, realistic, and grounded in real-world business fundamentals (validating customer demand with a lean pilot, 4–6 months working capital runway, unit economics/margins, written partnership agreements, separating personal & business cash flow) alongside their numerology chart and any businessContext scores. Never sugarcoat risks or promise guaranteed profit.'
      : '';
    const raw = await provider.complete({
      system: `You are Acharya Nandram, an experienced Indian Vedic numerologist and practical life adviser. Answer the client's personal questions in ${hi ? 'warm, natural Hindi (Devanagari only — translate all planets, weekdays and months into Hindi)' : 'warm, clear, human English'}.

Style & Quality rules:
1. Write like a real senior numerologist speaking directly to ${facts.firstName || 'the client'} — empathetic, honest, grounded and specific. NEVER use robotic template language like "as mentioned above", "for this matter", "in the favourable period shown above", or "the remedies given above".
2. Structure each answer as 2 or 3 crisp paragraphs separated by a blank line (\\n\\n):
   - Paragraph 1: Direct numerological reading linking their question to their Moolank/Bhagyank planet harmony, Lo Shu missing numbers/yogs, or Kua/Name/Mobile/Business facts (no need to re-introduce Moolank & Bhagyank from scratch after Q1).
   - Paragraph 2: Honest timing outlook from their birthday-to-birthday Personal Year, planetary harmony (friend/neutral/enemy), and upcoming timeline/months — explain if a period is better for preparation than rushing.
   - Paragraph 3: Concrete, realistic real-world action steps + only the relevant lucky dates/days/direction/habit for that question (do not repeat the exact same mantra/daan block in every answer).
3. Accuracy rules: use ONLY numbers, dates, periods, directions and facts from FACTS (never invent years, lucky numbers or scores). No guarantees, no fear, no predictions of death or illness; for health, legal, financial/debt or gemstone questions remind them to consult a doctor / lawyer / financial adviser / expert alongside remedies. Aim for 110–190 words per answer.${bizRule}
Reply with ONLY a JSON array: [{"q": "<question as given>", "a": "<answer>"}] in the same order.`,
      messages: [{ role: 'user', content: `FACTS: ${JSON.stringify({ ...facts, personalYearThemes: Object.fromEntries(Object.entries(PY_THEME).map(([k, v]) => [k, v.en])), favourableYearsByTopic: TOPIC_YEARS })}\n\nBASELINE REFERENCE (use facts & timing, write much more naturally and avoid repetition):\n${JSON.stringify(rules)}\n\nQUESTIONS:\n${JSON.stringify(qs)}` }],
      maxTokens: 3200,
    });
    const s = raw.indexOf('['), e = raw.lastIndexOf(']');
    if (s < 0 || e <= s) return rules;
    const parsed = JSON.parse(raw.slice(s, e + 1)) as { q?: unknown; a?: unknown }[];
    if (!Array.isArray(parsed) || parsed.length !== qs.length) return rules;
    return qs.map((q, k) => {
      const a = typeof parsed[k]?.a === 'string' ? (parsed[k].a as string).trim() : '';
      if (a.length < 80 || a.length > 2500 || SAFE.test(a)) return rules[k];
      if (!checkNumbers(a, allowed).ok) return rules[k];
      return { q, a };
    });
  } catch (e) {
    console.warn('[questions] AI answers unavailable, using rules:', e instanceof Error ? e.message : e);
    return rules;
  }
}

/* ---------- printing ---------- */
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
export const qaTitle = (lang: QaLang) => (lang === 'hi' ? 'आपके प्रश्नों के उत्तर' : 'Your Questions Answered');
const qaIntro = (lang: QaLang) => (lang === 'hi'
  ? 'बुकिंग के समय आपने जो प्रश्न और समस्याएँ साझा की थीं, उनके उत्तर आपके मूलांक, भाग्यांक, लो शू ग्रिड और वर्तमान समय-चक्र के आधार पर नीचे दिए गए हैं।'
  : 'Thoughtful guidance on the questions and challenges you shared — grounded in your Moolank, Bhagyank, Lo Shu grid and personal timing cycle.');

/** Self-styled HTML block (works inside every report design). */
export function qaHtml(qa: QA[], lang: QaLang, c: { primary?: string; accent?: string; soft?: string; heading?: string; newPage?: boolean } = {}): string {
  if (!qa.length) return '';
  const p = c.primary ?? '#7a1f2b', a = c.accent ?? '#c9a227', s = c.soft ?? '#fbf1d9';
  return `<section class="qa-block" style="margin:6mm 0 4mm${c.newPage ? ';break-before:page;padding-top:2mm' : ''}">
  ${c.heading === 'none' ? '' : `<h2 style="color:${p};border-bottom:2px solid ${a};padding-bottom:4px;margin:0 0 3mm;font-size:18px;break-after:avoid">${esc(qaTitle(lang))}</h2>`}
  <p style="margin:0 0 3.5mm;font-size:12.5px;color:#5a4a3a">${esc(qaIntro(lang))}</p>
  ${qa.map((x, i) => {
    const paras = x.a.split(/\n{2,}|\n/).map((line) => line.trim()).filter(Boolean);
    return `<div style="border:1px solid ${a}55;border-left:4px solid ${a};border-radius:8px;padding:11px 15px;margin:0 0 11px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.03);break-inside:avoid">
    <p style="margin:0 0 7px;font-weight:700;color:${p};font-size:13.5px;border-bottom:1px dashed ${a}44;padding-bottom:5px">${lang === 'hi' ? 'प्रश्न' : 'Q'} ${i + 1}. ${esc(x.q)}</p>
    ${paras.map((para, idx) => `<p style="margin:0${idx < paras.length - 1 ? ' 0 6px' : ''};font-size:12.5px;line-height:1.65;color:#2c241d;${idx === 0 ? `background:${s}33;padding:4px 7px;border-radius:4px` : ''}">${esc(para)}</p>`).join('')}</div>`;
  }).join('')}
</section>`;
}

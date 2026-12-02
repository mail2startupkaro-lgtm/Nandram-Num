/**
 * Subscription-only Member Annual Numerology Guidance Engine.
 * Reuses @/lib/numerology core calculations (Moolank, Bhagyank, Kua, Lo Shu, Personal Year/Month/Day).
 */
import {
  analyseDob,
  combinedRelations,
  DateParts,
  parseDate,
  personalDay,
  personalMonth,
  personalYearOn,
  personalYearPeriod,
  personalYearStart,
  reduceToSingle,
  relationOf,
  relationScore,
  mutualHarmony,
  todayIST,
  toIso,
  universalYear,
  type Gender,
} from '@/lib/numerology';
import { NUMBER_PLANET, PLANETS } from '@/lib/numerology/data/planets';
import { KUA_DIRECTIONS } from '@/lib/numerology/data/tables';
import { WORK_CATEGORIES, type WorkCategory } from './constants';
import {
  buildAnnualCalendar,
  buildAutomatedReminders,
  buildManifestationGuide,
  runRulesAgent,
} from './agent';

export interface BiText {
  en: string;
  hi: string;
}

export interface MemberProfileInput {
  id: string;
  fullName: string;
  dob: string;
  gender: Gender;
  relation?: string;
}

const WEEKDAY_RULER: Record<number, { name: BiText; number: number }> = {
  0: { name: { en: 'Sunday', hi: 'रविवार' }, number: 1 },
  1: { name: { en: 'Monday', hi: 'सोमवार' }, number: 2 },
  2: { name: { en: 'Tuesday', hi: 'मंगलवार' }, number: 9 },
  3: { name: { en: 'Wednesday', hi: 'बुधवार' }, number: 5 },
  4: { name: { en: 'Thursday', hi: 'गुरुवार' }, number: 3 },
  5: { name: { en: 'Friday', hi: 'शुक्रवार' }, number: 6 },
  6: { name: { en: 'Saturday', hi: 'शनिवार' }, number: 8 },
};

const MONTH_NAMES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_NAMES_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];

const DIRECTION_HI: Record<string, string> = {
  North: 'उत्तर',
  South: 'दक्षिण',
  East: 'पूर्व',
  West: 'पश्चिम',
  'North-East': 'ईशान (उत्तर-पूर्व)',
  'North-West': 'वायव्य (उत्तर-पश्चिम)',
  'South-East': 'आग्नेय (दक्षिण-पूर्व)',
  'South-West': 'नैऋत्य (दक्षिण-पश्चिम)',
};

const dirLabel = (d: string): BiText => ({ en: d, hi: DIRECTION_HI[d] ?? d });

const CATEGORY_NUMBERS: Record<WorkCategory, number[]> = {
  business: [1, 5, 6, 3],
  job: [1, 3, 5, 8],
  finance: [6, 5, 8, 1],
  property: [4, 6, 8, 9],
  agreement: [5, 3, 6, 2],
  travel: [5, 1, 3, 7],
};

const MISSING_NUMBER_REMEDY: Record<number, { en: string; hi: string }> = {
  1: {
    en: 'Offer morning water to the Sun in copper and sit facing East during career planning.',
    hi: 'ताँबे के लोटे से सूर्य को जल अर्पित करें और करियर योजना बनाते समय पूर्व दिशा की ओर मुख रखें।',
  },
  2: {
    en: 'Drink water from a silver glass on Mondays and keep calm emotional routines.',
    hi: 'सोमवार को चाँदी के गिलास में जल पिएँ और भावनात्मक संतुलन के लिए शांत दिनचर्या रखें।',
  },
  3: {
    en: 'Use a touch of saffron/turmeric on Thursdays and respect mentors & daily study.',
    hi: 'गुरुवार को केसर/हल्दी का तिलक लगाएँ और गुरुओं व स्वाध्याय का सम्मान करें।',
  },
  4: {
    en: 'Keep work files organised, use wooden desk items, and avoid impulsive shortcuts.',
    hi: 'कार्यस्थल पर फाइलें व्यवस्थित रखें, लकड़ी की वस्तु पास रखें और जल्दबाज़ी से बचें।',
  },
  5: {
    en: 'Wear green on Wednesdays and feed green fodder or soak green moong for clarity.',
    hi: 'बुधवार को हरा रंग धारण करें और निर्णय स्पष्टता के लिए हरी मूंग या गौ-सेवा करें।',
  },
  6: {
    en: 'Keep the South-East clean, wear clean light shades on Fridays, and honour family harmony.',
    hi: 'आग्नेय कोण स्वच्छ रखें, शुक्रवार को स्वच्छ हल्के वस्त्र पहनें और पारिवारिक सामंजस्य बनाए रखें।',
  },
  7: {
    en: 'Spend 10 minutes in silent meditation and keep a structured daily reflection note.',
    hi: 'प्रतिदिन 10 मिनट मौन ध्यान करें और अपने विचारों को व्यवस्थित रूप से लिखें।',
  },
  8: {
    en: 'Serve elders or helpers kindly on Saturdays and track weekly financial discipline.',
    hi: 'शनिवार को बुजुर्गों/सहयोगियों की सहायता करें और साप्ताहिक वित्तीय अनुशासन बनाए रखें।',
  },
  9: {
    en: 'Do brisk morning movement and channel energy toward one clear humanitarian or fitness goal.',
    hi: 'सुबह हल्का व्यायाम करें और ऊर्जा को एक स्पष्ट लक्ष्य या सेवा कार्य में लगाएँ।',
  },
};

const PERSONAL_YEAR_THEMES: Record<number, { title: BiText; overview: BiText; dos: BiText[]; cautions: BiText[] }> = {
  1: {
    title: { en: 'Year of New Beginnings & Leadership', hi: 'नई शुरुआत और नेतृत्व का वर्ष' },
    overview: {
      en: 'Ideal cycle for launching fresh ventures, taking independent responsibility, and setting a 9-year direction.',
      hi: 'नए कार्य आरंभ करने, स्वतंत्र निर्णय लेने और अगले 9 वर्षों की दिशा तय करने का उत्तम समय।',
    },
    dos: [
      { en: 'Start new projects, personal brand, or business registrations on lucky dates.', hi: 'शुभ तिथियों पर नए प्रोजेक्ट, ब्रांड या व्यवसाय की शुरुआत करें।' },
      { en: 'Take decisive ownership rather than waiting for others.', hi: 'दूसरों की प्रतीक्षा करने के बजाय स्वयं पहल करें।' },
    ],
    cautions: [
      { en: 'Avoid ego clashes with senior partners or hasty spending.', hi: 'वरिष्ठों से अहं के टकराव और जल्दबाज़ी में खर्च से बचें।' },
    ],
  },
  2: {
    title: { en: 'Year of Partnerships, Patience & Diplomacy', hi: 'साझेदारी, धैर्य और सामंजस्य का वर्ष' },
    overview: {
      en: 'Seeds planted in Year 1 grow quietly now through alliances, teamwork, family harmony, and steady patience.',
      hi: 'पिछले वर्ष की योजनाओं को अब सहयोग, साझेदारी और धैर्य से सींचने का समय है।' },
    dos: [
      { en: 'Build supportive partnerships, nurture family bonding, and refine details.', hi: 'सही साझेदारी बनाएँ, पारिवारिक संबंध सँवारें और काम की बारीकियाँ सुधारें।' },
      { en: 'Trust intuition while verifying terms in writing.', hi: 'अंतर्ज्ञान का सम्मान करें, परंतु हर समझौता लिखित रखें।' },
    ],
    cautions: [
      { en: 'Do not take minor delays personally or make emotional financial promises.', hi: 'छोटी देरी से निराश न हों और भावनाओं में वित्तीय वादे न करें।' },
    ],
  },
  3: {
    title: { en: 'Year of Expansion, Communication & Creativity', hi: 'विस्तार, संवाद और रचनात्मकता का वर्ष' },
    overview: {
      en: 'A vibrant period for visibility, networking, writing, teaching, marketing, and joyful growth.',
      hi: 'पहचान बढ़ाने, नेटवर्किंग, शिक्षा, मार्केटिंग और रचनात्मक प्रगति के लिए शुभ वर्ष।' },
    dos: [
      { en: 'Market your skills, publish work, and reconnect with key contacts.', hi: 'अपनी प्रतिभा को सामने लाएँ, प्रचार करें और महत्वपूर्ण संपर्कों से जुड़ें।' },
      { en: 'Upgrade skills or certifications aligned with your work.', hi: 'अपने कार्य से जुड़ी नई विद्या या कौशल सीखें।' },
    ],
    cautions: [
      { en: 'Avoid scattering energy across too many half-finished ideas.', hi: 'एक साथ बहुत सारे अधूरे काम शुरू कर ऊर्जा न बिखेरें।' },
    ],
  },
  4: {
    title: { en: 'Year of Systems, Hard Work & Solid Foundation', hi: 'अनुशासन, व्यवस्था और मजबूत नींव का वर्ष' },
    overview: {
      en: 'Disciplined execution, bookkeeping, legal compliance, and routine create lasting stability this year.',
      hi: 'नियमित परिश्रम, लेखा-जोखा, कागज़ी अनुपालन और अनुशासन इस वर्ष स्थायी स्थिरता देंगे।' },
    dos: [
      { en: 'Document processes, clear pending audits, and invest in durable systems.', hi: 'प्रक्रियाओं को व्यवस्थित करें, लंबित कार्य निपटाएँ और मजबूत प्रणाली बनाएँ।' },
      { en: 'Prioritise consistent sleep, posture, and practical budgeting.', hi: 'नियमित दिनचर्या, स्वास्थ्य और व्यावहारिक बजट का पालन करें।' },
    ],
    cautions: [
      { en: 'Avoid speculative shortcuts or unplanned job exits without backup.', hi: 'बिना बैकअप के अचानक नौकरी न बदलें और जोखिम भरे शॉर्टकट से बचें।' },
    ],
  },
  5: {
    title: { en: 'Year of Breakthroughs, Travel & Dynamic Change', hi: 'परिवर्तन, यात्रा और नए अवसरों का वर्ष' },
    overview: {
      en: 'Fast-moving opportunities bring pivots, new markets, travel, and freedom from stale patterns.',
      hi: 'तेज़ अवसर, कार्यक्षेत्र में बदलाव, यात्राएँ और पुरानी बाधाओं से मुक्ति का समय।' },
    dos: [
      { en: 'Adapt quickly to new channels, digital tools, and client demand.', hi: 'नए माध्यमों, डिजिटल उपकरणों और बाज़ार की माँग के अनुसार ढलें।' },
      { en: 'Schedule important pitches on Mercury/Sun supportive dates.', hi: 'महत्वपूर्ण बैठकें बुध या सूर्य की अनुकूल तिथियों पर रखें।' },
    ],
    cautions: [
      { en: 'Avoid restless overcommitment or neglecting ongoing commitments.', hi: 'अधीरता में अधिक वादे न करें और चल रहे कार्यों की उपेक्षा न करें।' },
    ],
  },
  6: {
    title: { en: 'Year of Prosperity, Family & Comfort', hi: 'समृद्धि, परिवार और सुख-सुविधा का वर्ष' },
    overview: {
      en: 'Venus energy blesses home harmony, marriage/family milestones, loyal clientele, and steady wealth.',
      hi: 'शुक्र की ऊर्जा से गृह सुख, विवाह/पारिवारिक मंगल कार्य, विश्वसनीय ग्राहक और धन वृद्धि का योग।' },
    dos: [
      { en: 'Invest in home, quality branding, hospitality, and long-term client care.', hi: 'गृह सुधार, बेहतर ब्रांड गुणवत्ता और दीर्घकालिक ग्राहक सेवा पर ध्यान दें।' },
      { en: 'Strengthen family responsibilities with warmth and grace.', hi: 'पारिवारिक दायित्वों को प्रेम और संतुलन से निभाएँ।' },
    ],
    cautions: [
      { en: 'Watch luxury overspending and avoid interfering in others’ disputes.', hi: 'दिखावे के खर्च पर नियंत्रण रखें और दूसरों के विवादों से दूर रहें।' },
    ],
  },
  7: {
    title: { en: 'Year of Mastery, Strategy & Inner Wisdom', hi: 'गहन अध्ययन, रणनीति और आत्म-चिंतन का वर्ष' },
    overview: {
      en: 'Best suited for research, specialised expertise, spiritual depth, quality over quantity, and quiet planning.',
      hi: 'शोध, विशेषज्ञता बढ़ाने, आध्यात्मिक उन्नति और शांत रणनीति बनाने का श्रेष्ठ वर्ष।' },
    dos: [
      { en: 'Audit finances silently, refine flagship offerings, and protect daily solitude.', hi: 'वित्तीय समीक्षा करें, मुख्य सेवा को निखारें और प्रतिदिन कुछ समय एकांत में रखें।' },
      { en: 'Read, research, and seek trusted mentor counsel before major leaps.', hi: 'बड़े निर्णय से पहले गहन अध्ययन और अनुभवी गुरु का मार्गदर्शन लें।' },
    ],
    cautions: [
      { en: 'Avoid overthinking or isolating yourself completely from well-wishers.', hi: 'अत्यधिक चिंता या अपनों से पूरी तरह दूरी बनाने से बचें।' },
    ],
  },
  8: {
    title: { en: 'Year of Karma, Authority & Financial Harvest', hi: 'कर्मफल, अधिकार और आर्थिक प्रतिफल का वर्ष' },
    overview: {
      en: 'A powerful manifestation cycle where sustained past effort translates into recognition, scaling, and assets.',
      hi: 'पिछले परिश्रम का बड़ा प्रतिफल, पद-प्रतिष्ठा, व्यापार विस्तार और संपत्ति निर्माण का वर्ष।' },
    dos: [
      { en: 'Lead boldly, close high-value deals cleanly, and keep ethics spotless.', hi: 'आत्मविश्वास से नेतृत्व करें, बड़े निर्णय स्पष्टता से लें और सत्यनिष्ठा बनाए रखें।' },
      { en: 'Balance cashflow reserves alongside expansion plans.', hi: 'विस्तार के साथ नकद पूँजी और बचत का संतुलन बनाए रखें।' },
    ],
    cautions: [
      { en: 'Never neglect legal paperwork, taxes, or fairness toward staff.', hi: 'कानूनी दस्तावेज़, कर नियम और सहकर्मियों के प्रति न्याय की अनदेखी न करें।' },
    ],
  },
  9: {
    title: { en: 'Year of Completion, Letting Go & Renewal', hi: 'पूर्णता, समापन और नव-निर्माण की तैयारी का वर्ष' },
    overview: {
      en: 'Close outdated chapters, settle dues, serve generously, and clear space before a fresh Cycle 1 begins.',
      hi: 'पुराने अधूरे कार्य पूर्ण करने, लेन-देन सुलझाने और अगले नए चक्र की तैयारी का वर्ष।' },
    dos: [
      { en: 'Finish pending projects, forgive old friction, and practise charity.', hi: 'लंबित प्रोजेक्ट पूरे करें, पुराने मतभेद समाप्त करें और दान-सेवा करें।' },
      { en: 'Prepare blueprints calmly for launch in your upcoming Year 1.', hi: 'आगामी पर्सनल ईयर 1 में शुभारंभ के लिए शांत रूपरेखा तैयार करें।' },
    ],
    cautions: [
      { en: 'Do not force dead partnerships to continue or start heavy debt cycles.', hi: 'जो काम या साझेदारी समय पूरा कर चुकी है, उसे ज़बरदस्ती न खींचें।' },
    ],
  },
};

const DAILY_FOCUS_BY_NUMBER: Record<number, BiText> = {
  1: { en: 'Take initiative early today — clear decisions and leadership emails favour you.', hi: 'आज सुबह ही मुख्य निर्णय और नेतृत्व से जुड़े कार्य शुरू करें।' },
  2: { en: 'Collaborate calmly — listen carefully before finalising family or client terms.', hi: 'आज संवाद व सहयोग का दिन है — निर्णय से पहले शांत चित्त से विचार सुनें।' },
  3: { en: 'Great day for presentations, teaching, creative writing, and outreach.', hi: 'प्रस्तुति, शिक्षण, लेखन और नए संपर्क बनाने के लिए उत्तम दिन।' },
  4: { en: 'Organise accounts, checklists, and practical follow-ups instead of rushing changes.', hi: 'नए जोखिम लेने के बजाय आज हिसाब-किताब, दस्तावेज़ और व्यवस्था मजबूत करें।' },
  5: { en: 'Dynamic day for sales calls, short travel, tech updates, and fresh pitches.', hi: 'बिक्री संवाद, छोटी यात्रा, डिजिटल कार्य और नए प्रस्तावों के लिए अनुकूल दिन।' },
  6: { en: 'Nurture trusted clients, design aesthetics, and warm family moments.', hi: 'विश्वसनीय ग्राहकों, सृजनात्मक सुंदरता और परिवार के साथ समय के लिए शुभ दिन।' },
  7: { en: 'Pause for deep analysis, reading, and spiritual grounding before big commitments.', hi: 'बड़े वादों से पहले शांत चिंतन, शोध और आध्यात्मिक संतुलन बनाए रखें।' },
  8: { en: 'Focus on structured financial targets, reviews, and high-accountability tasks.', hi: 'वित्तीय लक्ष्य, अनुशासित समीक्षा और जिम्मेदार कार्य पूर्ण करने पर ध्यान दें।' },
  9: { en: 'Wrap up pending dues, clear clutter, and help someone genuinely today.', hi: 'लंबित कार्य समाप्त करें, अनावश्यक बोझ हटाएँ और निस्वार्थ सहायता करें।' },
};

const addDaysIso = (p: DateParts, offset: number): { date: DateParts; iso: string; weekday: number } => {
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + offset));
  const parts = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
  return { date: parts, iso: toIso(parts), weekday: d.getUTCDay() };
};

export interface WorkDateItem {
  iso: string;
  label: BiText;
  weekday: BiText;
  dayNumber: number;
  personalDay: number;
  score: number;
  status: 'auspicious' | 'supportive' | 'neutral' | 'avoid';
  bestFor: WorkCategory[];
  reason: BiText;
}

export interface MonthlyGuidanceItem {
  year: number;
  month: number;
  label: BiText;
  personalMonth: number;
  planet: BiText;
  theme: BiText;
  career: BiText;
  finance: BiText;
  wellbeing: BiText;
  remedy: BiText;
  score: number;
}

export interface FamilyCompatibilityItem {
  memberId: string;
  name: string;
  relation: string;
  moolank: number;
  bhagyank: number;
  harmony: number;
  summary: BiText;
}

/** Generates full member-wise annual numerology guidance (call ONLY after verifying active member subscription). */
export function buildMemberAnnualGuidance(
  member: MemberProfileInput,
  otherMembers: MemberProfileInput[] = [],
  asOfInput?: DateParts | string,
) {
  const asOf = asOfInput ? parseDate(asOfInput) : todayIST();
  const dob = parseDate(member.dob);
  const chart = analyseDob({ dob: member.dob, gender: member.gender }, { asOf, yearsAhead: 9 });

  const m = chart.moolank.value;
  const b = chart.bhagyank.value;
  const k = chart.kua.value;
  const relations = combinedRelations([m, b]);
  const mPlanet = PLANETS[NUMBER_PLANET[m]];
  const bPlanet = PLANETS[NUMBER_PLANET[b]];

  const pyNow = chart.personalCycles.current.personalYear;
  const pmNow = chart.personalCycles.current.personalMonth;
  const pdNow = chart.personalCycles.current.personalDay;
  const pyStartYear = chart.personalCycles.current.startYear;
  const nextPy = chart.personalCycles.timeline[1]?.personalYear ?? reduceToSingle(pyNow + 1);
  const nextPyPeriod = personalYearPeriod(dob, pyStartYear + 1);

  const missingRemedies = chart.loShu.missing.map((num) => ({
    number: num,
    planet: { en: PLANETS[NUMBER_PLANET[num]].name, hi: PLANETS[NUMBER_PLANET[num]].hindiName },
    remedy: MISSING_NUMBER_REMEDY[num],
  }));

  const bestWeekdays = [0, 1, 2, 3, 4, 5, 6]
    .map((wd) => {
      const rule = WEEKDAY_RULER[wd];
      const sc = relationScore(relationOf(m, rule.number)) + relationScore(relationOf(b, rule.number));
      return { wd, ...rule, sc };
    })
    .sort((a, b2) => b2.sc - a.sc)
    .slice(0, 3)
    .map((x) => ({ weekday: x.name, rulerNumber: x.number }));

  // --- Work Start Planning (next 45 days) ---
  const calendar: WorkDateItem[] = [];
  for (let i = 0; i < 45; i++) {
    const step = addDaysIso(asOf, i);
    const py = personalYearOn(dob, step.date);
    const pm = personalMonth(py, step.date.month);
    const pDay = personalDay(pm, step.date.day);
    const dayNum = reduceToSingle(step.date.day);
    const wdRule = WEEKDAY_RULER[step.weekday];

    const scoreBase = 54
      + relationScore(relationOf(b, dayNum)) * 12
      + relationScore(relationOf(m, dayNum)) * 10
      + relationScore(relationOf(b, pDay)) * 10
      + relationScore(relationOf(m, wdRule.number)) * 7
      + (relations.friendly.includes(dayNum) ? 6 : 0)
      + (relations.friendly.includes(pDay) ? 6 : 0);

    // Extra friction when enemy day clashes on personal day
    const enemyClash = relations.enemy.includes(dayNum) && relations.enemy.includes(pDay);
    const rawScore = Math.max(15, Math.min(98, Math.round(scoreBase - (enemyClash ? 12 : 0))));

    const bestFor = WORK_CATEGORIES.filter((cat) => {
      const catNums = CATEGORY_NUMBERS[cat];
      return !relations.enemy.includes(dayNum) && (catNums.includes(dayNum) || catNums.includes(pDay));
    });

    const status: WorkDateItem['status'] =
      rawScore >= 78 ? 'auspicious' : rawScore >= 62 ? 'supportive' : rawScore >= 46 ? 'neutral' : 'avoid';

    const label: BiText = {
      en: `${step.date.day} ${MONTH_NAMES_EN[step.date.month - 1]} ${step.date.year}`,
      hi: `${step.date.day} ${MONTH_NAMES_HI[step.date.month - 1]} ${step.date.year}`,
    };

    const reason: BiText = status === 'auspicious'
      ? {
          en: `Day #${dayNum} & Personal Day #${pDay} resonate strongly with your Moolank ${m} & Bhagyank ${b} (${wdRule.name.en}).`,
          hi: `तिथि अंक ${dayNum} व व्यक्तिगत दिन ${pDay} आपके मूलांक ${m} और भाग्यांक ${b} के साथ अत्यंत शुभ (${wdRule.name.hi})।`,
        }
      : status === 'supportive'
        ? {
            en: `Balanced momentum with Day #${dayNum} and Personal Day #${pDay}; reliable for steady work.`,
            hi: `तिथि अंक ${dayNum} व व्यक्तिगत दिन ${pDay} से संतुलित सहयोग; नियमित कार्यों के लिए अच्छा।`,
          }
        : status === 'avoid'
          ? {
              en: `Day #${dayNum} / Personal Day #${pDay} conflicts with your core numbers — postpone launches & agreements.`,
              hi: `तिथि अंक ${dayNum} / व्यक्तिगत दिन ${pDay} आपके मूल अंकों से प्रतिकूल — नया शुभारंभ व समझौते टालें।`,
            }
          : {
              en: `Neutral vibration (Day #${dayNum}, PD #${pDay}) — continue routine tasks.`,
              hi: `सामान्य ऊर्जा (तिथि ${dayNum}, दिन ${pDay}) — नियमित कार्य जारी रखें।`,
            };

    calendar.push({
      iso: step.iso,
      label,
      weekday: wdRule.name,
      dayNumber: dayNum,
      personalDay: pDay,
      score: rawScore,
      status,
      bestFor,
      reason,
    });
  }

  const bestWorkDates = [...calendar]
    .filter((d) => d.status === 'auspicious' || d.status === 'supportive')
    .sort((a, c) => c.score - a.score)
    .slice(0, 8);

  const avoidWorkDates = calendar.filter((d) => d.status === 'avoid').slice(0, 6);

  const byCategory = Object.fromEntries(
    WORK_CATEGORIES.map((cat) => [
      cat,
      calendar
        .filter((d) => d.status !== 'avoid' && d.bestFor.includes(cat))
        .sort((a, c) => c.score - a.score)
        .slice(0, 4),
    ]),
  ) as Record<WorkCategory, WorkDateItem[]>;

  // --- Monthly Guidance (Current + next 5 months) ---
  const months: MonthlyGuidanceItem[] = [];
  for (let offset = 0; offset < 6; offset++) {
    const rawM = asOf.month - 1 + offset;
    const yr = asOf.year + Math.floor(rawM / 12);
    const mo = (rawM % 12) + 1;
    const midDate: DateParts = { year: yr, month: mo, day: Math.min(15, dob.day) };
    const pyForMonth = personalYearOn(dob, midDate);
    const pm = personalMonth(pyForMonth, mo);
    const pmPlanet = PLANETS[NUMBER_PLANET[pm]];
    const theme = PERSONAL_YEAR_THEMES[pm];
    const relScore = 65 + relationScore(relationOf(b, pm)) * 16 + relationScore(relationOf(m, pm)) * 12;

    months.push({
      year: yr,
      month: mo,
      label: { en: `${MONTH_NAMES_EN[mo - 1]} ${yr}`, hi: `${MONTH_NAMES_HI[mo - 1]} ${yr}` },
      personalMonth: pm,
      planet: { en: pmPlanet.name, hi: pmPlanet.hindiName },
      theme: theme.title,
      career: theme.dos[0],
      finance: theme.dos[1] ?? theme.overview,
      wellbeing: theme.cautions[0],
      remedy: {
        en: `${pmPlanet.weekday}: ${pmPlanet.mantra.beej} (${pmPlanet.colours[0]} accent).`,
        hi: `${pmPlanet.weekdayHindi}: ${pmPlanet.mantra.beej} (${pmPlanet.colours[0]} रंग अनुकूल)।`,
      },
      score: Math.max(35, Math.min(96, relScore)),
    });
  }

  // --- Personal Year Guidance ---
  const pyTheme = PERSONAL_YEAR_THEMES[pyNow];
  const nextPyTheme = PERSONAL_YEAR_THEMES[nextPy];

  // --- Kua Vastu & Lucky Identifiers ---
  const kuaDirs = KUA_DIRECTIONS[k] ?? KUA_DIRECTIONS[2];
  const luckyIdentifiers = {
    luckySingleTotals: relations.friendly,
    luckyCompoundTotals: [15, 24, 33, 42, 51, 23, 32, 41, 19, 27, 45].filter((c) => relations.friendly.includes(reduceToSingle(c))),
    kuaGroup: kuaDirs.group,
    deskDirection: dirLabel(kuaDirs.favourable.success),
    healthDirection: dirLabel(kuaDirs.favourable.health),
    relationshipDirection: dirLabel(kuaDirs.favourable.relationships),
    avoidDirection: dirLabel(kuaDirs.unfavourable.totalLoss),
  };

  // --- Family Compatibility Sync ---
  const familySync: FamilyCompatibilityItem[] = otherMembers
    .filter((o) => o.id !== member.id)
    .map((o) => {
      const oDob = parseDate(o.dob);
      const oChart = analyseDob({ dob: o.dob, gender: o.gender }, { asOf, yearsAhead: 1 });
      const om = oChart.moolank.value;
      const ob = oChart.bhagyank.value;
      const harmony = Math.round((mutualHarmony(m, om) * 0.45 + mutualHarmony(b, ob) * 0.55));
      return {
        memberId: o.id,
        name: o.fullName,
        relation: o.relation ?? 'family',
        moolank: om,
        bhagyank: ob,
        harmony,
        summary: harmony >= 75
          ? { en: 'Highly supportive for joint decisions & household harmony.', hi: 'संयुक्त निर्णय और पारिवारिक सामंजस्य के लिए अत्यंत शुभ।' }
          : harmony >= 50
            ? { en: 'Balanced energy — clear communication strengthens alignment.', hi: 'संतुलित तालमेल — स्पष्ट संवाद से सहयोग और बढ़ेगा।' }
            : { en: 'Different rhythms — plan major joint launches on shared friendly dates.', hi: 'भिन्न ऊर्जा — बड़े संयुक्त कार्य साझा शुभ तिथियों पर करें।' },
      };
    });

  const asOfIso = toIso(asOf);
  const numerologyCalendar = buildAnnualCalendar(member, asOf, 365);
  const manifestationGuide = buildManifestationGuide(member, m, b, k, asOfIso, numerologyCalendar.days);
  const reminders = buildAutomatedReminders(member, dob, m, b, asOf, numerologyCalendar.days);
  const assistantBrief = runRulesAgent({
    member,
    asOfIso,
    moolank: m,
    bhagyank: b,
    kua: k,
    personalYear: pyNow,
    personalMonth: pmNow,
    missingNumbers: chart.loShu.missing,
    calendarDays: numerologyCalendar.days,
    manifestation: manifestationGuide,
    familySync,
    missingRemedies,
    query: 'daily brief',
  });

  return {
    asOf: asOfIso,
    member: {
      id: member.id,
      name: member.fullName,
      dob: chart.dob.iso,
      age: chart.age,
      moolank: m,
      moolankPlanet: { en: mPlanet.name, hi: mPlanet.hindiName },
      bhagyank: b,
      bhagyankPlanet: { en: bPlanet.name, hi: bPlanet.hindiName },
      kua: k,
      loShuMissing: chart.loShu.missing,
    },
    helpAndTips: {
      todayVibration: pdNow,
      todayTip: DAILY_FOCUS_BY_NUMBER[pdNow],
      friendlyNumbers: relations.friendly,
      neutralNumbers: relations.neutral,
      avoidNumbers: relations.enemy,
      luckyColours: [...new Set([...mPlanet.colours, ...bPlanet.colours])].slice(0, 5),
      bestWeekdays,
      mantra: {
        beej: bPlanet.mantra.beej,
        deity: bPlanet.deity,
        daan: bPlanet.daan,
        fastingDay: { en: bPlanet.weekday, hi: bPlanet.weekdayHindi },
      },
      missingRemedies,
      dailyFocusByNumber: DAILY_FOCUS_BY_NUMBER,
    },
    workStartPlanner: {
      bestDates: bestWorkDates,
      avoidDates: avoidWorkDates,
      byCategory,
      calendar30: calendar.slice(0, 30),
    },
    monthlyGuidance: {
      current: months[0],
      upcoming: months,
    },
    personalYearGuidance: {
      personalYear: pyNow,
      universalYear: universalYear(asOf.year),
      period: personalYearPeriod(dob, pyStartYear),
      planet: { en: PLANETS[NUMBER_PLANET[pyNow]].name, hi: PLANETS[NUMBER_PLANET[pyNow]].hindiName },
      title: pyTheme.title,
      overview: pyTheme.overview,
      dos: pyTheme.dos,
      cautions: pyTheme.cautions,
      nextYear: {
        personalYear: nextPy,
        period: nextPyPeriod,
        title: nextPyTheme.title,
      },
      cycle9: chart.personalCycles.timeline.slice(0, 9).map((t) => ({
        year: t.year,
        label: t.label,
        personalYear: t.personalYear,
        theme: PERSONAL_YEAR_THEMES[t.personalYear].title,
      })),
    },
    luckyIdentifiers,
    familySync,
    numerologyCalendar,
    manifestationGuide,
    reminders,
    assistantBrief,
  };
}

export type MemberAnnualGuidance = ReturnType<typeof buildMemberAnnualGuidance>;

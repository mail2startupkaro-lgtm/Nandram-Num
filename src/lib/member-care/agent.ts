/**
 * Automated Rules-Based Agent Model for Member Annual Numerology Care:
 *   1. Full 365-day Individual Numerology Calendar (Good / Moderate / Bad days)
 *   2. Best Work Start & Muhurta Timing Engine
 *   3. Automated Manifestation Guide & Daily Rituals
 *   4. Smart Action Reminders (Good/Bad alerts, Remedies, Cycle Transitions)
 *   5. Rules-Based Personal Numerologist Assistant (instant query resolution)
 */
import {
  analyseDob,
  combinedRelations,
  parseDate,
  personalDay,
  personalMonth,
  personalYearOn,
  reduceToSingle,
  relationOf,
  relationScore,
  todayIST,
  toIso,
  type DateParts,
  type Gender,
} from '@/lib/numerology';
import { NUMBER_PLANET, PLANETS } from '@/lib/numerology/data/planets';
import { KUA_DIRECTIONS } from '@/lib/numerology/data/tables';
import { WORK_CATEGORIES, WORK_CATEGORY_LABELS, type WorkCategory } from './constants';

export interface BiText {
  en: string;
  hi: string;
}

export interface MemberProfileLite {
  id: string;
  fullName: string;
  dob: string;
  gender: Gender;
  relation?: string;
}

export type DayRating = 'good' | 'moderate' | 'bad';

export interface CalendarDay {
  iso: string;
  year: number;
  month: number;
  day: number;
  weekday: number;
  weekdayLabel: BiText;
  dateLabel: BiText;
  dayNumber: number;
  personalMonth: number;
  personalDay: number;
  personalYear: number;
  score: number;
  rating: DayRating;
  isPowerDay: boolean;
  bestFor: WorkCategory[];
  luckyTime: BiText;
  luckyColour: BiText;
  headline: BiText;
  goodFor: BiText;
  caution: BiText;
  remedy: BiText;
}

export interface AnnualCalendarResult {
  startIso: string;
  endIso: string;
  days: CalendarDay[];
  summary: {
    goodDays: number;
    moderateDays: number;
    badDays: number;
    powerDays: number;
  };
}

export interface ManifestationGuide {
  archetype: BiText;
  affirmation: BiText;
  peakWindow: BiText;
  facingDirection: BiText;
  scriptingMethod: BiText;
  inkColour: BiText;
  mantraProtocol: {
    beej: string;
    recommendedCount: number;
    deity: string;
    note: BiText;
  };
  dailySteps: { title: BiText; detail: BiText }[];
  peakDates: { iso: string; label: BiText; weekday: BiText; score: number; reason: BiText }[];
}

export interface AutomatedReminder {
  id: string;
  kind: 'today' | 'work_start' | 'caution' | 'remedy' | 'manifestation' | 'cycle';
  priority: 'high' | 'medium' | 'low';
  dateIso: string;
  dateLabel: BiText;
  title: BiText;
  message: BiText;
}

export interface AssistantActionDate {
  iso: string;
  label: BiText;
  rating: DayRating;
  score: number;
  note: BiText;
}

export interface AssistantResponse {
  intent: string;
  verdictBadge: BiText;
  verdictTone: 'good' | 'gold' | 'warn' | 'bad';
  headline: BiText;
  answer: BiText;
  actionSteps: BiText[];
  dates: AssistantActionDate[];
  remedy: BiText;
  affirmation: BiText;
  followUps: BiText[];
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
const SHORT_MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CATEGORY_NUMBERS: Record<WorkCategory, number[]> = {
  business: [1, 5, 6, 3],
  job: [1, 3, 5, 8],
  finance: [6, 5, 8, 1],
  property: [4, 6, 8, 9],
  agreement: [5, 3, 6, 2],
  travel: [5, 1, 3, 7],
};

const LUCKY_WINDOWS: Record<number, BiText> = {
  1: { en: '6:30 AM – 8:30 AM (Sunrise Solar Hour)', hi: 'सुबह 6:30 – 8:30 (सूर्योदय अमृत वेला)' },
  2: { en: '7:00 AM – 9:00 AM & 6:30 PM – 8:00 PM', hi: 'सुबह 7:00 – 9:00 एवं सायं 6:30 – 8:00' },
  3: { en: '9:00 AM – 11:15 AM (Jupiter Wisdom Hour)', hi: 'सुबह 9:00 – 11:15 (गुरु शुभ वेला)' },
  4: { en: '11:00 AM – 1:00 PM (Structured Focus Window)', hi: 'दोपहर 11:00 – 1:00 (नियोजित कार्य वेला)' },
  5: { en: '10:00 AM – 12:30 PM (Mercury Communication Peak)', hi: 'सुबह 10:00 – 12:30 (बुध संवाद वेला)' },
  6: { en: '8:30 AM – 11:00 AM & 4:30 PM – 6:30 PM', hi: 'सुबह 8:30 – 11:00 एवं सायं 4:30 – 6:30' },
  7: { en: '6:00 AM – 8:00 AM (Quiet Intuition Window)', hi: 'सुबह 6:00 – 8:00 (ध्यान एवं अंतर्ज्ञान वेला)' },
  8: { en: '2:00 PM – 4:30 PM (Disciplined Execution Hour)', hi: 'दोपहर 2:00 – 4:30 (कर्म व अनुशासन वेला)' },
  9: { en: '8:00 AM – 10:15 AM (High-Energy Action Window)', hi: 'सुबह 8:00 – 10:15 (मंगल ऊर्जा वेला)' },
};

const QUICK_REMEDY_BY_NUM: Record<number, BiText> = {
  1: { en: 'Offer morning water to Sun & wear warm gold/cream.', hi: 'सुबह सूर्य को जल दें व हल्का सुनहरा/क्रीम रंग पहनें।' },
  2: { en: 'Drink water calmly from a silver/clean glass; avoid arguments.', hi: 'शांत मन से जल पिएँ व अनावश्यक वाद-विवाद से बचें।' },
  3: { en: 'Apply a tiny turmeric/kesar dot & start tasks with gratitude.', hi: 'हल्दी/केसर का तिलक लगाएँ व आभार के साथ कार्य शुरू करें।' },
  4: { en: 'Declutter your desk for 5 minutes before opening important work.', hi: 'जरूरी काम से पहले 5 मिनट अपनी मेज़ व्यवस्थित करें।' },
  5: { en: 'Wear green/white accent & speak gently before signing/pitching.', hi: 'हरा/सफ़ेद रंग धारण करें व मधुर संवाद से बात शुरू करें।' },
  6: { en: 'Keep perfume/clean fresh attire; light ghee diya in the evening.', hi: 'स्वच्छ वस्त्र व सुगंध प्रयोग करें; सायं घी का दीपक जलाएँ।' },
  7: { en: 'Meditate 7 minutes silently before checking messages or markets.', hi: 'संदेश देखने से पहले 7 मिनट मौन ध्यान करें।' },
  8: { en: 'Offer kindness to staff/seniors & double-check every figure twice.', hi: 'सहयोगियों के प्रति विनम्र रहें व हर हिसाब दो बार जाँचें।' },
  9: { en: 'Take 15 brisk steps/walk outdoors and finish one overdue task.', hi: 'सुबह तेज़ टहलें और एक लंबित कार्य आज ही पूर्ण करें।' },
};

const MANIFEST_ARCHETYPES: Record<number, { archetype: BiText; affirm: BiText; method: BiText; count: number }> = {
  1: {
    archetype: { en: 'Solar Pioneer & Leader', hi: 'सूर्य तेजस्वी नेतृत्व साधक' },
    affirm: { en: '“I step forward with clarity, courage, and magnetic authority; right opportunities align effortlessly with me.”', hi: '“मैं स्पष्टता, आत्मविश्वास और सकारात्मक नेतृत्व के साथ आगे बढ़ता/बढ़ती हूँ; श्रेष्ठ अवसर स्वयं मेरे पास आते हैं।”' },
    method: { en: '1-1-1 Sunrise Intention Method (write goal 11 times in Red/Gold ink)', hi: '1-1-1 सूर्योदय संकल्प विधि (लाल/सुनहरी स्याही से लक्ष्य 11 बार लिखें)' },
    count: 19,
  },
  2: {
    archetype: { en: 'Lunar Intuitive Magnet', hi: 'चंद्र अंतर्ज्ञानी आकर्षण साधक' },
    affirm: { en: '“Peace flows within me and attracts harmonious partnerships, supportive people, and steady prosperity.”', hi: '“मेरे भीतर गहरी शांति है, जो शुभ सहयोग, प्रेमपूर्ण संबंध और स्थिर समृद्धि को आकर्षित करती है।”' },
    method: { en: 'Night Water Charging & 27-count Mirror Affirmation in Silver/White light', hi: 'रात्रि जल-संकल्प एवं 27 बार शांत मनन विधि' },
    count: 27,
  },
  3: {
    archetype: { en: 'Jupiter Creative Manifestor', hi: 'गुरु ज्ञान व विस्तार साधक' },
    affirm: { en: '“My voice, wisdom, and creative work expand abundantly, bringing recognition, joy, and ethical wealth.”', hi: '“मेरी वाणी, ज्ञान और रचनात्मक कार्य निरंतर विस्तार पाते हैं और सम्मान व समृद्धि लाते हैं।”' },
    method: { en: '3-6-9 Scripting in Yellow/Saffron notebook before 11 AM', hi: '3-6-9 पीले/केसरिया पृष्ठ पर लेखन विधि (सुबह 11 बजे से पहले)' },
    count: 21,
  },
  4: {
    archetype: { en: 'Structured Master Builder', hi: 'व्यवस्थित कर्म-निर्माता साधक' },
    affirm: { en: '“Every disciplined action I take today builds lasting stability, security, and tangible success.”', hi: '“मेरा आज का हर अनुशासित कदम स्थायी सफलता, सुरक्षा और ठोस परिणाम निर्मित करता है।”' },
    method: { en: '4×4 Daily Blueprint Checklist + Grounding Gratitude Log', hi: '4×4 दैनिक कार्य-संरचना एवं आभार डायरी विधि' },
    count: 22,
  },
  5: {
    archetype: { en: 'Mercury Swift Attractor', hi: 'बुध गतिशील अवसर साधक' },
    affirm: { en: '“My mind is sharp, adaptable, and open to auspicious breakthroughs, travel, and thriving clients.”', hi: '“मेरा मन स्पष्ट और सक्रिय है; नए अवसर, शुभ संवाद और उन्नति सहजता से मेरे जीवन में आते हैं।”' },
    method: { en: '5×5 Green-Ink Scripting Protocol at 10 AM Wednesday/Daily', hi: '5×5 हरी स्याही संकल्प लेखन विधि' },
    count: 23,
  },
  6: {
    archetype: { en: 'Venus Abundance & Harmony Keeper', hi: 'शुक्र ऐश्वर्य व सामंजस्य साधक' },
    affirm: { en: '“Abundance, beauty, loyal relationships, and grace multiply effortlessly in my home and work.”', hi: '“मेरे घर और कार्यक्षेत्र में समृद्धि, प्रेम, विश्वास और सुख-शांति निरंतर बढ़ती जा रही है।”' },
    method: { en: '6-6 Abundance Jar + Evening Diya Gratitude Ritual', hi: '6-6 समृद्धि संकल्प एवं संध्या दीप आभार विधि' },
    count: 24,
  },
  7: {
    archetype: { en: 'Mystic Seer & Strategist', hi: 'केतु गहन चिंतन व अंतर्दृष्टि साधक' },
    affirm: { en: '“Silent wisdom guides my choices; the right mentors, hidden answers, and peaceful wealth reveal themselves to me.”', hi: '“मेरी अंतरात्मा मुझे सटीक राह दिखाती है; सही मार्गदर्शन और शांत समृद्धि सहज प्राप्त होती है।”' },
    method: { en: '7-Minute Morning Silence + One-Sentence Precision Journaling', hi: '7-मिनट प्रातः मौन ध्यान एवं सटीक संकल्प लेखन' },
    count: 25,
  },
  8: {
    archetype: { en: 'Saturn Karmic Wealth Executor', hi: 'शनि कर्मफल व अधिकार साधक' },
    affirm: { en: '“I act with integrity, patience, and power; the universe rewards my steady karma with authority and abundance.”', hi: '“मैं धैर्य, सत्यनिष्ठा और दृढ़ कर्म के साथ आगे बढ़ता/बढ़ती हूँ और स्थायी समृद्धि प्राप्त करता/करती हूँ।”' },
    method: { en: 'Evening Karma Review + 8-Line Weekly Victory Declaration', hi: 'संध्या कर्म-समीक्षा एवं 8-पंक्ति लक्ष्य उद्घोषणा' },
    count: 26,
  },
  9: {
    archetype: { en: 'Mars Bold Transformer', hi: 'मंगल साहस व पूर्णता साधक' },
    affirm: { en: '“I release every past barrier with compassion and move boldly toward high impact, vitality, and success.”', hi: '“मैं पुरानी बाधाओं को सहजता से छोड़कर साहस, ऊर्जा और सफलता की ओर कदम बढ़ाता/बढ़ाती हूँ।”' },
    method: { en: '9-Breath Energy Reset + Bold Morning Action Commitment', hi: '9-श्वास ऊर्जा संचयन एवं प्रातः संकल्प' },
    count: 27,
  },
};

export const addDaysParts = (p: DateParts, offset: number): { date: DateParts; iso: string; weekday: number } => {
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day + offset));
  const date = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
  return { date, iso: toIso(date), weekday: d.getUTCDay() };
};

/** Evaluates any single calendar date against the member's Moolank, Bhagyank, Personal Year/Month/Day & weekday ruler. */
export function evaluateDateForMember(
  dob: DateParts,
  moolank: number,
  bhagyank: number,
  friendly: number[],
  enemy: number[],
  dateParts: DateParts,
  weekday: number,
): CalendarDay {
  const py = personalYearOn(dob, dateParts);
  const pm = personalMonth(py, dateParts.month);
  const pDay = personalDay(pm, dateParts.day);
  const dayNum = reduceToSingle(dateParts.day);
  const wdRule = WEEKDAY_RULER[weekday];

  const baseScore = 54
    + relationScore(relationOf(bhagyank, dayNum)) * 12
    + relationScore(relationOf(moolank, dayNum)) * 10
    + relationScore(relationOf(bhagyank, pDay)) * 10
    + relationScore(relationOf(moolank, wdRule.number)) * 7
    + (friendly.includes(dayNum) ? 6 : 0)
    + (friendly.includes(pDay) ? 6 : 0);

  const enemyClash = (enemy.includes(dayNum) && enemy.includes(pDay))
    || (enemy.includes(dayNum) && enemy.includes(wdRule.number));
  const score = Math.max(15, Math.min(98, Math.round(baseScore - (enemyClash ? 12 : 0))));

  const rating: DayRating = score >= 74 ? 'good' : score >= 52 ? 'moderate' : 'bad';
  const isPowerDay = score >= 84;

  const bestFor = WORK_CATEGORIES.filter((cat) => {
    const nums = CATEGORY_NUMBERS[cat];
    return !enemy.includes(dayNum) && (nums.includes(dayNum) || nums.includes(pDay));
  });

  const pdPlanet = PLANETS[NUMBER_PLANET[pDay]];
  const bPlanet = PLANETS[NUMBER_PLANET[bhagyank]];
  const clrEn = (pdPlanet.colours[0] ?? bPlanet.colours[0] ?? 'White');
  const luckyColour: BiText = {
    en: `${clrEn} / ${bPlanet.colours[0] ?? 'Cream'}`,
    hi: `${clrEn} / ${bPlanet.colours[0] ?? 'क्रीम'}`,
  };
  const luckyTime = LUCKY_WINDOWS[pDay] ?? LUCKY_WINDOWS[1];

  const iso = toIso(dateParts);
  const dateLabel: BiText = {
    en: `${dateParts.day} ${MONTH_NAMES_EN[dateParts.month - 1]} ${dateParts.year}`,
    hi: `${dateParts.day} ${MONTH_NAMES_HI[dateParts.month - 1]} ${dateParts.year}`,
  };

  const headline: BiText = isPowerDay
    ? {
        en: `Power Day (${score}%) — Day #${dayNum} & Personal Day #${pDay} strongly boost Moolank ${moolank} & Bhagyank ${bhagyank}`,
        hi: `महाशुभ दिन (${score}%) — तिथि ${dayNum} व व्यक्तिगत दिन ${pDay} मूलांक ${moolank} और भाग्यांक ${bhagyank} के पूर्ण अनुकूल`,
      }
    : rating === 'good'
      ? {
          en: `Good Day (${score}%) — supportive flow for launches, meetings & decisions (${wdRule.name.en})`,
          hi: `शुभ दिन (${score}%) — नए कार्य, बैठक व महत्वपूर्ण निर्णयों के लिए उत्तम (${wdRule.name.hi})`,
        }
      : rating === 'moderate'
        ? {
            en: `Balanced Day (${score}%) — steady routine, follow-ups & preparation (${wdRule.name.en})`,
            hi: `सामान्य दिन (${score}%) — नियमित कार्य, समीक्षा और तैयारी के लिए उपयुक्त (${wdRule.name.hi})`,
          }
        : {
            en: `Caution / Avoid Day (${score}%) — Day #${dayNum} or Personal Day #${pDay} conflicts with your core chart`,
            hi: `सावधानी दिवस (${score}%) — तिथि ${dayNum} या व्यक्तिगत दिन ${pDay} आपके मूल अंकों से प्रतिकूल`,
          };

  const catNamesEn = bestFor.map((c) => WORK_CATEGORY_LABELS[c].en.split(' / ')[0]).join(', ');
  const catNamesHi = bestFor.map((c) => WORK_CATEGORY_LABELS[c].hi.split(' / ')[0]).join(', ');

  const goodFor: BiText = rating === 'bad'
    ? {
        en: 'Routine admin, desk organisation, quiet study, clearing old backlog & mantra.',
        hi: 'सामान्य कागज़ी कार्य, फाइल व्यवस्था, शांत स्वाध्याय और मंत्र जप।',
      }
    : bestFor.length > 0
      ? {
          en: `Best to start: ${catNamesEn}. Important outreach & high-visibility work favour you.`,
          hi: `शुभारंभ हेतु उत्तम: ${catNamesHi}। महत्वपूर्ण संवाद व मुख्य कार्य करें।`,
        }
      : {
          en: 'Good for planning, client care, team sync, creative drafting & personal reflection.',
          hi: 'योजना बनाने, ग्राहक सेवा, टीम समन्वय और शांत चिंतन के लिए अच्छा दिन।',
        };

  const caution: BiText = rating === 'bad'
    ? {
        en: 'Postpone new business launches, legal contracts, big loans, property registry or heated talks.',
        hi: 'नए व्यापार का शुभारंभ, अनुबंध हस्ताक्षर, बड़ा निवेश, संपत्ति कार्य व विवाद आज टालें।',
      }
    : enemy.includes(dayNum)
      ? {
          en: 'Double-check numbers before committing funds; do not rush impulsive replies.',
          hi: 'पैसे या वादे से पहले दो बार जाँच करें; जल्दबाज़ी में प्रतिक्रिया न दें।',
        }
      : {
          en: 'Avoid scattering focus across too many tasks; stick to your key priority.',
          hi: 'एक साथ बहुत काम फैलाने से बचें; मुख्य लक्ष्य पर केंद्रित रहें।',
        };

  return {
    iso,
    year: dateParts.year,
    month: dateParts.month,
    day: dateParts.day,
    weekday,
    weekdayLabel: wdRule.name,
    dateLabel,
    dayNumber: dayNum,
    personalMonth: pm,
    personalDay: pDay,
    personalYear: py,
    score,
    rating,
    isPowerDay,
    bestFor,
    luckyTime,
    luckyColour,
    headline,
    goodFor,
    caution,
    remedy: QUICK_REMEDY_BY_NUM[pDay] ?? QUICK_REMEDY_BY_NUM[1],
  };
}

/** Builds a full 12-month (365-day) personal numerology calendar starting on the 1st of `asOf`'s month. */
export function buildAnnualCalendar(member: MemberProfileLite, asOfInput?: DateParts | string, totalDays = 365): AnnualCalendarResult {
  const asOf = asOfInput ? parseDate(asOfInput) : todayIST();
  const dob = parseDate(member.dob);
  const chart = analyseDob({ dob: member.dob, gender: member.gender }, { asOf, yearsAhead: 2 });
  const m = chart.moolank.value;
  const b = chart.bhagyank.value;
  const { friendly, enemy } = combinedRelations([m, b]);

  const monthStart: DateParts = { year: asOf.year, month: asOf.month, day: 1 };
  const days: CalendarDay[] = [];
  let goodDays = 0;
  let moderateDays = 0;
  let badDays = 0;
  let powerDays = 0;

  for (let i = 0; i < totalDays; i++) {
    const step = addDaysParts(monthStart, i);
    const evalDay = evaluateDateForMember(dob, m, b, friendly, enemy, step.date, step.weekday);
    if (evalDay.rating === 'good') goodDays++;
    else if (evalDay.rating === 'moderate') moderateDays++;
    else badDays++;
    if (evalDay.isPowerDay) powerDays++;
    days.push(evalDay);
  }

  return {
    startIso: days[0]?.iso ?? toIso(monthStart),
    endIso: days[days.length - 1]?.iso ?? toIso(monthStart),
    days,
    summary: { goodDays, moderateDays, badDays, powerDays },
  };
}

export function buildManifestationGuide(
  member: MemberProfileLite,
  moolank: number,
  bhagyank: number,
  kua: number,
  asOfIso: string,
  calendarDays: CalendarDay[],
): ManifestationGuide {
  const arch = MANIFEST_ARCHETYPES[bhagyank] ?? MANIFEST_ARCHETYPES[1];
  const mArch = MANIFEST_ARCHETYPES[moolank] ?? MANIFEST_ARCHETYPES[1];
  const bPlanet = PLANETS[NUMBER_PLANET[bhagyank]];
  const mPlanet = PLANETS[NUMBER_PLANET[moolank]];
  const kuaDirs = KUA_DIRECTIONS[kua] ?? KUA_DIRECTIONS[2];
  const inkEn = bPlanet.colours[0] || mPlanet.colours[0] || 'Blue/Gold';

  const upcomingGood = calendarDays
    .filter((d) => d.iso >= asOfIso && d.rating === 'good')
    .sort((a, b2) => b2.score - a.score)
    .slice(0, 4)
    .map((d) => ({
      iso: d.iso,
      label: d.dateLabel,
      weekday: d.weekdayLabel,
      score: d.score,
      reason: d.headline,
    }));

  return {
    archetype: {
      en: `${arch.archetype.en} (Conductor ${bhagyank}) · ${mArch.archetype.en} (Driver ${moolank})`,
      hi: `${arch.archetype.hi} (भाग्यांक ${bhagyank}) · ${mArch.archetype.hi} (मूलांक ${moolank})`,
    },
    affirmation: arch.affirm,
    peakWindow: LUCKY_WINDOWS[bhagyank] ?? LUCKY_WINDOWS[1],
    facingDirection: {
      en: `${kuaDirs.favourable.success} (Kua #${kua} Sheng Chi wealth & success direction)`,
      hi: `${kuaDirs.favourable.success} (कुआ #${kua} धन एवं सफलता दिशा)`,
    },
    scriptingMethod: arch.method,
    inkColour: {
      en: `${inkEn} or Royal Blue pen on clean unruled paper`,
      hi: `बिना लाइन वाले साफ़ कागज़ पर ${inkEn} या रॉयल ब्लू पेन`,
    },
    mantraProtocol: {
      beej: bPlanet.mantra.beej,
      recommendedCount: arch.count,
      deity: bPlanet.deity,
      note: {
        en: `Chant slowly ${arch.count} times facing ${kuaDirs.favourable.success} after lighting a diya or taking 3 deep breaths.`,
        hi: `दीपक जलाकर या 3 गहरी साँस लेकर ${kuaDirs.favourable.success} दिशा की ओर मुख कर ${arch.count} बार शांत जप करें।`,
      },
    },
    dailySteps: [
      {
        title: { en: '1. Morning Alignment (3 Mins)', hi: '1. प्रातः ऊर्जा संरेखण (3 मिनट)' },
        detail: {
          en: `Read your personal affirmation aloud once facing ${kuaDirs.favourable.success} during ${LUCKY_WINDOWS[bhagyank].en}.`,
          hi: `${LUCKY_WINDOWS[bhagyank].hi} के दौरान ${kuaDirs.favourable.success} दिशा की ओर मुख कर अपना संकल्प स्पष्ट बोलें।`,
        },
      },
      {
        title: { en: '2. Written Scripting & Visualisation (5 Mins)', hi: '2. लिखित संकल्प एवं ध्यान (5 मिनट)' },
        detail: {
          en: `Write one concrete goal in present tense using ${inkEn} / Blue ink, visualising completion with calm gratitude.`,
          hi: `एक स्पष्ट लक्ष्य वर्तमान काल में लिखें और उसके पूर्ण होने का शांत आभार मन में अनुभव करें।`,
        },
      },
      {
        title: { en: '3. Night Water & Gratitude Closure (3 Mins)', hi: '3. रात्रि जल-संकल्प एवं आभार (3 मिनट)' },
        detail: {
          en: `Before sleep, drink a sip of water holding the intention of tomorrow's Personal Day energy and thank ${bPlanet.deity}.`,
          hi: `सोने से पहले जल ग्रहण करते समय अगले दिन के शुभ फल का आभार प्रकट करें और ${bPlanet.deity} को नमन करें।`,
        },
      },
    ],
    peakDates: upcomingGood,
  };
}

export function buildAutomatedReminders(
  member: MemberProfileLite,
  dob: DateParts,
  moolank: number,
  bhagyank: number,
  asOf: DateParts,
  calendarDays: CalendarDay[],
): AutomatedReminder[] {
  const asOfIso = toIso(asOf);
  const upcoming = calendarDays.filter((d) => d.iso >= asOfIso);
  const todayDay = upcoming[0];
  const reminders: AutomatedReminder[] = [];

  if (todayDay) {
    reminders.push({
      id: `today-${todayDay.iso}`,
      kind: 'today',
      priority: todayDay.rating === 'bad' ? 'high' : 'medium',
      dateIso: todayDay.iso,
      dateLabel: todayDay.dateLabel,
      title: todayDay.rating === 'good'
        ? { en: `Today is a Good Day (${todayDay.score}%)`, hi: `आज का दिन शुभ है (${todayDay.score}%)` }
        : todayDay.rating === 'bad'
          ? { en: `Today is a Caution Day (${todayDay.score}%)`, hi: `आज सावधानी का दिन है (${todayDay.score}%)` }
          : { en: `Today's Vibration: Balanced (${todayDay.score}%)`, hi: `आज की ऊर्जा: संतुलित (${todayDay.score}%)` },
      message: todayDay.rating === 'bad' ? todayDay.caution : todayDay.goodFor,
    });
  }

  const nextBestStart = upcoming.find((d) => d.iso > asOfIso && d.rating === 'good' && d.bestFor.length > 0);
  if (nextBestStart) {
    reminders.push({
      id: `work-${nextBestStart.iso}`,
      kind: 'work_start',
      priority: 'high',
      dateIso: nextBestStart.iso,
      dateLabel: nextBestStart.dateLabel,
      title: {
        en: `Upcoming Best Day to Start Work (${nextBestStart.score}%)`,
        hi: `कार्य शुभारंभ के लिए आगामी श्रेष्ठ तिथि (${nextBestStart.score}%)`,
      },
      message: {
        en: `${nextBestStart.dateLabel.en} (${nextBestStart.weekdayLabel.en}, ${nextBestStart.luckyTime.en}) — ${nextBestStart.goodFor.en}`,
        hi: `${nextBestStart.dateLabel.hi} (${nextBestStart.weekdayLabel.hi}, ${nextBestStart.luckyTime.hi}) — ${nextBestStart.goodFor.hi}`,
      },
    });
  }

  const nextBad = upcoming.slice(1, 21).find((d) => d.rating === 'bad');
  if (nextBad) {
    reminders.push({
      id: `caution-${nextBad.iso}`,
      kind: 'caution',
      priority: 'high',
      dateIso: nextBad.iso,
      dateLabel: nextBad.dateLabel,
      title: {
        en: `Upcoming Caution / Bad Day Alert (${nextBad.dateLabel.en})`,
        hi: `आगामी सावधानी दिवस चेतावनी (${nextBad.dateLabel.hi})`,
      },
      message: nextBad.caution,
    });
  }

  const bPlanet = PLANETS[NUMBER_PLANET[bhagyank]];
  const nextRemedyWeekday = upcoming.slice(0, 7).find((d) => d.weekdayLabel.en.toLowerCase() === bPlanet.fastingDay.toLowerCase());
  if (nextRemedyWeekday) {
    reminders.push({
      id: `remedy-${nextRemedyWeekday.iso}`,
      kind: 'remedy',
      priority: 'medium',
      dateIso: nextRemedyWeekday.iso,
      dateLabel: nextRemedyWeekday.dateLabel,
      title: {
        en: `Weekly Planet Remedy Day (${nextRemedyWeekday.weekdayLabel.en})`,
        hi: `साप्ताहिक ग्रह उपाय दिवस (${nextRemedyWeekday.weekdayLabel.hi})`,
      },
      message: {
        en: `Wear ${bPlanet.colours[0]}, chant ${bPlanet.mantra.beej}, or donate ${bPlanet.daan[0]} for Conductor #${bhagyank} strength.`,
        hi: `भाग्यांक ${bhagyank} बल हेतु ${bPlanet.colours[0]} रंग पहनें, "${bPlanet.mantra.beej}" जपें या ${bPlanet.daan[0]} दान करें।`,
      },
    });
  }

  const nextPower = upcoming.slice(1, 45).find((d) => d.isPowerDay) ?? upcoming.slice(1, 30).find((d) => d.rating === 'good');
  if (nextPower) {
    reminders.push({
      id: `manifest-${nextPower.iso}`,
      kind: 'manifestation',
      priority: 'medium',
      dateIso: nextPower.iso,
      dateLabel: nextPower.dateLabel,
      title: {
        en: `Peak Manifestation Window (${nextPower.dateLabel.en})`,
        hi: `उच्च संकल्प / मेनिफेस्टेशन तिथि (${nextPower.dateLabel.hi})`,
      },
      message: {
        en: `High alignment day (${nextPower.score}%) — ideal for written intention scripting & launching key goals during ${nextPower.luckyTime.en}.`,
        hi: `उच्च अनुकूलता (${nextPower.score}%) — अपने मुख्य लक्ष्य लिखने और संकल्प सिद्ध करने के लिए श्रेष्ठ दिन (${nextPower.luckyTime.hi})।`,
      },
    });
  }

  // Next month transition
  const nextMoYear = asOf.month === 12 ? asOf.year + 1 : asOf.year;
  const nextMo = asOf.month === 12 ? 1 : asOf.month + 1;
  const nextMoDate: DateParts = { year: nextMoYear, month: nextMo, day: 1 };
  const nextPyForMo = personalYearOn(dob, nextMoDate);
  const nextPm = personalMonth(nextPyForMo, nextMo);
  reminders.push({
    id: `cycle-mo-${nextMoYear}-${nextMo}`,
    kind: 'cycle',
    priority: 'low',
    dateIso: toIso(nextMoDate),
    dateLabel: { en: `1 ${MONTH_NAMES_EN[nextMo - 1]} ${nextMoYear}`, hi: `1 ${MONTH_NAMES_HI[nextMo - 1]} ${nextMoYear}` },
    title: {
      en: `Next Month Transition: Personal Month #${nextPm}`,
      hi: `आगामी माह परिवर्तन: व्यक्तिगत माह #${nextPm}`,
    },
    message: {
      en: `Your monthly vibration shifts into Personal Month #${nextPm} (${PLANETS[NUMBER_PLANET[nextPm]].name}) for ${member.fullName.split(' ')[0]}.`,
      hi: `नए माह में आपकी ऊर्जा व्यक्तिगत माह #${nextPm} (${PLANETS[NUMBER_PLANET[nextPm]].hindiName}) में प्रवेश करेगी।`,
    },
  });

  return reminders;
}

// ───────────────────────── Rules-Based Personal Numerologist Assistant ─────────────────────────

function parseDateFromQuery(query: string, asOfIso: string): DateParts | null {
  const q = query.trim().toLowerCase();
  const base = parseDate(asOfIso);
  if (/\b(today|aaj|आज)\b/.test(q)) return base;
  if (/\b(tomorrow|kal|कल)\b/.test(q)) return addDaysParts(base, 1).date;
  if (/\bday after tomorrow|parso|परसों\b/.test(q)) return addDaysParts(base, 2).date;

  // YYYY-MM-DD
  const isoM = /\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/.exec(q);
  if (isoM) {
    const y = Number(isoM[1]), m = Number(isoM[2]), d = Number(isoM[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) return { year: y, month: m, day: d };
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyM = /\b(\d{1,2})[-/](\d{1,2})[-/](20\d{2})\b/.exec(q);
  if (dmyM) {
    const d = Number(dmyM[1]), m = Number(dmyM[2]), y = Number(dmyM[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) return { year: y, month: m, day: d };
  }

  // "15 Dec" or "Dec 15" or "15 December 2026"
  const monthNames = MONTH_NAMES_EN.map((x) => x.toLowerCase());
  const shortNames = SHORT_MONTHS_EN.map((x) => x.toLowerCase());
  const textM = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${[...monthNames, ...shortNames].join('|')})(?:\\s+(20\\d{2}))?\\b`).exec(q)
    ?? new RegExp(`\\b(${[...monthNames, ...shortNames].join('|')})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b`).exec(q);
  if (textM) {
    const firstIsNum = /^\d+$/.test(textM[1]);
    const day = Number(firstIsNum ? textM[1] : textM[2]);
    const monStr = firstIsNum ? textM[2] : textM[1];
    const yr = Number(textM[3] || base.year);
    const idxFull = monthNames.indexOf(monStr);
    const idxShort = shortNames.indexOf(monStr);
    const m = (idxFull >= 0 ? idxFull : idxShort) + 1;
    if (m >= 1 && m <= 12 && day >= 1 && day <= 31) return { year: yr, month: m, day };
  }

  return null;
}

function detectWorkCategory(q: string): WorkCategory {
  if (/job|career|interview|join|resume|promotion|naukri|नौकरी/.test(q)) return 'job';
  if (/money|invest|stock|bank|loan|finance|wealth|paisa|निवेश|धन/.test(q)) return 'finance';
  if (/property|house|home|flat|plot|car|vehicle|vastu|गृह|संपत्ति|वाहन/.test(q)) return 'property';
  if (/sign|contract|agreement|deal|partner|signature|अनुबंध|समझौता/.test(q)) return 'agreement';
  if (/travel|trip|flight|relocate|shift|visa|abroad|यात्रा/.test(q)) return 'travel';
  return 'business';
}

export interface AgentRunInput {
  member: MemberProfileLite;
  asOfIso: string;
  moolank: number;
  bhagyank: number;
  kua: number;
  personalYear: number;
  personalMonth: number;
  missingNumbers: number[];
  calendarDays: CalendarDay[];
  manifestation: ManifestationGuide;
  familySync: { name: string; relation: string; moolank: number; bhagyank: number; harmony: number }[];
  missingRemedies: { number: number; remedy: BiText }[];
  query: string;
  targetDateIso?: string;
  workCategory?: WorkCategory;
}

/** Deterministic Rules-Based Numerology Assistant (answers instantly without manual waiting). */
export function runRulesAgent(input: AgentRunInput): AssistantResponse {
  const { member, asOfIso, moolank, bhagyank, kua, calendarDays, manifestation } = input;
  const firstName = member.fullName.split(' ')[0] || member.fullName;
  const dob = parseDate(member.dob);
  const chart = analyseDob({ dob: member.dob, gender: member.gender }, { asOf: asOfIso, yearsAhead: 1 });
  const { friendly, enemy } = combinedRelations([moolank, bhagyank]);
  const bPlanet = PLANETS[NUMBER_PLANET[bhagyank]];
  const q = input.query.trim().toLowerCase();
  const upcoming = calendarDays.filter((d) => d.iso >= asOfIso);
  const todayDay = upcoming[0];

  const followUps: BiText[] = [
    { en: 'Best days this month to start new work?', hi: 'इस माह नया कार्य शुरू करने की शुभ तिथियाँ?' },
    { en: 'Is today good or bad for me?', hi: 'आज का दिन मेरे लिए शुभ है या सावधानी का?' },
    { en: 'Give my daily manifestation & remedy', hi: 'मेरा दैनिक संकल्प और उपाय बताएँ' },
    { en: 'Check upcoming caution / bad days', hi: 'आगामी सावधानी / अशुभ तिथियाँ दिखाएँ' },
  ];

  // 1. Specific Date / Today / Tomorrow evaluation
  const parsedDate = input.targetDateIso ? parseDate(input.targetDateIso) : parseDateFromQuery(input.query, asOfIso);
  if (parsedDate) {
    const jsD = new Date(Date.UTC(parsedDate.year, parsedDate.month - 1, parsedDate.day));
    const evalDay = calendarDays.find((d) => d.iso === toIso(parsedDate))
      ?? evaluateDateForMember(dob, moolank, bhagyank, friendly, enemy, parsedDate, jsD.getUTCDay());

    const badge: BiText = evalDay.isPowerDay
      ? { en: `Power Good Day · ${evalDay.score}%`, hi: `महाशुभ दिवस · ${evalDay.score}%` }
      : evalDay.rating === 'good'
        ? { en: `Good Day · ${evalDay.score}%`, hi: `शुभ दिन · ${evalDay.score}%` }
        : evalDay.rating === 'bad'
          ? { en: `Caution / Avoid Day · ${evalDay.score}%`, hi: `सावधानी दिवस · ${evalDay.score}%` }
          : { en: `Moderate / Balanced · ${evalDay.score}%`, hi: `सामान्य दिन · ${evalDay.score}%` };

    return {
      intent: 'date_check',
      verdictBadge: badge,
      verdictTone: evalDay.rating === 'good' ? 'good' : evalDay.rating === 'bad' ? 'bad' : 'gold',
      headline: {
        en: `${evalDay.dateLabel.en} (${evalDay.weekdayLabel.en}) for ${firstName}`,
        hi: `${firstName} के लिए ${evalDay.dateLabel.hi} (${evalDay.weekdayLabel.hi})`,
      },
      answer: {
        en: `${evalDay.headline.en}. Date #${evalDay.dayNumber}, Personal Month #${evalDay.personalMonth}, and Personal Day #${evalDay.personalDay} create ${evalDay.rating === 'good' ? 'an auspicious tailwind' : evalDay.rating === 'bad' ? 'frictional resistance' : 'steady pace'}. ${evalDay.goodFor.en}`,
        hi: `${evalDay.headline.hi}। तिथि अंक ${evalDay.dayNumber}, व्यक्तिगत माह ${evalDay.personalMonth} और व्यक्तिगत दिन ${evalDay.personalDay} मिलकर ${evalDay.rating === 'good' ? 'शुभ गति' : evalDay.rating === 'bad' ? 'टकराव/रुकावट' : 'संतुलित स्थिति'} बनाते हैं। ${evalDay.goodFor.hi}`,
      },
      actionSteps: [
        { en: `Best Window: ${evalDay.luckyTime.en}`, hi: `शुभ समय: ${evalDay.luckyTime.hi}` },
        { en: `Lucky Colour: ${evalDay.luckyColour.en} · Face ${manifestation.facingDirection.en.split(' (')[0]}`, hi: `शुभ रंग: ${evalDay.luckyColour.hi} · मुख दिशा: ${manifestation.facingDirection.en.split(' (')[0]}` },
        { en: `Caution: ${evalDay.caution.en}`, hi: `सावधानी: ${evalDay.caution.hi}` },
      ],
      dates: [
        { iso: evalDay.iso, label: evalDay.dateLabel, rating: evalDay.rating, score: evalDay.score, note: evalDay.headline },
        ...upcoming.filter((d) => d.iso > evalDay.iso && d.rating === 'good').slice(0, 2).map((d) => ({
          iso: d.iso, label: d.dateLabel, rating: d.rating, score: d.score, note: d.goodFor,
        })),
      ],
      remedy: evalDay.remedy,
      affirmation: manifestation.affirmation,
      followUps,
    };
  }

  // 2. Work Start / Muhurta intent
  if (/start|work|launch|business|shop|job|interview|property|house|car|sign|agreement|contract|travel|muhur|shubh|kaam|व्यापार|नौकरी|शुभारंभ/.test(q) || input.workCategory) {
    const cat = input.workCategory ?? detectWorkCategory(q);
    const catLabel = WORK_CATEGORY_LABELS[cat];
    const bestDates = upcoming
      .filter((d) => d.rating !== 'bad' && d.bestFor.includes(cat))
      .sort((a, b2) => b2.score - a.score)
      .slice(0, 4);
    const fallbackBest = bestDates.length ? bestDates : upcoming.filter((d) => d.rating === 'good').slice(0, 4);
    const top = fallbackBest[0];

    return {
      intent: 'work_start',
      verdictBadge: { en: `${catLabel.en}`, hi: `${catLabel.hi}` },
      verdictTone: 'good',
      headline: {
        en: top ? `Best Start Date: ${top.dateLabel.en} (${top.score}%)` : `Work Start Guidance for ${firstName}`,
        hi: top ? `शुभारंभ की सर्वश्रेष्ठ तिथि: ${top.dateLabel.hi} (${top.score}%)` : `${firstName} के लिए कार्य शुभारंभ सुझाव`,
      },
      answer: {
        en: `For ${catLabel.en}, your Moolank ${moolank} and Bhagyank ${bhagyank} harmonise best with numbers ${CATEGORY_NUMBERS[cat].filter((n) => !enemy.includes(n)).join(', ')}. ${top ? `Your top upcoming date is ${top.dateLabel.en} (${top.weekdayLabel.en}) during ${top.luckyTime.en}.` : ''} Avoid initiating on dates highlighted red in your calendar.`,
        hi: `${catLabel.hi} के लिए आपके मूलांक ${moolank} व भाग्यांक ${bhagyank} के साथ अंक ${CATEGORY_NUMBERS[cat].filter((n) => !enemy.includes(n)).join(', ')} सबसे अनुकूल हैं। ${top ? `आपकी सर्वश्रेष्ठ आगामी तिथि ${top.dateLabel.hi} (${top.weekdayLabel.hi}, ${top.luckyTime.hi}) है।` : ''} कैलेंडर की लाल (सावधानी) तिथियों पर शुभारंभ टालें।`,
      },
      actionSteps: [
        { en: `Sit/stand facing ${manifestation.facingDirection.en.split(' (')[0]} while initiating.`, hi: `शुरुआत करते समय ${manifestation.facingDirection.en.split(' (')[0]} दिशा की ओर मुख रखें।` },
        { en: `Wear ${bPlanet.colours[0]} and carry a clean note with your goal written beforehand.`, hi: `${bPlanet.colours[0]} रंग पहनें और अपना लक्ष्य पहले से कागज़ पर लिखकर साथ रखें।` },
        { en: `Friendly totals to aim for: ${friendly.join(', ')} · Avoid dates summing to ${enemy.join(', ') || 'none'}.`, hi: `शुभ अंक योग: ${friendly.join(', ')} · इन अंकों से बचें: ${enemy.join(', ') || 'कोई नहीं'}।` },
      ],
      dates: fallbackBest.map((d) => ({ iso: d.iso, label: d.dateLabel, rating: d.rating, score: d.score, note: d.luckyTime })),
      remedy: {
        en: `Before starting, chant "${bPlanet.mantra.beej}" 11 times and offer a small sweet or water to elders.`,
        hi: `शुरुआत से पहले "${bPlanet.mantra.beej}" का 11 बार जप करें और बड़ों का आशीर्वाद लें।`,
      },
      affirmation: manifestation.affirmation,
      followUps,
    };
  }

  // 3. Manifestation / Affirmation / Wish / Attraction intent
  if (/manifest|affirm|wish|attract|369|ritual|script|gratitude|dream|संकल्प|इच्छा/.test(q)) {
    return {
      intent: 'manifestation',
      verdictBadge: { en: 'Manifestation Protocol', hi: 'संकल्प सिद्धि विधि' },
      verdictTone: 'gold',
      headline: manifestation.archetype,
      answer: {
        en: `Your Conductor #${bhagyank} (${bPlanet.name}) responds fastest to ${manifestation.scriptingMethod.en}. Perform this facing ${manifestation.facingDirection.en} during ${manifestation.peakWindow.en} using ${manifestation.inkColour.en}.`,
        hi: `आपका भाग्यांक ${bhagyank} (${bPlanet.hindiName}) "${manifestation.scriptingMethod.hi}" पर सबसे तेज़ फल देता है। इसे ${manifestation.peakWindow.hi} के दौरान ${manifestation.facingDirection.hi} की ओर मुख कर करें।`,
      },
      actionSteps: manifestation.dailySteps.map((s) => ({
        en: `${s.title.en}: ${s.detail.en}`,
        hi: `${s.title.hi}: ${s.detail.hi}`,
      })),
      dates: manifestation.peakDates.map((d) => ({ iso: d.iso, label: d.label, rating: 'good', score: d.score, note: d.reason })),
      remedy: manifestation.mantraProtocol.note,
      affirmation: manifestation.affirmation,
      followUps,
    };
  }

  // 4. Caution / Good & Bad Days summary intent
  if (/bad day|good day|caution|avoid|calendar|ashubh|shubh|अशुभ|शुभ दिन|कैलेंडर/.test(q)) {
    const nextGood = upcoming.filter((d) => d.rating === 'good').slice(0, 3);
    const nextBad = upcoming.filter((d) => d.rating === 'bad').slice(0, 3);
    return {
      intent: 'good_bad_days',
      verdictBadge: { en: 'Good vs Caution Forecast', hi: 'शुभ व सावधानी तिथियाँ' },
      verdictTone: 'gold',
      headline: {
        en: `Next Good & Caution Dates for ${firstName}`,
        hi: `${firstName} के लिए आगामी शुभ एवं सावधानी तिथियाँ`,
      },
      answer: {
        en: `Over the next 30 days, your best windows occur when Day # or Personal Day # aligns with ${friendly.join(', ')}. Avoid rushing major deals on Caution days (linked to ${enemy.join(', ') || 'conflicting weekdays'}).`,
        hi: `आगामी 30 दिनों में जब तिथि या व्यक्तिगत दिन ${friendly.join(', ')} से जुड़ता है, तब उच्च शुभता रहती है। ${enemy.join(', ') || 'प्रतिकूल'} अंकों वाली सावधानी तिथियों पर बड़े निर्णय टालें।`,
      },
      actionSteps: [
        { en: `Good Days ahead: ${nextGood.map((d) => d.dateLabel.en).join(' · ') || 'See Calendar'}`, hi: `आगामी शुभ तिथियाँ: ${nextGood.map((d) => d.dateLabel.hi).join(' · ') || 'कैलेंडर देखें'}` },
        { en: `Caution Days ahead: ${nextBad.map((d) => d.dateLabel.en).join(' · ') || 'Minimal friction this window'}`, hi: `सावधानी तिथियाँ: ${nextBad.map((d) => d.dateLabel.hi).join(' · ') || 'इस अवधि में कम बाधाएँ'}` },
        { en: 'Click any date in the Calendar tab for exact Muhurta hours and colours.', hi: 'सटीक मुहूर्त समय व रंग देखने के लिए कैलेंडर टैब में किसी भी तिथि पर क्लिक करें।' },
      ],
      dates: [
        ...nextGood.slice(0, 2).map((d) => ({ iso: d.iso, label: d.dateLabel, rating: 'good' as const, score: d.score, note: d.goodFor })),
        ...nextBad.slice(0, 2).map((d) => ({ iso: d.iso, label: d.dateLabel, rating: 'bad' as const, score: d.score, note: d.caution })),
      ],
      remedy: todayDay?.remedy ?? QUICK_REMEDY_BY_NUM[bhagyank],
      affirmation: manifestation.affirmation,
      followUps,
    };
  }

  // 5. Remedies / Obstacles / Lo Shu Missing intent
  if (/remed|upay|obstacle|block|problem|delay|stress|missing|mantra|daan|health|उपाय|बाधा|मंत्र/.test(q)) {
    const topMiss = input.missingRemedies.slice(0, 2);
    return {
      intent: 'remedy',
      verdictBadge: { en: 'Personalised Remedies', hi: 'व्यक्तिगत उपाय मार्गदर्शन' },
      verdictTone: 'gold',
      headline: {
        en: `Key Lo Shu & Planet Remedies for ${firstName}`,
        hi: `${firstName} के लिए मुख्य लो शू एवं ग्रह उपाय`,
      },
      answer: {
        en: input.missingNumbers.length > 0
          ? `Your Lo Shu grid has missing energy from ${input.missingNumbers.join(', ')}. Strengthening Conductor #${bhagyank} (${bPlanet.name}) together with these simple daily habits removes delays steadily within 21–40 days.`
          : `All numbers 1–9 are balanced in your chart! Focus on amplifying your Conductor #${bhagyank} (${bPlanet.name}) energy every ${bPlanet.weekday}.`,
        hi: input.missingNumbers.length > 0
          ? `आपकी लो शू कुंडली में अंक ${input.missingNumbers.join(', ')} की कमी है। भाग्यांक ${bhagyank} (${bPlanet.hindiName}) के उपायों के साथ 21–40 दिन नियमित अभ्यास से रुकावटें दूर होती हैं।`
          : `आपकी कुंडली में 1 से 9 सभी अंक उपस्थित हैं! हर ${bPlanet.weekdayHindi} को भाग्यांक ${bhagyank} (${bPlanet.hindiName}) की ऊर्जा को और मजबूत करें।`,
      },
      actionSteps: [
        ...topMiss.map((m) => ({ en: `Missing #${m.number}: ${m.remedy.en}`, hi: `अनुपस्थित #${m.number}: ${m.remedy.hi}` })),
        { en: `${bPlanet.fastingDay} Charity: Donate ${bPlanet.daan.slice(0, 2).join(' or ')} kindly.`, hi: `${bPlanet.weekdayHindi} दान: श्रद्धा से ${bPlanet.daan[0]} दान करें।` },
      ],
      dates: upcoming.filter((d) => d.rating === 'good').slice(0, 3).map((d) => ({
        iso: d.iso, label: d.dateLabel, rating: d.rating, score: d.score, note: d.remedy,
      })),
      remedy: {
        en: `Daily Mantra: "${bPlanet.mantra.beej}" (${bPlanet.deity}).`,
        hi: `दैनिक मंत्र: "${bPlanet.mantra.beej}" (${bPlanet.deity})।`,
      },
      affirmation: manifestation.affirmation,
      followUps,
    };
  }

  // 6. Relationship / Marriage / Family Harmony intent
  if (/love|marri|spouse|wife|husband|partner|family|relat|shadi|विवाह|परिवार|रिश्त/.test(q)) {
    const kuaRel = (KUA_DIRECTIONS[kua] ?? KUA_DIRECTIONS[2]).favourable.relationships;
    const bestRelDates = upcoming.filter((d) => d.rating === 'good' && ([2, 6, 3].includes(d.dayNumber) || [2, 6, 3].includes(d.personalDay))).slice(0, 3);
    const syncTop = input.familySync[0];
    return {
      intent: 'relationship_family',
      verdictBadge: { en: 'Harmony & Relationships', hi: 'संबंध व परिवार सामंजस्य' },
      verdictTone: 'good',
      headline: {
        en: `Relationship & Family Alignment for ${firstName}`,
        hi: `${firstName} के लिए संबंध एवं परिवार सामंजस्य`,
      },
      answer: {
        en: `${syncTop ? `With ${syncTop.name} (${syncTop.relation}), your core compatibility harmony score is ${syncTop.harmony}%. ` : ''}Keep your shared seating or bedroom alignment supported by Kua #${kua} relationship direction (${kuaRel}) and schedule meaningful family talks on Moon/Venus dates.`,
        hi: `${syncTop ? `${syncTop.name} के साथ आपका मूल सामंजस्य स्कोर ${syncTop.harmony}% है। ` : ''}कुआ #${kua} संबंध दिशा (${kuaRel}) का उपयोग करें और महत्वपूर्ण पारिवारिक संवाद चंद्र/शुक्र की शुभ तिथियों पर रखें।`,
      },
      actionSteps: [
        { en: `Kua Relationship Direction: ${kuaRel}`, hi: `कुआ संबंध दिशा: ${kuaRel}` },
        { en: 'Hold sensitive conversations on Personal Day #2, #3, or #6 for warmth and patience.', hi: 'संवेदनशील बातचीत व्यक्तिगत दिन #2, #3 या #6 पर रखें।' },
        { en: 'Light an evening diya on Fridays / Mondays for domestic peace.', hi: 'घर की शांति के लिए शुक्रवार या सोमवार सायं घी का दीपक जलाएँ।' },
      ],
      dates: (bestRelDates.length ? bestRelDates : upcoming.filter((d) => d.rating === 'good').slice(0, 3)).map((d) => ({
        iso: d.iso, label: d.dateLabel, rating: d.rating, score: d.score, note: d.goodFor,
      })),
      remedy: QUICK_REMEDY_BY_NUM[6],
      affirmation: MANIFEST_ARCHETYPES[6].affirm,
      followUps,
    };
  }

  // 7. Finance / Wealth / Monthly / Annual Outlook fallback
  const topDates = upcoming.filter((d) => d.rating === 'good').slice(0, 3);
  const pyPlanet = PLANETS[NUMBER_PLANET[input.personalYear]];
  return {
    intent: 'daily_brief',
    verdictBadge: todayDay?.rating === 'good'
      ? { en: `Today: Good Day (${todayDay.score}%)`, hi: `आज: शुभ दिन (${todayDay.score}%)` }
      : todayDay?.rating === 'bad'
        ? { en: `Today: Caution Day (${todayDay.score}%)`, hi: `आज: सावधानी दिन (${todayDay.score}%)` }
        : { en: `Today: Balanced (${todayDay?.score ?? 65}%)`, hi: `आज: संतुलित (${todayDay?.score ?? 65}%)` },
    verdictTone: todayDay?.rating === 'good' ? 'good' : todayDay?.rating === 'bad' ? 'bad' : 'gold',
    headline: {
      en: `Personalised Daily Brief · PY #${input.personalYear} (${pyPlanet.name}) · PM #${input.personalMonth}`,
      hi: `दैनिक व्यक्तिगत मार्गदर्शन · वर्ष #${input.personalYear} (${pyPlanet.hindiName}) · माह #${input.personalMonth}`,
    },
    answer: {
      en: `${todayDay ? `${todayDay.headline.en}. ${todayDay.goodFor.en}` : `You are flowing through Personal Year #${input.personalYear} and Personal Month #${input.personalMonth}.`} Ask me to check any specific date, pick the best day to start work, or guide today's manifestation & remedies.`,
      hi: `${todayDay ? `${todayDay.headline.hi}। ${todayDay.goodFor.hi}` : `आपका सक्रिय व्यक्तिगत वर्ष #${input.personalYear} और माह #${input.personalMonth} है।`} आप किसी भी तारीख, कार्य शुभारंभ, मेनिफेस्टेशन या उपाय के बारे में पूछ सकते हैं।`,
    },
    actionSteps: [
      { en: `Best Hours Today: ${todayDay?.luckyTime.en ?? manifestation.peakWindow.en}`, hi: `आज का शुभ समय: ${todayDay?.luckyTime.hi ?? manifestation.peakWindow.hi}` },
      { en: `Work Facing Direction: ${manifestation.facingDirection.en.split(' (')[0]}`, hi: `कार्य मुख दिशा: ${manifestation.facingDirection.en.split(' (')[0]}` },
      { en: `Today's Caution: ${todayDay?.caution.en ?? 'Stay focused on one priority.'}`, hi: `आज की सावधानी: ${todayDay?.caution.hi ?? 'एक मुख्य लक्ष्य पर टिके रहें।'}` },
    ],
    dates: topDates.map((d) => ({ iso: d.iso, label: d.dateLabel, rating: d.rating, score: d.score, note: d.goodFor })),
    remedy: todayDay?.remedy ?? QUICK_REMEDY_BY_NUM[bhagyank],
    affirmation: manifestation.affirmation,
    followUps,
  };
}

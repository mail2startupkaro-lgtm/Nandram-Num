/**
 * House-method Mobile Number Combination engine (Acharya Nandram / myNumerologist.com).
 * Pairs, score (65 base, 5–98 clamp, cap 55 if any of the 6 rules fail), advice ladder,
 * lucky 4-digit endings, lucky 10-digit patterns, and planet remedies.
 */

export const COMBO_PLANETS: Record<number, { en: string; hi: string; hex: string }> = {
  0: { en: 'Zero / Void', hi: 'शून्य', hex: '#6b7280' },
  1: { en: 'Sun', hi: 'सूर्य', hex: '#f59e0b' },
  2: { en: 'Moon', hi: 'चंद्र', hex: '#94a3b8' },
  3: { en: 'Jupiter', hi: 'गुरु', hex: '#eab308' },
  4: { en: 'Rahu', hi: 'राहु', hex: '#475569' },
  5: { en: 'Mercury', hi: 'बुध', hex: '#16a34a' },
  6: { en: 'Venus', hi: 'शुक्र', hex: '#ec4899' },
  7: { en: 'Ketu', hi: 'केतु', hex: '#8b5cf6' },
  8: { en: 'Saturn', hi: 'शनि', hex: '#1e3a8a' },
  9: { en: 'Mars', hi: 'मंगल', hex: '#dc2626' },
};

export const GOOD_COMBO_PAIRS: Record<string, { en: string; hi: string }> = {
  '12': { en: 'Fame, good public image', hi: 'प्रसिद्धि, अच्छी छवि' },
  '13': { en: 'Respect, wisdom, support of seniors', hi: 'सम्मान, ज्ञान, बड़ों का सहयोग' },
  '15': { en: 'Business sense, quick money', hi: 'व्यापार बुद्धि, तेज़ धन लाभ' },
  '19': { en: 'Leadership, energy, success', hi: 'नेतृत्व, ऊर्जा, सफलता' },
  '23': { en: 'Gaj-Kesari yog: prosperity, peace', hi: 'गजकेरी योग: समृद्धि, शांति' },
  '29': { en: 'Chandra-Mangal yog: strong earning', hi: 'चंद्र-मंगल योग: मज़बूत कमाई' },
  '37': { en: 'Intuition, spiritual growth', hi: 'अंतर्ज्ञान, आध्यात्मिक उन्नति' },
  '39': { en: 'Courage, property gains', hi: 'साहस, प्रॉपर्टी से लाभ' },
  '45': { en: 'Media, tech, communication', hi: 'मीडिया, टेक्नोलॉजी, संवाद' },
  '56': { en: 'Creativity, luxury, sales', hi: 'रचनात्मकता, सुख-सुविधा, सेल्स' },
  '57': { en: 'Research, sharp mind', hi: 'रिसर्च, तेज़ दिमाग़' },
  '58': { en: 'Steady income, discipline', hi: 'स्थिर आय, अनुशासन' },
  '68': { en: 'Wealth and stability', hi: 'धन और स्थिरता' },
  '11': { en: 'Confidence', hi: 'आत्मविश्वास' },
  '33': { en: 'Knowledge, blessings', hi: 'ज्ञान, आशीर्वाद' },
  '55': { en: 'Smart communication, money flow', hi: 'समझदार बातचीत, धन का प्रवाह' },
};

export const BAD_COMBO_PAIRS: Record<string, { en: string; hi: string; remEn: string; remHi: string }> = {
  '28': {
    en: 'Stress, low mood, money delays',
    hi: 'तनाव, मन उदास, पैसे में देरी',
    remEn: 'Offer water to the Shivling on Mondays; keep silver with you.',
    remHi: 'सोमवार को शिवलिंग पर जल चढ़ाएँ; चाँदी अपने पास रखें।',
  },
  '24': {
    en: 'Confusion, anxiety, wrong decisions',
    hi: 'भ्रम, बेचैनी, गलत फ़ैसले',
    remEn: 'Chant “Om Raam Rahave Namah” 108 times.',
    remHi: '“ॐ रां राहवे नमः” का 108 बार जाप करें।',
  },
  '27': {
    en: 'Mental unrest, detachment',
    hi: 'मानसिक अशांति, अलगाव',
    remEn: 'Ganesha puja; feed street dogs.',
    remHi: 'गणेश पूजा करें; गली के कुत्तों को भोजन दें।',
  },
  '48': {
    en: 'Struggle, debt, legal trouble',
    hi: 'संघर्ष, कर्ज़, कानूनी परेशानी',
    remEn: 'Donate mustard oil on Saturdays; recite Hanuman Chalisa.',
    remHi: 'शनिवार को सरसों के तेल का दान करें; हनुमान चालीसा पढ़ें।',
  },
  '49': {
    en: 'Accidents, sudden anger',
    hi: 'दुर्घटना, अचानक गुस्सा',
    remEn: 'Hanuman Chalisa on Tuesdays; drive carefully.',
    remHi: 'मंगलवार को हनुमान चालीसा पढ़ें; वाहन सावधानी से चलाएँ।',
  },
  '89': {
    en: 'Conflicts, injuries, BP issues',
    hi: 'विवाद, चोट, BP की समस्या',
    remEn: 'Hanuman puja on Tuesday and Saturday; donate red lentils.',
    remHi: 'मंगलवार और शनिवार को हनुमान पूजा; मसूर दाल का दान करें।',
  },
  '18': {
    en: 'Career blocks, clash with father/boss',
    hi: 'करियर में रुकावट, पिता/बॉस से टकराव',
    remEn: 'Offer Surya arghya (water to the Sun) daily.',
    remHi: 'रोज़ सूर्य को अर्घ्य (जल) दें।',
  },
  '14': {
    en: 'Grahan yog: loss of reputation',
    hi: 'ग्रहण योग: मान-सम्मान में कमी',
    remEn: 'Surya arghya daily + Rahu mantra.',
    remHi: 'रोज़ सूर्य अर्घ्य + राहु मंत्र का जाप।',
  },
  '16': {
    en: 'Sudden falls, relationship strain',
    hi: 'अचानक गिरावट, रिश्तों में तनाव',
    remEn: 'Surya arghya; Lakshmi puja on Fridays.',
    remHi: 'सूर्य अर्घ्य दें; शुक्रवार को लक्ष्मी पूजा करें।',
  },
  '26': {
    en: 'Emotional and money imbalance',
    hi: 'भावनाओं और पैसे में असंतुलन',
    remEn: 'Lakshmi puja on Fridays; wear white.',
    remHi: 'शुक्रवार को लक्ष्मी पूजा; सफ़ेद वस्त्र पहनें।',
  },
  '36': {
    en: 'Ego clash, relationship conflict',
    hi: 'अहं का टकराव, रिश्तों में मतभेद',
    remEn: 'Guru mantra on Thursdays; respect elders.',
    remHi: 'गुरुवार को गुरु मंत्र; बड़ों का सम्मान करें।',
  },
  '47': {
    en: 'Sudden setbacks, confusion',
    hi: 'अचानक झटके, उलझन',
    remEn: 'Ganesha puja; Rahu-Ketu mantra.',
    remHi: 'गणेश पूजा; राहु-केतु मंत्र का जाप।',
  },
  '78': {
    en: 'Delays, isolation, low luck',
    hi: 'देरी, अकेलापन, भाग्य का कम साथ',
    remEn: 'Donate black sesame on Saturdays; Ganesha puja.',
    remHi: 'शनिवार को काले तिल का दान; गणेश पूजा।',
  },
  '17': {
    en: 'Ego and health ups and downs',
    hi: 'अहं और सेहत में उतार-चढ़ाव',
    remEn: 'Surya arghya; Ganesha puja.',
    remHi: 'सूर्य अर्घ्य; गणेश पूजा।',
  },
  '44': {
    en: 'Repeated Rahu: sudden events',
    hi: 'दोहरा राहु: अचानक घटनाएँ',
    remEn: 'Rahu mantra “ॐ रां राहवे नमः” 108 times on Saturdays; no big decisions at night.',
    remHi: 'शनिवार को “ॐ रां राहवे नमः” 108 बार; रात में बड़े फ़ैसले न लें।',
  },
  '77': {
    en: 'Repeated Ketu: isolation',
    hi: 'दोहरा केतु: अकेलापन',
    remEn: 'Ganesha puja; feed dogs; Ketu mantra “ॐ कें केतवे नमः”.',
    remHi: 'गणेश पूजा; कुत्तों को रोटी; “ॐ कें केतवे नमः” का जाप।',
  },
  '88': {
    en: 'Repeated Saturn: heavy struggle',
    hi: 'दोहरा शनि: भारी संघर्ष',
    remEn: 'Mustard oil and black sesame daan on Saturdays; serve the needy.',
    remHi: 'शनिवार को सरसों तेल व काले तिल का दान; ज़रूरतमंदों की सेवा।',
  },
  '00': {
    en: 'Void energy, delays (best: change number)',
    hi: 'शून्य ऊर्जा, देरी (नंबर बदलना ही सबसे अच्छा)',
    remEn: 'Best remedy is to change the number.',
    remHi: 'सबसे अच्छा उपाय नंबर बदलना है।',
  },
  '02': {
    en: 'Moon blocked',
    hi: 'चंद्र की ऊर्जा रुकी हुई',
    remEn: 'Water to the Shivling on Mondays; Moon mantra “ॐ सों सोमाय नमः”.',
    remHi: 'सोमवार को शिवलिंग पर जल; “ॐ सों सोमाय नमः” का जाप।',
  },
  '04': {
    en: 'Rahu + zero: sudden losses',
    hi: 'राहु + शून्य: अचानक नुकसान',
    remEn: 'Rahu mantra 108 times on Saturdays; donate blankets.',
    remHi: 'शनिवार को राहु मंत्र 108 बार; कंबल का दान।',
  },
  '08': {
    en: 'Saturn + zero: effort without result',
    hi: 'शनि + शून्य: मेहनत का फल नहीं',
    remEn: 'Mustard oil daan on Saturdays; Shani mantra.',
    remHi: 'शनिवार को सरसों तेल का दान; शनि मंत्र।',
  },
};

export const NEUTRAL_PAIR_TXT = {
  en: 'Balanced – no strong effect',
  hi: 'संतुलित – कोई तेज़ असर नहीं',
};

export const GOOD_ROOTS = new Set([1, 3, 5, 6]);
export const AVG_ROOTS = new Set([2, 7, 9]);
export const WEAK_ROOTS = new Set([4, 8, 0]);

export const BAD_COMPOUNDS = new Set([16, 18, 22, 26, 28, 29, 35, 38, 43, 44, 48]);
export const GOOD_COMPOUNDS = new Set([10, 19, 23, 24, 27, 32, 37, 41, 45, 46, 50, 51]);
export const GOOD_LAST = new Set([1, 3, 5, 6, 9]);
export const BAD_LAST = new Set([0, 4, 8]);

const FRIENDS = new Set([
  '1-2', '1-3', '1-5', '1-9',
  '2-3', '2-5', '2-9',
  '3-5', '3-9',
  '4-5', '4-6', '4-7', '4-8',
  '5-6',
  '6-7', '6-8',
]);
const ENEMIES = new Set(['1-8', '2-4', '2-8', '3-6', '7-8']);

export type ComboRelation = 'friend' | 'enemy' | 'neutral';
export type PairType = 'good' | 'bad' | 'neutral';
export type ComboAdvice = 'keep' | 'keep_remedies' | 'modify' | 'change';
export type RootClass = 'good' | 'weak' | 'average';
export type CompLastClass = 'good' | 'bad' | 'neutral';

export interface ComboPair {
  pos: number;
  pair: string;
  key: string;
  a: number;
  b: number;
  type: PairType;
  last4: boolean;
  points: number;
  en: string;
  hi: string;
  remEn: string;
  remHi: string;
}

export interface ComboStep {
  en: string;
  hi: string;
  points: number;
}

export interface ComboCheck {
  en: string;
  hi: string;
  ok: boolean;
}

export interface LuckyEnding {
  number: string;
  ending: string;
  score: number;
  root: number;
  total: number;
  kept: number;
}

export interface LuckyPattern {
  number: string;
  score: number;
  root: number;
  total: number;
  nGood: number;
}

export interface MobileComboResult {
  number: string;
  digits: number[];
  birth: number | null;
  destiny: number | null;
  pairs: ComboPair[];
  total: number;
  compound: number;
  compClass: CompLastClass;
  root: number;
  rootClass: RootClass;
  last: number;
  lastClass: CompLastClass;
  counts: Record<number, number>;
  zeros: number;
  missing: number[];
  repeats: { digit: number; count: number; points: number }[];
  steps: ComboStep[];
  raw: number;
  scoreBeforeCap: number;
  score: number;
  goodCombo: boolean;
  checks: ComboCheck[];
  nGood: number;
  nBad: number;
  nBad4: number;
  nNeutral: number;
  relBirth: ComboRelation | null;
  relDestiny: ComboRelation | null;
  endings: LuckyEnding[];
  advice: ComboAdvice;
  patterns: LuckyPattern[];
  remedyPlanets: number[];
}

export const reduce1 = (n: number): number => {
  let x = n;
  while (x > 9) {
    let s = 0;
    while (x > 0) {
      s += x % 10;
      x = Math.floor(x / 10);
    }
    x = s;
  }
  return x;
};

export function comboRelation(a: number, b: number): ComboRelation {
  if (a === b) return 'friend';
  const k = a < b ? `${a}-${b}` : `${b}-${a}`;
  if (FRIENDS.has(k)) return 'friend';
  if (ENEMIES.has(k)) return 'enemy';
  return 'neutral';
}

export const pairKey = (a: string, b: string): string => (a <= b ? `${a}${b}` : `${b}${a}`);

export function pairType(a: string, b: string): PairType {
  const k = pairKey(a, b);
  if (k in GOOD_COMBO_PAIRS) return 'good';
  if (k in BAD_COMBO_PAIRS) return 'bad';
  return 'neutral';
}

export function compoundOf(total: number): number {
  let c = total;
  while (c > 52) {
    let s = 0;
    while (c > 0) {
      s += c % 10;
      c = Math.floor(c / 10);
    }
    c = s;
  }
  return c;
}

const ROOT_CLS_HI: Record<RootClass, string> = { good: 'शुभ', weak: 'कमज़ोर', average: 'सामान्य' };
const COMP_CLS_HI: Record<CompLastClass, string> = { good: 'शुभ', bad: 'अशुभ', neutral: 'सामान्य' };
const REL_HI: Record<ComboRelation, string> = { friend: 'मित्र', enemy: 'शत्रु', neutral: 'सामान्य' };

function analyseCore(n: string, birth: number | null, destiny: number | null): Omit<MobileComboResult, 'endings' | 'advice' | 'patterns' | 'remedyPlanets'> {
  const digits = n.split('').map(Number);
  const pairs: ComboPair[] = [];
  for (let i = 0; i < 9; i++) {
    const a = n[i], b = n[i + 1];
    const t = pairType(a, b);
    const inLast4 = i >= 6;
    const pts = t === 'good' ? 8 : t === 'bad' ? -15 - (inLast4 ? 10 : 0) : 0;
    const k = pairKey(a, b);
    let en = NEUTRAL_PAIR_TXT.en, hi = NEUTRAL_PAIR_TXT.hi, remEn = '', remHi = '';
    if (t === 'good') {
      en = GOOD_COMBO_PAIRS[k].en;
      hi = GOOD_COMBO_PAIRS[k].hi;
    } else if (t === 'bad') {
      const bad = BAD_COMBO_PAIRS[k];
      en = bad.en;
      hi = bad.hi;
      remEn = bad.remEn;
      remHi = bad.remHi;
    }
    pairs.push({
      pos: i + 1,
      pair: a + b,
      key: k,
      a: Number(a),
      b: Number(b),
      type: t,
      last4: inLast4,
      points: pts,
      en,
      hi,
      remEn,
      remHi,
    });
  }

  const total = digits.reduce((s, d) => s + d, 0);
  const compound = compoundOf(total);
  const root = reduce1(total);
  const last = digits[digits.length - 1];
  const counts: Record<number, number> = {};
  for (let d = 0; d <= 9; d++) counts[d] = 0;
  for (const d of digits) counts[d]++;
  const zeros = counts[0];
  const missing: number[] = [];
  for (let d = 1; d <= 9; d++) if (counts[d] === 0) missing.push(d);

  const steps: ComboStep[] = [{ en: 'Starting score', hi: 'शुरुआती स्कोर', points: 65 }];
  const ng = pairs.filter((p) => p.type === 'good').length;
  const nb = pairs.filter((p) => p.type === 'bad').length;
  const nb4 = pairs.filter((p) => p.type === 'bad' && p.last4).length;
  const nn = 9 - ng - nb;
  if (ng) steps.push({ en: `${ng} good pair(s) × +8`, hi: `${ng} शुभ जोड़ी × +8`, points: 8 * ng });
  if (nb) steps.push({ en: `${nb} bad pair(s) × −15`, hi: `${nb} अशुभ जोड़ी × −15`, points: -15 * nb });
  if (nb4) steps.push({ en: `${nb4} bad pair(s) in last 4 digits × −10 extra`, hi: `आख़िरी 4 अंकों में ${nb4} अशुभ जोड़ी × −10 अतिरिक्त`, points: -10 * nb4 });

  const rootClass: RootClass = GOOD_ROOTS.has(root) ? 'good' : WEAK_ROOTS.has(root) ? 'weak' : 'average';
  const rp = rootClass === 'good' ? 12 : rootClass === 'weak' ? -15 : 0;
  steps.push({
    en: `Root ${root} (${COMBO_PLANETS[root].en}) – ${rootClass}`,
    hi: `रूट ${root} (${COMBO_PLANETS[root].hi}) – ${ROOT_CLS_HI[rootClass]}`,
    points: rp,
  });

  const compClass: CompLastClass = GOOD_COMPOUNDS.has(compound) ? 'good' : BAD_COMPOUNDS.has(compound) ? 'bad' : 'neutral';
  const cp = compClass === 'good' ? 6 : compClass === 'bad' ? -8 : 0;
  steps.push({
    en: `Compound ${compound} – ${compClass}`,
    hi: `कंपाउंड ${compound} – ${COMP_CLS_HI[compClass]}`,
    points: cp,
  });

  const lastClass: CompLastClass = GOOD_LAST.has(last) ? 'good' : BAD_LAST.has(last) ? 'bad' : 'neutral';
  const lp = lastClass === 'good' ? 4 : lastClass === 'bad' ? -8 : 0;
  steps.push({
    en: `Last digit ${last} – ${lastClass}`,
    hi: `आख़िरी अंक ${last} – ${COMP_CLS_HI[lastClass]}`,
    points: lp,
  });

  const repeats: { digit: number; count: number; points: number }[] = [];
  let extreme = false;
  for (let d = 0; d <= 9; d++) {
    const c = counts[d];
    if (c >= 4) {
      const heavy = d === 4 || d === 8 || d === 7 || d === 0;
      const pts = (heavy ? -12 : -6) - 5 * (c - 4);
      repeats.push({ digit: d, count: c, points: pts });
      steps.push({ en: `Digit ${d} repeated ${c} times`, hi: `अंक ${d} – ${c} बार`, points: pts });
      if (heavy || c >= 5) extreme = true;
    }
  }
  if (zeros > 1) {
    steps.push({
      en: `${zeros} zeros (−4 for each after the first)`,
      hi: `${zeros} ज़ीरो (पहले के बाद हर ज़ीरो −4)`,
      points: -4 * (zeros - 1),
    });
  }

  let relBirth: ComboRelation | null = null;
  let relDestiny: ComboRelation | null = null;
  if (birth !== null && destiny !== null) {
    const pairsBd: [string, string, number][] = [
      ['Birth No.', 'मूलांक', birth],
      ['Destiny No.', 'भाग्यांक', destiny],
    ];
    for (const [labelEn, labelHi, num] of pairsBd) {
      const r = comboRelation(root, num);
      const pts = r === 'friend' ? 5 : r === 'enemy' ? -8 : 0;
      steps.push({
        en: `Root ${root} vs ${labelEn} ${num} – ${r}`,
        hi: `रूट ${root} बनाम ${labelHi} ${num} – ${REL_HI[r]}`,
        points: pts,
      });
    }
    relBirth = comboRelation(root, birth);
    relDestiny = comboRelation(root, destiny);
  }

  const raw = steps.reduce((s, x) => s + x.points, 0);
  const scoreBeforeCap = Math.max(5, Math.min(98, raw));
  const checks: ComboCheck[] = [
    { en: 'Score 60 or more', hi: 'स्कोर 60 या ज़्यादा', ok: scoreBeforeCap >= 60 },
    { en: 'No bad pair in the last 4 digits', hi: 'आख़िरी 4 अंकों में कोई अशुभ जोड़ी नहीं', ok: nb4 === 0 },
    { en: 'Fewer than 3 bad pairs', hi: '3 से कम अशुभ जोड़ियाँ', ok: nb < 3 },
    { en: 'Not a weak root together with a bad pair', hi: 'कमज़ोर रूट के साथ अशुभ जोड़ी नहीं', ok: !(rootClass === 'weak' && nb > 0) },
    { en: 'No extreme repetition', hi: 'किसी अंक की अत्यधिक पुनरावृत्ति नहीं', ok: !extreme },
    { en: 'Not enemy of both Birth and Destiny No.', hi: 'मूलांक और भाग्यांक दोनों से शत्रुता नहीं', ok: !(relBirth === 'enemy' && relDestiny === 'enemy') },
  ];
  const goodCombo = checks.every((c) => c.ok);
  const score = goodCombo ? scoreBeforeCap : Math.min(scoreBeforeCap, 55);

  return {
    number: n,
    digits,
    birth,
    destiny,
    pairs,
    total,
    compound,
    compClass,
    root,
    rootClass,
    last,
    lastClass,
    counts,
    zeros,
    missing,
    repeats,
    steps,
    raw,
    scoreBeforeCap,
    score,
    goodCombo,
    checks,
    nGood: ng,
    nBad: nb,
    nBad4: nb4,
    nNeutral: nn,
    relBirth,
    relDestiny,
  };
}

export function luckyEndings(n: string, birth: number | null, destiny: number | null, limit = 5): LuckyEnding[] {
  const first6 = n.slice(0, 6);
  const out: { keep: number; fr: number; score: number; number: string; root: number; total: number }[] = [];
  for (let e = 0; e < 10000; e++) {
    const s = String(e).padStart(4, '0');
    if (pairType(s[0], s[1]) !== 'good' || pairType(s[1], s[2]) !== 'good' || pairType(s[2], s[3]) !== 'good') continue;
    if (pairType(first6[5], s[0]) === 'bad') continue;
    if (BAD_LAST.has(Number(s[3]))) continue;
    const cMap: Record<string, number> = {};
    let rep3 = false;
    for (const ch of s) {
      cMap[ch] = (cMap[ch] ?? 0) + 1;
      if (cMap[ch] >= 3) { rep3 = true; break; }
    }
    if (rep3) continue;
    const full = first6 + s;
    const r = analyseCore(full, birth, destiny);
    if (!r.goodCombo || r.rootClass !== 'good') continue;
    let keep = 0;
    for (let i = 0; i < 4; i++) if (s[i] === n[6 + i]) keep++;
    const fr = birth !== null && destiny !== null
      ? (comboRelation(r.root, birth) === 'friend' ? 1 : 0) + (comboRelation(r.root, destiny) === 'friend' ? 1 : 0)
      : 0;
    out.push({ keep, fr, score: r.score, number: full, root: r.root, total: r.total });
  }
  out.sort((a, b) => b.keep - a.keep || b.fr - a.fr || b.score - a.score);
  return out.slice(0, limit).map((o) => ({
    number: o.number,
    ending: o.number.slice(6),
    score: o.score,
    root: o.root,
    total: o.total,
    kept: o.keep,
  }));
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function luckyPatterns(birth: number | null, destiny: number | null, count = 4, seed = 7): LuckyPattern[] {
  const rand = mulberry32(seed);
  const choice = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const goodNext: Record<string, string[]> = {};
  const neutralNext: Record<string, string[]> = {};
  for (const d of '0123456789') {
    goodNext[d] = [...'0123456789'].filter((e) => pairType(d, e) === 'good');
    neutralNext[d] = [...'123456789'].filter((e) => pairType(d, e) === 'neutral');
  }
  const found: LuckyPattern[] = [];
  const seen = new Set<string>();
  let tries = 0;
  while (found.length < count && tries < 25000) {
    tries++;
    let s = choice(['9', '8', '7', '6']);
    let ok = true;
    for (let i = 0; i < 9; i++) {
      let opts = goodNext[s[s.length - 1]];
      if (rand() < 0.15) {
        const nOpts = neutralNext[s[s.length - 1]];
        if (nOpts.length) opts = nOpts;
      }
      if (!opts.length) { ok = false; break; }
      s += choice(opts);
    }
    if (!ok || seen.has(s)) continue;
    seen.add(s);
    if (BAD_LAST.has(Number(s[9]))) continue;
    const freq: Record<string, number> = {};
    let rep4 = false;
    for (const ch of s) {
      freq[ch] = (freq[ch] ?? 0) + 1;
      if (freq[ch] >= 4) { rep4 = true; break; }
    }
    if (rep4) continue;
    const r = analyseCore(s, birth, destiny);
    if (!r.goodCombo || r.rootClass !== 'good' || r.nBad) continue;
    if (birth !== null && destiny !== null && !(comboRelation(r.root, birth) === 'friend' && comboRelation(r.root, destiny) !== 'enemy')) continue;
    if (r.score < 90) continue;
    if (found.some((f) => f.root === r.root && f.number.slice(0, 3) === s.slice(0, 3))) continue;
    found.push({ number: s, score: r.score, root: r.root, total: r.total, nGood: r.nGood });
  }
  found.sort((a, b) => b.score - a.score);
  return found;
}

export function comboRemedyPlanets(r: Pick<MobileComboResult, 'root' | 'rootClass' | 'pairs' | 'repeats' | 'birth' | 'destiny'>): number[] {
  const order: number[] = [];
  if (r.rootClass !== 'good' && r.root) order.push(r.root);
  const freq = new Map<number, number>();
  for (const p of r.pairs) {
    if (p.type === 'bad') {
      if (p.a) freq.set(p.a, (freq.get(p.a) ?? 0) + 1);
      if (p.b) freq.set(p.b, (freq.get(p.b) ?? 0) + 1);
    }
  }
  for (const [d] of [...freq.entries()].sort((a, b) => b[1] - a[1])) {
    if (!order.includes(d)) order.push(d);
  }
  for (const rep of r.repeats) {
    if (rep.digit && !order.includes(rep.digit)) order.push(rep.digit);
  }
  if (r.birth !== null && r.destiny !== null) {
    for (const d of [r.birth, r.destiny]) {
      if (!order.includes(d)) order.push(d);
    }
  }
  return order.slice(0, 4);
}

export type MobileComboCoreResult = Omit<MobileComboResult, 'endings' | 'advice' | 'patterns'> & {
  advice: ComboAdvice;
};

/** Fast House-method mobile analysis without brute-forcing 10k endings / 25k patterns (for calculators, comparisons & complete reports). */
export function analyseMobileComboCore(number: string, birth: number | null = null, destiny: number | null = null): MobileComboCoreResult {
  const n = number.replace(/\D/g, '');
  if (n.length !== 10) throw new Error('need 10 digits');
  const core = analyseCore(n, birth, destiny);
  const remedyPlanets = comboRemedyPlanets(core);
  const advice: ComboAdvice = core.goodCombo
    ? (core.score >= 75 ? 'keep' : 'keep_remedies')
    : 'change';
  return { ...core, advice, remedyPlanets };
}

export function analyseMobileCombo(number: string, birth: number | null = null, destiny: number | null = null): MobileComboResult {
  const n = number.replace(/\D/g, '');
  if (n.length !== 10) throw new Error('need 10 digits');
  const core = analyseCore(n, birth, destiny);
  const endings = !core.goodCombo ? luckyEndings(n, birth, destiny) : [];
  const advice: ComboAdvice = core.goodCombo
    ? (core.score >= 75 ? 'keep' : 'keep_remedies')
    : (endings.length ? 'modify' : 'change');
  const patterns = luckyPatterns(birth, destiny, 4, Number(n.slice(-4)) || 7);
  const remedyPlanets = comboRemedyPlanets(core);
  return { ...core, endings, advice, patterns, remedyPlanets };
}

export const PLANET_REMEDY: Record<number, {
  mantra: string;
  day: [string, string];
  colour: [string, string];
  gem: [string, string];
  daan: [string, string];
  act: [string, string];
}> = {
  1: { mantra: 'ॐ घृणि सूर्याय नमः', day: ['Sunday', 'रविवार'], colour: ['Gold / orange', 'सुनहरा / नारंगी'], gem: ['Ruby', 'माणिक'], daan: ['Wheat, jaggery, copper', 'गेहूँ, गुड़, ताँबा'], act: ['Offer water to the rising Sun', 'उगते सूर्य को जल दें'] },
  2: { mantra: 'ॐ सों सोमाय नमः', day: ['Monday', 'सोमवार'], colour: ['White', 'सफ़ेद'], gem: ['Pearl', 'मोती'], daan: ['Rice, milk', 'चावल, दूध'], act: ['Water on the Shivling', 'शिवलिंग पर जल'] },
  3: { mantra: 'ॐ ग्रां ग्रीं ग्रौं सः गुरवे नमः', day: ['Thursday', 'गुरुवार'], colour: ['Yellow', 'पीला'], gem: ['Yellow Sapphire', 'पुखराज'], daan: ['Chana dal, turmeric', 'चने की दाल, हल्दी'], act: ['Respect elders and teachers', 'बड़ों और गुरुओं का सम्मान'] },
  4: { mantra: 'ॐ रां राहवे नमः', day: ['Saturday', 'शनिवार'], colour: ['Smoky blue / grey', 'धुँधला नीला / ग्रे'], gem: ['Hessonite (Gomed)', 'गोमेद'], daan: ['Mustard, blankets', 'सरसों, कंबल'], act: ['No big decisions at night', 'रात में बड़े फ़ैसले न लें'] },
  5: { mantra: 'ॐ बुं बुधाय नमः', day: ['Wednesday', 'बुधवार'], colour: ['Green', 'हरा'], gem: ['Emerald', 'पन्ना'], daan: ['Green moong', 'हरी मूँग'], act: ['Green fodder to cows', 'गाय को हरा चारा'] },
  6: { mantra: 'ॐ शुं शुक्राय नमः', day: ['Friday', 'शुक्रवार'], colour: ['White / pink', 'सफ़ेद / गुलाबी'], gem: ['Diamond or Opal', 'हीरा या ओपल'], daan: ['Sweets, perfume', 'मिठाई, इत्र'], act: ['Lakshmi puja', 'लक्ष्मी पूजा'] },
  7: { mantra: 'ॐ कें केतवे नमः', day: ['Tuesday', 'मंगलवार'], colour: ['Brown / multicolour', 'भूरा / रंग-बिरंगा'], gem: ["Cat's Eye", 'लहसुनिया'], daan: ['Blankets; feed dogs', 'कंबल; कुत्तों को भोजन'], act: ['Ganesha puja', 'गणेश पूजा'] },
  8: { mantra: 'ॐ शं शनैश्चराय नमः', day: ['Saturday', 'शनिवार'], colour: ['Black / dark blue', 'काला / गहरा नीला'], gem: ['Blue Sapphire (only after a trial)', 'नीलम (केवल परीक्षण के बाद)'], daan: ['Mustard oil, black sesame', 'सरसों का तेल, काले तिल'], act: ['Serve the needy', 'ज़रूरतमंदों की सेवा'] },
  9: { mantra: 'ॐ क्रां क्रीं क्रौं सः भौमाय नमः', day: ['Tuesday', 'मंगलवार'], colour: ['Red', 'लाल'], gem: ['Red Coral', 'मूँगा'], daan: ['Red lentils, jaggery', 'मसूर दाल, गुड़'], act: ['Recite Hanuman Chalisa', 'हनुमान चालीसा पढ़ें'] },
};

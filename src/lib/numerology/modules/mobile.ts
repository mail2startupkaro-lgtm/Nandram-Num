/** 4.3 Mobile number numerology – House-method Mobile Number Combination engine (Acharya Nandram). */
import { digitsOf, NumerologyInputError, reduce } from '../core/reduce';
import { combinedRelations, relationOf } from '../data/relations';
import { compoundCategory, SCORING, type CompoundCategory } from '../data/tables';
import {
  analyseMobileComboCore, BAD_COMBO_PAIRS, comboRelation, GOOD_COMBO_PAIRS, GOOD_COMPOUNDS, type CompLastClass,
} from '../../mobile-advanced/combo';

/** Accepts +91 / 0-prefixed / spaced input; returns the 10-digit Indian mobile number. */
export function normalizeIndianMobile(raw: string): string {
  let d = raw.replace(/\D/g, '');
  // International / trunk prefixes: 0091…, 091…, +91 0…, 91…, 0…
  if (d.length === 14 && d.startsWith('0091')) d = d.slice(4);
  if (d.length === 13 && (d.startsWith('091') || d.startsWith('910'))) d = d.slice(3);
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (!/^[6-9]\d{9}$/.test(d)) throw new NumerologyInputError('MOBILE_INVALID', 'Enter a valid 10-digit Indian mobile number starting with 6–9.');
  return d;
}

export function verdictFor(score: number): string {
  return SCORING.verdicts.find((v) => score >= v.min)!.label;
}

/** Mobile totals (single + favourable compounds 19–72) that suit a person – used by identifier (vehicle/house) and lucky-number finder. */
export function mobileIdealTotals(moolank: number, bhagyank: number) {
  const rel = combinedRelations([moolank, bhagyank]);
  let idealTotals = rel.friendly.filter((n) => ![4, 8].includes(n) || [moolank, bhagyank].includes(n));
  if (idealTotals.length === 0) idealTotals = rel.neutral.filter((n) => ![4, 8].includes(n));
  const idealCompounds: number[] = [];
  for (let c = 19; c <= 72; c++) if (idealTotals.includes(reduce(c).value) && compoundCategory(c) === 'favourable') idealCompounds.push(c);
  return { idealTotals, idealCompounds };
}

export interface MobileContext {
  moolank: number;
  bhagyank: number;
  /** Numbers missing from the person's Lo Shu grid. */
  missingNumbers: number[];
}

const compClassToCategory = (c: CompLastClass): CompoundCategory => (c === 'good' ? 'favourable' : c === 'bad' ? 'unfavourable' : 'mixed');

export function analyseMobile(raw: string, ctx: MobileContext) {
  const number = normalizeIndianMobile(raw);
  const digits = digitsOf(number);
  const total = reduce(digits.reduce((a, b) => a + b, 0));
  const combo = analyseMobileComboCore(number, ctx.moolank, ctx.bhagyank);
  const relB = combo.relDestiny ?? 'neutral';
  const relM = combo.relBirth ?? 'neutral';
  const category = compClassToCategory(combo.compClass);

  const pairs = combo.pairs.map((p) => ({
    position: p.pos,
    pair: p.pair,
    kind: (p.type === 'good' ? 'supportive' : p.type === 'bad' ? 'malefic' : 'neutral') as 'supportive' | 'malefic' | 'neutral',
    last4: p.last4,
    points: p.points,
    en: p.en,
    hi: p.hi,
    remEn: p.remEn,
    remHi: p.remHi,
  }));
  const malefic = pairs.filter((p) => p.kind === 'malefic');
  const conflict: typeof pairs = [];
  const repeating = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => combo.counts[d] >= 3).map((d) => ({ digit: d, count: combo.counts[d] }));
  const zeros = combo.zeros;
  const filled = ctx.missingNumbers.filter((n) => combo.counts[n] > 0);
  const last4Digits = digits.slice(-4);
  const last4 = reduce(last4Digits.reduce((a, b) => a + b, 0));
  const last4Rel = comboRelation(last4.value, ctx.bhagyank);

  const rootPts = combo.rootClass === 'good' ? 12 : combo.rootClass === 'weak' ? -15 : 0;
  const compPts = combo.compClass === 'good' ? 6 : combo.compClass === 'bad' ? -8 : 0;
  const lastPts = combo.lastClass === 'good' ? 4 : combo.lastClass === 'bad' ? -8 : 0;
  const repeatPts = combo.repeats.reduce((s, r) => s + r.points, 0);
  const zeroPts = zeros > 1 ? -4 * (zeros - 1) : 0;
  const relBirthPts = relM === 'friend' ? 5 : relM === 'enemy' ? -8 : 0;
  const relDestinyPts = relB === 'friend' ? 5 : relB === 'enemy' ? -8 : 0;

  const breakdown: Record<string, number> = {
    base: 65,
    goodPairs: 8 * combo.nGood,
    badPairs: -15 * combo.nBad,
    last4BadPairs: -10 * combo.nBad4,
    root: rootPts,
    compound: compPts,
    lastDigit: lastPts,
    repeats: repeatPts,
    zeros: zeroPts,
    birthRelation: relBirthPts,
    destinyRelation: relDestinyPts,
    capAdjustment: combo.score - combo.raw,
  };
  for (const k of Object.keys(breakdown)) breakdown[k] = breakdown[k] || 0; // normalise -0

  const score = combo.score;
  const verdict = combo.goodCombo ? (score >= 75 ? 'Highly Lucky' : 'Supportive') : 'Needs Change';

  // House-method suggestions: good roots (1, 3, 5, 6) not enemy of Moolank/Bhagyank, good compounds, good/bad pairs
  const goodRoots = [1, 3, 5, 6].filter((n) => comboRelation(n, ctx.moolank) !== 'enemy' && comboRelation(n, ctx.bhagyank) !== 'enemy');
  const idealTotals = goodRoots.length ? goodRoots : [5];
  const allGoodCompounds = [...GOOD_COMPOUNDS].sort((a, b) => a - b);
  const matchingCompounds = allGoodCompounds.filter((c) => idealTotals.includes(reduce(c).value));
  const idealCompounds = matchingCompounds.length ? matchingCompounds : allGoodCompounds;
  const goodPairs = Object.keys(GOOD_COMBO_PAIRS);
  const avoidDigits = [...new Set([0, 4, 8, ...[1, 2, 3, 5, 6, 7, 9].filter((d) => comboRelation(d, ctx.bhagyank) === 'enemy')])].sort((a, b) => a - b);
  const avoidPairs = Object.keys(BAD_COMBO_PAIRS);

  const flags: string[] = [];
  if (malefic.length) flags.push('MALEFIC_PAIRS');
  if (zeros >= 2) flags.push('TOO_MANY_ZEROS');
  if (combo.repeats.length) flags.push('REPEATING_DIGITS');
  if (relB === 'enemy') flags.push('TOTAL_ENEMY_OF_BHAGYANK');

  return {
    module: 'mobile' as const,
    masked: `${number.slice(0, 2)}XXXXXX${number.slice(-2)}`,
    number, // mobile is stored per DPDP consent; Aadhaar is never returned (see aadhaar.ts)
    total: { compound: total.total, single: combo.root, master: total.master, category },
    relationWithBhagyank: relB,
    relationWithMoolank: relM,
    digitFrequency: combo.counts,
    repeatingDigits: repeating,
    zeroCount: zeros,
    pairs,
    maleficPairs: malefic.map((p) => p.pair),
    conflictPairs: conflict.map((p) => p.pair),
    missingNumbersFilled: filled,
    last4: { digits: last4Digits.join(''), compound: last4.total, single: last4.value, relationWithBhagyank: last4Rel },
    scoreBreakdown: breakdown,
    score,
    verdict,
    suggestion: { idealTotals, idealCompounds, favourableDigitPairs: goodPairs, avoidDigits, avoidPairs },
    flags,
    combo: {
      compound: combo.compound,
      compClass: combo.compClass,
      root: combo.root,
      rootClass: combo.rootClass,
      last: combo.last,
      lastClass: combo.lastClass,
      goodCombo: combo.goodCombo,
      checks: combo.checks,
      steps: combo.steps,
      raw: combo.raw,
      scoreBeforeCap: combo.scoreBeforeCap,
      nGood: combo.nGood,
      nBad: combo.nBad,
      nBad4: combo.nBad4,
      nNeutral: combo.nNeutral,
      advice: combo.advice,
      remedyPlanets: combo.remedyPlanets,
    },
  };
}
export type MobileResult = ReturnType<typeof analyseMobile>;

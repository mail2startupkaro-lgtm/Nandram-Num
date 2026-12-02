/**
 * Logo Analysis Agent (Numerology + Brand Design):
 * Combines real pixel/colour geometry analysis with AI Vision inspection (when configured)
 * and Chaldean/Vedic planetary numerology to audit shapes, typography, negative space, symmetry,
 * and brand colour harmony against the owner's Moolank, Bhagyank, Kua, and business name number.
 */
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { relationOf, type Relation } from '@/lib/numerology/data/relations';
import { planetOf } from '@/lib/numerology/data/planets';
import { configFromEnv, type LlmConfig } from '@/lib/narrative/providers/llm';
import { callVision, extractJson, type SigImage } from '@/lib/signature/agent';
import { decodeImageRgba } from '@/lib/pdf/render';

export type LogoLang = 'en' | 'hi';

export interface LogoColourHit {
  id: string;
  labelEn: string;
  labelHi: string;
  pct: number;
  planets: number[];
  relation: Relation;
}

export interface LogoPixelMetrics {
  width: number;
  height: number;
  aspectRatio: number;
  orientation: 'wide' | 'square' | 'tall';
  inkCoveragePct: number;
  leftRightSymmetry: number;
  upwardBalance: 'upward-lift' | 'balanced' | 'grounded';
  contrastScore: number;
  dominantColours: LogoColourHit[];
}

export interface LogoScores {
  colourHarmony: number;
  designClarity: number;
  geometryFit: number;
  overall: number;
}

export interface LogoAnalysisOutput {
  headline: string;
  summary: string;
  shapeSymbolism: string;
  typographyFeedback: string;
  colourAudit: string;
  strengths: string[];
  corrections: string[];
  idealBlueprint: string;
}

export interface LogoAgentResult {
  source: 'ai' | 'rules';
  model?: string;
  metrics: LogoPixelMetrics;
  scores: LogoScores;
  analysis: LogoAnalysisOutput;
}

const COLOUR_BUCKETS: {
  id: string;
  labelEn: string;
  labelHi: string;
  planets: number[];
}[] = [
  { id: 'gold', labelEn: 'Gold / Yellow', labelHi: 'सुनहरा / पीला', planets: [1, 3] },
  { id: 'orange', labelEn: 'Orange / Saffron', labelHi: 'नारंगी / केसरिया', planets: [1, 9] },
  { id: 'red', labelEn: 'Red / Maroon / Coral', labelHi: 'लाल / मैरून', planets: [9] },
  { id: 'green', labelEn: 'Green / Emerald / Teal', labelHi: 'हरा / फ़िरोज़ी', planets: [5] },
  { id: 'blue', labelEn: 'Blue / Navy', labelHi: 'नीला / नेवी', planets: [4, 8] },
  { id: 'purple', labelEn: 'Purple / Violet', labelHi: 'बैंगनी', planets: [7, 6] },
  { id: 'black', labelEn: 'Black / Charcoal', labelHi: 'काला / चारकोल', planets: [8] },
  { id: 'grey', labelEn: 'Silver / Grey', labelHi: 'सिल्वर / स्लेटी', planets: [2, 7] },
  { id: 'white', labelEn: 'White / Cream', labelHi: 'सफ़ेद / क्रीम', planets: [2, 6] },
];

function classifyPixel(r: number, g: number, b: number): string {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;

  if (delta < 24) {
    if (lum < 68) return 'black';
    if (lum > 205) return 'white';
    return 'grey';
  }
  let h = 0;
  if (max === r) h = ((g - b) / delta) % 6;
  else if (max === g) h = (b - r) / delta + 2;
  else h = (r - g) / delta + 4;
  h = Math.round(h * 60);
  if (h < 0) h += 360;

  if (h < 18 || h >= 335) return 'red';
  if (h < 42) return lum > 170 && delta > 70 ? 'gold' : 'orange';
  if (h < 72) return 'gold';
  if (h < 165) return 'green';
  if (h < 252) return 'blue';
  return 'purple';
}

/** Measures composition, symmetry, contrast, negative space, and dominant colours directly from RGBA pixels. */
export function analyseLogoPixels(
  rgba: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  brandNumber = 1,
): LogoPixelMetrics {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  // Estimate background colour from perimeter samples
  let bgR = 0, bgG = 0, bgB = 0, bgCount = 0;
  const stepX = Math.max(1, Math.floor(safeW / 32));
  const stepY = Math.max(1, Math.floor(safeH / 32));
  for (let y = 0; y < safeH; y += stepY) {
    for (let x = 0; x < safeW; x += stepX) {
      if (x !== 0 && y !== 0 && x + stepX < safeW && y + stepY < safeH) continue;
      const i = (y * safeW + x) * 4;
      if ((rgba[i + 3] ?? 255) < 40) continue;
      bgR += rgba[i]; bgG += rgba[i + 1]; bgB += rgba[i + 2]; bgCount++;
    }
  }
  if (bgCount > 0) {
    bgR /= bgCount; bgG /= bgCount; bgB /= bgCount;
  } else {
    bgR = 255; bgG = 255; bgB = 255;
  }

  let fgCount = 0;
  let totalSampled = 0;
  let contrastSum = 0;
  let topWeight = 0;
  let bottomWeight = 0;
  let symPairs = 0;
  let symMatches = 0;
  const counts: Record<string, number> = {};

  const sampleStep = Math.max(1, Math.floor(Math.max(safeW, safeH) / 140));
  const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

  const isFgAt = (x: number, y: number) => {
    const idx = (y * safeW + x) * 4;
    const a = rgba[idx + 3] ?? 255;
    if (a < 40) return false;
    if (bgCount === 0) return a >= 120;
    const dist = Math.abs(rgba[idx] - bgR) + Math.abs(rgba[idx + 1] - bgG) + Math.abs(rgba[idx + 2] - bgB);
    return dist > 75;
  };

  for (let y = 0; y < safeH; y += sampleStep) {
    for (let x = 0; x < safeW; x += sampleStep) {
      totalSampled++;
      if (!isFgAt(x, y)) continue;
      fgCount++;
      const idx = (y * safeW + x) * 4;
      const r = rgba[idx], g = rgba[idx + 1], b = rgba[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      contrastSum += Math.abs(lum - bgLum);
      if (y < safeH / 2) topWeight++;
      else bottomWeight++;
      const bucket = classifyPixel(r, g, b);
      counts[bucket] = (counts[bucket] ?? 0) + 1;

      if (x < safeW / 2) {
        symPairs++;
        if (isFgAt(safeW - 1 - x, y)) symMatches++;
      }
    }
  }

  const ratio = Number((safeW / safeH).toFixed(2));
  const orientation: LogoPixelMetrics['orientation'] = ratio >= 1.45 ? 'wide' : ratio <= 0.72 ? 'tall' : 'square';
  const inkCoveragePct = totalSampled > 0 ? Math.round((fgCount / totalSampled) * 100) : 0;
  const leftRightSymmetry = symPairs > 0 ? Math.round((symMatches / symPairs) * 100) : 50;
  const topShare = fgCount > 0 ? topWeight / fgCount : 0.5;
  const upwardBalance: LogoPixelMetrics['upwardBalance'] =
    topShare >= 0.56 ? 'upward-lift' : topShare <= 0.42 ? 'grounded' : 'balanced';
  const contrastScore = fgCount > 0 ? Math.min(100, Math.round((contrastSum / fgCount / 160) * 100)) : 50;

  const dominantColours: LogoColourHit[] = Object.entries(counts)
    .sort((a, z) => z[1] - a[1])
    .slice(0, 4)
    .map(([id, n]) => {
      const def = COLOUR_BUCKETS.find((b) => b.id === id) ?? COLOUR_BUCKETS[0];
      const rels = def.planets.map((p) => relationOf(brandNumber, p));
      const relation: Relation = rels.includes('friend') ? 'friend' : rels.includes('neutral') ? 'neutral' : 'enemy';
      return {
        id,
        labelEn: def.labelEn,
        labelHi: def.labelHi,
        pct: fgCount > 0 ? Math.max(1, Math.round((n / fgCount) * 100)) : 0,
        planets: def.planets,
        relation,
      };
    });

  return {
    width: safeW,
    height: safeH,
    aspectRatio: ratio,
    orientation,
    inkCoveragePct,
    leftRightSymmetry,
    upwardBalance,
    contrastScore,
    dominantColours,
  };
}

export function scoreLogoAlignment(
  m: LogoPixelMetrics,
  ctx: { brandNumber: number; bhagyank: number; avoidNums: number[] },
): LogoScores {
  let colourScore = 72;
  if (m.dominantColours.length) {
    let weighted = 0;
    let totalW = 0;
    for (const c of m.dominantColours) {
      const relB = c.planets.some((p) => relationOf(ctx.bhagyank, p) === 'friend') ? 95 : 70;
      const base = c.relation === 'friend' ? 96 : c.relation === 'neutral' ? 72 : 42;
      const avoidPenalty = c.planets.some((p) => ctx.avoidNums.includes(p)) ? 14 : 0;
      const s = Math.max(25, Math.round((base * 0.65 + relB * 0.35) - avoidPenalty));
      weighted += s * c.pct;
      totalW += c.pct;
    }
    colourScore = Math.round(weighted / Math.max(1, totalW));
  }

  // Ideal negative space is 12–48%; crisp contrast > 60
  const densityScore =
    m.inkCoveragePct >= 10 && m.inkCoveragePct <= 50 ? 92
      : m.inkCoveragePct >= 6 && m.inkCoveragePct <= 65 ? 76
        : 58;
  const designClarity = Math.round(densityScore * 0.45 + m.contrastScore * 0.55);

  // Geometry fit: symmetry + balanced proportions for the brand planet
  const symScore = Math.min(100, Math.max(45, m.leftRightSymmetry + 22));
  const liftBonus = m.upwardBalance === 'upward-lift' || m.upwardBalance === 'balanced' ? 88 : 74;
  const geometryFit = Math.round(symScore * 0.55 + liftBonus * 0.45);

  const overall = Math.round(colourScore * 0.45 + designClarity * 0.3 + geometryFit * 0.25);
  return { colourHarmony: colourScore, designClarity, geometryFit, overall };
}

const VisionOutputSchema = z.object({
  headline: z.string().min(4).max(180),
  summary: z.string().min(20).max(1500),
  shapeSymbolism: z.string().min(10).max(800),
  typographyFeedback: z.string().min(10).max(800),
  colourAudit: z.string().min(10).max(800),
  strengths: z.array(z.string().max(260)).min(1).max(6),
  corrections: z.array(z.string().max(280)).min(1).max(6),
  idealBlueprint: z.string().min(15).max(800),
});

const PLANET_SHAPE_GUIDE: Record<number, { en: string; hi: string }> = {
  1: { en: 'clean circle, sunburst, crown or bold rising emblem (Sun)', hi: 'स्वच्छ वृत्त, सूर्य-किरण, मुकुट या ऊर्ध्वगामी चिह्न (सूर्य)' },
  2: { en: 'fluid crescent, wave or soft symmetrical curves (Moon)', hi: 'कोमल अर्धचंद्र, लहर या संतुलित वक्र (चंद्र)' },
  3: { en: 'upward triangle, open book, leaf or pillar of wisdom (Jupiter)', hi: 'ऊपर की ओर त्रिभुज, खुली पुस्तक, पत्ती या स्तंभ (गुरु)' },
  4: { en: 'precision square, geometric grid or structured monogram (Rahu)', hi: 'सटीक वर्ग, ज्यामितीय ग्रिड या आधुनिक मोनोग्राम (राहु)' },
  5: { en: 'dynamic arrow, swoosh or interconnected links (Mercury)', hi: 'गतिशील तीर, घुमाव या जुड़े हुए चिह्न (बुध)' },
  6: { en: 'refined floral symmetry, diamond or balanced crest (Venus)', hi: 'संतुलित पुष्प समरूपता, हीरा या कलात्मक क्रेस्ट (शुक्र)' },
  7: { en: 'minimal single-line icon or lotus / spiritual geometry (Ketu)', hi: 'न्यूनतम एक-रेखा आकृति या कमल / सूक्ष्म ज्यामिति (केतु)' },
  8: { en: 'solid architectural shield, octagon or heavy pillar (Saturn)', hi: 'मज़बूत ढाल, अष्टकोण या ठोस स्तंभ (शनि)' },
  9: { en: 'sharp upward chevron, torch, star or shield (Mars)', hi: 'तीक्ष्ण ऊर्ध्वगामी शेवरॉन, मशाल या ढाल (मंगल)' },
};

function rulesLogoAnalysis(
  input: {
    brandName: string;
    businessType?: string;
    location?: string;
    tagline?: string;
    brandColoursText?: string;
    brandNumber: number;
    ownerName: string;
    moolank: number;
    bhagyank: number;
    kuaSuccess: string;
    avoidNums: number[];
    lang: LogoLang;
  },
  m: LogoPixelMetrics,
  scores: LogoScores,
): LogoAnalysisOutput {
  const hi = input.lang === 'hi';
  const bp = planetOf(input.brandNumber);
  const goodCols = bp.colours.slice(0, 3).join(', ');
  const topCols = m.dominantColours.map((c) => (hi ? `${c.labelHi} (${c.pct}%)` : `${c.labelEn} (${c.pct}%)`)).join(', ');
  const clashing = m.dominantColours.filter((c) => c.relation === 'enemy');
  const supporting = m.dominantColours.filter((c) => c.relation === 'friend');

  if (hi) {
    return {
      headline: `${input.brandName} लोगो विश्लेषण — समग्र स्कोर ${scores.overall}/100 (${bp.name} ग्रह के अनुरूप)`,
      summary: `आपके अपलोड किए गए लोगो का आकार (${m.orientation === 'wide' ? 'चौड़ा वर्डमार्क' : m.orientation === 'tall' ? 'ऊँचा स्टैक्ड लेआउट' : 'वर्गाकार प्रतीक'}), रंग संतुलन (${scores.colourHarmony}/100) और डिज़ाइन स्पष्टता (${scores.designClarity}/100) का विश्लेषण मालिक के मूलांक ${input.moolank}, भाग्यांक ${input.bhagyank} और ब्रांड अंक ${input.brandNumber} के साथ किया गया है।`,
      shapeSymbolism: `लोगो में समरूपता ${m.leftRightSymmetry}% और ऊर्ध्व-संतुलन "${m.upwardBalance === 'upward-lift' ? 'ऊपर उठता हुआ (विकासोन्मुख)' : m.upwardBalance === 'grounded' ? 'नीचे स्थिर आधार' : 'संतुलित'}" है। अंक ${input.brandNumber} के लिए ${PLANET_SHAPE_GUIDE[input.brandNumber]?.hi ?? bp.name} आकृतियाँ श्रेष्ठ परिणाम देती हैं।`,
      typographyFeedback: `नेगेटिव स्पेस / घनत्व ${m.inkCoveragePct}% और कॉन्ट्रास्ट स्कोर ${m.contrastScore}/100 है। ${m.inkCoveragePct > 50 ? 'डिज़ाइन थोड़ा भारी है — चारों ओर खुली जगह बढ़ाएँ ताकि छोटे मोबाइल आइकन और साइनबोर्ड पर अक्षर साफ़ दिखें।' : m.contrastScore < 60 ? 'रंग और पृष्ठभूमि का कॉन्ट्रास्ट बढ़ाएँ ताकि नाम दूर से साफ़ पढ़ा जा सके।' : 'लोगो में स्वच्छ रिक्त स्थान और अच्छी पठनीयता है।'}`,
      colourAudit: topCols
        ? `पहचाने गए मुख्य रंग: ${topCols}। ${supporting.length ? `अनुकूल रंग (${supporting.map((x) => x.labelHi).join(', ')}) ब्रांड ऊर्जा को बढ़ाते हैं। ` : ''}${clashing.length ? `सावधानी: ${clashing.map((x) => x.labelHi).join(', ')} ब्रांड अंक ${input.brandNumber} के विरोधी हैं — इनका अनुपात कम रखें।` : `ब्रांड ग्रह ${bp.name} के मुख्य रंग (${goodCols}) मुख्य बैकग्राउंड या प्रतीक में रखें।`}`
        : `ब्रांड अंक ${input.brandNumber} के लिए शुभ रंग: ${goodCols}।`,
      strengths: [
        `लोगो कॉन्ट्रास्ट व दृश्य स्पष्टता: ${scores.designClarity}/100`,
        `बाएँ-दाएँ संरचनात्मक संतुलन: ${m.leftRightSymmetry}%`,
        supporting.length
          ? `${supporting.map((x) => x.labelHi).join(', ')} ब्रांड अंक ${input.brandNumber} के अनुकूल हैं`
          : `स्पष्ट वर्गाकार/आयताकार फ्रेम व्यवसाय पहचान को स्थिरता देता है`,
      ],
      corrections: [
        clashing.length
          ? `${clashing.map((x) => x.labelHi).join(', ')} को मुख्य प्रतीक से हटाकर केवल छोटे बॉर्डर तक सीमित करें और ${goodCols} जोड़ें।`
          : `प्रमुख आइकन या पहले अक्षर में ${goodCols} का हल्का स्पर्श शामिल करें।`,
        m.upwardBalance === 'grounded'
          ? 'प्रतीक या अक्षरों में हल्का ऊपर की ओर बढ़ता हुआ कोण/तीर जोड़ें ताकि विकास की ऊर्जा सक्रिय हो।'
          : 'मुख्य लोगो चिह्न को बिना बंद बॉक्स या काटती रेखा के खुला और स्पष्ट रखें।',
        input.tagline
          ? `टैगलाइन “${input.tagline}” को ब्रांड नाम के ठीक नीचे छोटे, साफ़ फ़ॉन्ट में रखें।`
          : 'विज़िटिंग कार्ड, वेबसाइट हेडर और साइनबोर्ड के लिए एक ही मास्टर वेक्टर फ़ाइल का उपयोग करें।',
      ],
      idealBlueprint: `ब्रांड अंक ${input.brandNumber} (${bp.name}) के लिए आदर्श लोगो: ${PLANET_SHAPE_GUIDE[input.brandNumber]?.hi ?? ''}, मुख्य रंग ${goodCols}, और साइनबोर्ड ${input.kuaSuccess} दिशा की ओर।`,
    };
  }

  return {
    headline: `${input.brandName} Logo Audit — ${scores.overall}/100 Overall (${bp.name} Alignment)`,
    summary: `We evaluated your uploaded logo (${m.orientation} layout, ${m.width}×${m.height}px) across design clarity (${scores.designClarity}/100), colour harmony (${scores.colourHarmony}/100), and geometric symmetry (${m.leftRightSymmetry}%) aligned to ${input.ownerName}'s Mulank ${input.moolank}, Bhagyank ${input.bhagyank}, and Brand Number ${input.brandNumber}.`,
    shapeSymbolism: `Left-right visual balance measures ${m.leftRightSymmetry}% with "${m.upwardBalance === 'upward-lift' ? 'upward momentum' : m.upwardBalance === 'grounded' ? 'grounded base weighting' : 'balanced composition'}". For Brand Number ${input.brandNumber}, ${PLANET_SHAPE_GUIDE[input.brandNumber]?.en ?? bp.name} motifs generate the strongest subconscious trust.`,
    typographyFeedback: `Foreground ink density is ${m.inkCoveragePct}% with a contrast score of ${m.contrastScore}/100. ${m.inkCoveragePct > 50 ? 'The mark feels slightly dense — add breathing room around letters so it scales cleanly on mobile favicons and shopfront signs.' : m.contrastScore < 60 ? 'Boost foreground-to-background contrast so the business name remains effortless to read from a distance.' : 'Clean negative space and strong figure-ground contrast support clear brand recall.'}`,
    colourAudit: topCols
      ? `Detected dominant colours: ${topCols}. ${supporting.length ? `Harmonious colours (${supporting.map((x) => x.labelEn).join(', ')}) naturally reinforce Brand Planet ${bp.name}. ` : ''}${clashing.length ? `Watch-out: ${clashing.map((x) => x.labelEn).join(', ')} clash with Brand Number ${input.brandNumber} — reduce their surface area.` : `Keeping ${goodCols} dominant strengthens financial and client flow.`}`
      : `Recommended Brand Number ${input.brandNumber} colours: ${goodCols}.`,
    strengths: [
      `Design clarity & readability score: ${scores.designClarity}/100`,
      `Horizontal visual symmetry: ${m.leftRightSymmetry}%`,
      supporting.length
        ? `${supporting.map((x) => x.labelEn).join(', ')} aligns directly with Brand Planet ${bp.name}`
        : `Clean aspect ratio (${m.aspectRatio}:1) adapts well across digital headers and print`,
    ],
    corrections: [
      clashing.length
        ? `Replace or tone down ${clashing.map((x) => x.labelEn).join(', ')} in the primary mark and foreground ${goodCols}.`
        : `Highlight the main emblem or initial letter with ${goodCols} accents.`,
      m.upwardBalance === 'grounded'
        ? 'Introduce a subtle upward flow or ascending stroke to lift expansion energy and customer attraction.'
        : 'Keep the emblem free of heavy enclosing boxes or lines striking across the brand name.',
      input.tagline
        ? `Anchor your tagline (“${input.tagline}”) beneath the main wordmark in light, spacious uppercase tracking.`
        : 'Standardise this layout across signboards, invoices, social avatars, and packaging for steady recall.',
    ],
    idealBlueprint: `Ideal Numerology + Design blueprint for ${input.brandName}: ${PLANET_SHAPE_GUIDE[input.brandNumber]?.en ?? ''} in ${goodCols}, placed with signboard facing ${input.kuaSuccess}.`,
  };
}

const decodedPixelCache = new Map<string, Promise<{ width: number; height: number; rgba: Uint8Array }>>();
const logoResultCache = new Map<string, { at: number; res: LogoAgentResult }>();
const LOGO_CACHE_TTL = 10 * 60_000;

async function decodeLogoCached(dataUrl: string) {
  const key = createHash('sha256').update(dataUrl).digest('hex');
  let p = decodedPixelCache.get(key);
  if (!p) {
    if (decodedPixelCache.size > 40) decodedPixelCache.delete(decodedPixelCache.keys().next().value as string);
    p = decodeImageRgba(dataUrl).catch((e) => {
      decodedPixelCache.delete(key);
      throw e;
    });
    decodedPixelCache.set(key, p);
  }
  return p;
}

/** Runs the full Logo Analysis Agent (pixel measurement + optional AI Vision + Numerology alignment). */
export async function runLogoAgent(
  input: {
    logoImage: string;
    brandName: string;
    businessType?: string;
    location?: string;
    tagline?: string;
    brandColoursText?: string;
    brandNumber: number;
    ownerName: string;
    moolank: number;
    bhagyank: number;
    kuaSuccess: string;
    avoidNums: number[];
    lang: LogoLang;
  },
  opts: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch } = {},
): Promise<LogoAgentResult> {
  const resKey = !opts.fetchImpl ? createHash('sha256').update(JSON.stringify(input)).digest('hex') : '';
  if (resKey) {
    const hit = logoResultCache.get(resKey);
    if (hit && Date.now() - hit.at < LOGO_CACHE_TTL) return structuredClone(hit.res);
  }

  const px = await decodeLogoCached(input.logoImage);
  const metrics = analyseLogoPixels(px.rgba, px.width, px.height, input.brandNumber);
  const scores = scoreLogoAlignment(metrics, {
    brandNumber: input.brandNumber,
    bhagyank: input.bhagyank,
    avoidNums: input.avoidNums,
  });

  const cfg: LlmConfig = configFromEnv(opts.env ?? process.env);
  const fetchImpl = opts.fetchImpl ?? fetch;
  const mt = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(input.logoImage);

  if (mt && cfg.provider !== 'template' && cfg.apiKey) {
    try {
      const bp = planetOf(input.brandNumber);
      const system = `You are a senior Brand Design Director & Vedic/Chaldean Numerologist advising Acharya Nandram's client.
Inspect the attached business logo image closely AND combine visual design critique (symbolism, geometry, negative space, typography, scalability, brand colour palette, upward vs stagnant energy) with the owner's Numerology numbers.
Reply with ONE JSON object strictly matching:
{"headline":"...","summary":"2-4 sentences","shapeSymbolism":"...","typographyFeedback":"...","colourAudit":"...","strengths":["..."],"corrections":["..."],"idealBlueprint":"..."}
Write every text value in ${input.lang === 'hi' ? 'natural Hindi (Devanagari)' : 'clear, warm English'}. Never mention AI, models, or software.`;

      const prompt = [
        `Brand Name: ${input.brandName} (Chaldean Brand Number: ${input.brandNumber} – Planet ${bp.name}; favourable colours: ${bp.colours.join(', ')})`,
        input.businessType ? `Business Category: ${input.businessType}` : '',
        input.location ? `Business Location: ${input.location}` : '',
        input.tagline ? `Tagline: ${input.tagline}` : '',
        `Owner: ${input.ownerName} (Mulank ${input.moolank}, Bhagyank ${input.bhagyank}, Success Direction ${input.kuaSuccess}, Avoid numbers: ${input.avoidNums.join(', ') || 'none'})`,
        `Measured Pixel Metrics: ${metrics.width}x${metrics.height} (${metrics.orientation}, aspect ${metrics.aspectRatio}), ink density ${metrics.inkCoveragePct}%, left-right symmetry ${metrics.leftRightSymmetry}%, contrast ${metrics.contrastScore}/100, vertical energy ${metrics.upwardBalance}.`,
        `Measured Dominant Colours: ${metrics.dominantColours.map((c) => `${c.labelEn} (${c.pct}%, ${c.relation} to Brand Planet)`).join('; ') || 'none'}.`,
        `Calculated Logo Scores: Overall ${scores.overall}/100, Colour Harmony ${scores.colourHarmony}/100, Design Clarity ${scores.designClarity}/100, Geometry Fit ${scores.geometryFit}/100.`,
      ].filter(Boolean).join('\n');

      const images: SigImage[] = [{ mediaType: mt[1] as SigImage['mediaType'], base64: mt[2] }];
      const raw = await callVision(cfg, cfg.model, system, prompt, images, fetchImpl);
      const parsed = VisionOutputSchema.parse(extractJson(raw));
      const out: LogoAgentResult = { source: 'ai', model: cfg.model, metrics, scores, analysis: parsed };
      if (resKey) {
        if (logoResultCache.size > 60) logoResultCache.delete(logoResultCache.keys().next().value as string);
        logoResultCache.set(resKey, { at: Date.now(), res: structuredClone(out) });
      }
      return out;
    } catch (e) {
      console.warn('[logo-agent] Vision inspection fallback to rules:', e instanceof Error ? e.message : e);
    }
  }

  return {
    source: 'rules',
    metrics,
    scores,
    analysis: rulesLogoAnalysis(input, metrics, scores),
  };
}

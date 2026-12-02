/** Signature analysis: pixel measurements on synthetic signatures, numerology facts and the offline analyst. */
import { describe, expect, it, vi } from 'vitest';
import { classifyMetrics, combineSamples, consistencyScore, measureMultiPass, measureSignature, type GrayImage } from '@/lib/signature/measure';
import { signatureNumbers, signingVariants } from '@/lib/signature/numbers';
import { effectiveFeatures, engineScores, fuseFeatures, ruleBasedAnalysis, runSignatureAgent, AnalysisSchema } from '@/lib/signature/agent';
import { buildSignatureReportHtml } from '@/lib/signature/report';
import { humanise } from '@/lib/signature/humanise';
import { resolveTheme, DEFAULT_BRANDING } from '@/lib/pdf/themes';
import { parseDate } from '@/lib/numerology';

/** Draws a fake handwritten line: `n` letter strokes with a slant, on a baseline at `angle`°, plus optional extras. */
function fake(o: { angle?: number; slant?: number; n?: number; underline?: boolean; through?: boolean; dot?: boolean; bigFirst?: boolean; endUp?: boolean } = {}): GrayImage {
  const W = 900, H = 360, data = new Uint8Array(W * H).fill(250);
  const dot = (x: number, y: number, r = 2.5) => { for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) if (xx >= 0 && yy >= 0 && xx < W && yy < H && (xx - x) ** 2 + (yy - y) ** 2 <= r * r) data[yy * W + xx] = 25; };
  const line = (x0: number, y0: number, x1: number, y1: number, r = 2.5) => { const L = Math.hypot(x1 - x0, y1 - y0); for (let i = 0; i <= L; i += 0.7) dot(x0 + ((x1 - x0) * i) / L, y0 + ((y1 - y0) * i) / L, r); };
  const tA = Math.tan(((o.angle ?? 0) * Math.PI) / 180), tS = Math.tan(((o.slant ?? 0) * Math.PI) / 180);
  const n = o.n ?? 14, x0 = 120, step = 42, base = 220;
  const by = (x: number) => base - (x - x0) * tA;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step, h = i === 0 && o.bigFirst ? 120 : i % 3 === 1 ? 70 : 40;
    line(x, by(x), x + h * tS, by(x) - h);                       // up-stroke
    line(x + h * tS, by(x) - h, x + step * 0.6, by(x + step * 0.6)); // down-stroke to the next letter
  }
  const xEnd = x0 + n * step;
  if (o.endUp) line(xEnd - 10, by(xEnd - 10), xEnd + 50, by(xEnd + 50) - 45);
  if (o.underline) line(x0, by(x0) + 30, xEnd, by(xEnd) + 30, 2.2);
  if (o.through) line(x0 - 10, by(x0) - 22, xEnd, by(xEnd) - 22, 2.2);
  if (o.dot) dot(xEnd + 80, by(xEnd) - 4, 5);
  return { width: W, height: H, data };
}
const cls = (o: Parameters<typeof fake>[0]) => classifyMetrics(measureSignature(fake(o)), 14);

describe('signature measurements', () => {
  it('reads a rising, a falling and a straight baseline', () => {
    expect(measureSignature(fake({ angle: 10 })).baseline.angle).toBeGreaterThan(6);
    expect(measureSignature(fake({ angle: -10 })).baseline.angle).toBeLessThan(-6);
    expect(Math.abs(measureSignature(fake({})).baseline.angle)).toBeLessThan(3);
    expect(cls({ angle: 10 }).baseline.option).toBe('rising');
    expect(cls({ angle: -10 }).baseline.option).toBe('falling');
  });
  it('reads right and left slant relative to the baseline', () => {
    expect(cls({ slant: 25 }).slant.option).toBe('right');
    expect(cls({ slant: -25 }).slant.option).toBe('left');
    expect(cls({ slant: 0 }).slant.option).toBe('upright');
  });
  it('tells an underline from a stroke cutting through the name', () => {
    expect(cls({ underline: true }).underline.option).toBe('single');
    expect(cls({ through: true }).underline.option).toBe('through');
    expect(cls({}).underline.option).toBe('none');
    expect(cls({ angle: 9, underline: true }).underline.option).toBe('single'); // tilted with the baseline
    expect(cls({ angle: -8, through: true }).underline.option).toBe('through');
  });
  it('finds a full stop, a prominent first letter and an upward ending', () => {
    expect(cls({ dot: true }).dots.option).toBe('end');
    expect(cls({}).dots.option).toBe('none');
    expect(measureSignature(fake({ bigFirst: true })).firstLetter.ratio).toBeGreaterThan(measureSignature(fake({})).firstLetter.ratio + 0.4);
    expect(cls({ endUp: true }).ending.option).toBe('upward');
  });
  it('detects two dots below a tilted signature alongside an underline and shorter curved underlines', () => {
    const img = fake({ angle: 12, underline: true });
    // Add two dots below the rising underline (right half)
    const paint = (cx: number, cy: number, r = 3.5) => {
      for (let yy = Math.floor(cy - r); yy <= cy + r; yy++) for (let xx = Math.floor(cx - r); xx <= cx + r; xx++) {
        if (xx >= 0 && yy >= 0 && xx < img.width && yy < img.height && (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r) img.data[yy * img.width + xx] = 25;
      }
    };
    const tA = Math.tan((12 * Math.PI) / 180);
    const byAt = (x: number) => 220 - (x - 120) * tA;
    paint(460, byAt(460) + 55);
    paint(520, byAt(520) + 55);
    const mDotsUnder = measureSignature(img);
    const cDotsUnder = classifyMetrics(mDotsUnder, 14);
    expect(cDotsUnder.underline.option).toBe('single');
    expect(mDotsUnder.dots.below).toBe(2);
    expect(cDotsUnder.dots.option).toBe('two');

    // Shorter curved underline (~32% of signature width)
    const shortUnder = fake({});
    for (let x = 220; x <= 420; x += 0.7) {
      const curveY = 250 - 3 * Math.sin(((x - 220) / 200) * Math.PI);
      for (let yy = Math.floor(curveY - 2.2); yy <= curveY + 2.2; yy++) for (let xx = Math.floor(x - 2.2); xx <= x + 2.2; xx++) {
        if ((xx - x) ** 2 + (yy - curveY) ** 2 <= 4.84) shortUnder.data[yy * shortUnder.width + xx] = 25;
      }
    }
    expect(classifyMetrics(measureSignature(shortUnder), 14).underline.option).toBe('single');
  });
  it('handles a blank page and combines samples', () => {
    const blank = measureSignature({ width: 400, height: 200, data: new Uint8Array(80000).fill(255) });
    expect(blank.ok).toBe(false);
    expect(classifyMetrics(blank)).toEqual({});
    const a = measureSignature(fake({ angle: 8 })), b = measureSignature(fake({ angle: 9 })), c = measureSignature(fake({ angle: -9, slant: 25 }));
    expect(consistencyScore([a, b])!).toBeGreaterThan(consistencyScore([a, c])!);
    const comb = combineSamples([classifyMetrics(a, 14), classifyMetrics(b, 14), classifyMetrics(c, 14)]);
    expect(comb.baseline.option).toBe('rising');
    expect(comb.baseline.value).toMatch(/2\/3 samples agree/);
  });
});

describe('signature numerology', () => {
  const n = signatureNumbers({ fullName: 'Rahul Kumar Sharma', signatureName: 'R K Sharma', dob: parseDate('28-08-1990'), professionId: 'business', asOf: parseDate('19-11-2026') });
  it('computes Moolank, Bhagyank and Chaldean name numbers', () => {
    expect(n.moolank).toBe(1); expect(n.bhagyank).toBe(1);
    expect(n.signName.compound).toBe(20); expect(n.signName.single).toBe(2);
    expect(n.firstLetter).toMatchObject({ letter: 'R', value: 2, planet: 'Moon' });
    expect(n.signName.meaning).toMatch(/Awakening/);
  });
  it('ranks signing-name options with the current form first', () => {
    expect(n.nameOptions[0].current).toBe(true);
    const rest = n.nameOptions.slice(1).map((o) => o.score);
    expect(rest).toEqual([...rest].sort((a, b) => b - a));
    expect(signingVariants('Rahul Kumar Sharma').map((v) => v.text)).toContain('R SHARMA');
  });
  it('suggests start dates on the ruling planet’s weekday', () => {
    expect(n.startDates.length).toBeGreaterThan(0);
    for (const d of n.startDates) { expect(new Date(`${d.iso}T12:00:00Z`).getUTCDay()).toBe(0); expect(d.iso > '2026-11-19').toBe(true); }
  });
});

describe('offline analyst and report', () => {
  const n = signatureNumbers({ fullName: 'Rahul Kumar Sharma', dob: parseDate('28-08-1990'), professionId: 'business', asOf: parseDate('19-11-2026') });
  const measured = cls({ angle: -10, through: true, dot: true });
  const input = { fullName: 'Rahul Kumar Sharma', dobText: '28-08-1990', profession: 'Business', goals: ['Wealth & finance'], language: 'en' as const, observations: { slant: 'left' }, measured };
  it('lets expert observations override measurements and scores a weak signature lower', async () => {
    const fs = effectiveFeatures(input);
    expect(fs.find((f) => f.id === 'slant')).toMatchObject({ by: 'expert', option: 'left' });
    expect(fs.find((f) => f.id === 'baseline')).toMatchObject({ by: 'measured', option: 'falling' });
    const good = engineScores({ ...input, observations: {}, measured: cls({ angle: 10, underline: true, endUp: true }) }, n, effectiveFeatures({ ...input, observations: {}, measured: cls({ angle: 10, underline: true, endUp: true }) }));
    expect(engineScores(input, n, fs).overall).toBeLessThan(good.overall);
    const r = await runSignatureAgent(input, n, { env: {} });
    expect(r.source).toBe('rules');
    expect(AnalysisSchema.safeParse(r.analysis).success).toBe(true);
    expect(r.analysis.corrections.map((c) => c.title).join(' | ')).toMatch(/cutting through|baseline rise|full stop/i);
  });
  it('calls Gemini vision when GEMINI_API_KEY is configured and parses valid JSON', async () => {
    const aiPayload = {
      overallScore: 82,
      headline: 'A dynamic, ambitious signature with strong momentum',
      summary: 'The signature reflects strong executive presence, a sharp rising angle, and clear determination to expand in business.',
      observations: [{ featureId: 'baseline', feature: 'Baseline', observed: 'Rising +12°', meaning: 'Optimistic growth mindset', impact: 'positive', confidence: 'high' }],
      personality: ['Natural leadership qualities and self-starter mindset.'],
      career: { fit: 'High synergy with commerce and management.', advice: 'Maintain consistent flow in legal and financial contracts.' },
      finance: 'Supportive of steady wealth accumulation.',
      relationships: 'Transparent and communicative.',
      strengths: ['Rising baseline indicates progress'],
      watchouts: ['Keep the first letter prominent'],
      corrections: [{ title: 'Maintain the upward flourish', detail: 'Keep the 10-15 degree ascending angle intact.', priority: 'high' }],
      idealSignature: { steps: ['Sign with steady ascending line'], startDay: 'Wednesday', inkColour: 'Blue or Black', practice: 'Practice 21 times daily' },
      closing: 'Your signature channels your inner planetary strength.',
    };
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify(aiPayload) }] } }],
    }), { status: 200 }));
    const r = await runSignatureAgent(input, n, {
      env: { LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'test-gemini-key', LLM_MODEL: 'gemini-2.0-flash' },
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    expect(r.source).toBe('ai');
    expect(r.model).toBe('gemini-2.0-flash');
    expect(r.analysis.headline).toBe('A dynamic, ambitious signature with strong momentum');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('models/gemini-2.0-flash:generateContent?key=test-gemini-key');
    const body = JSON.parse(String(init.body));
    expect(body.generationConfig.responseMimeType).toBe('application/json');
  });
  it('builds an 8-section report, each section on a fresh page, in English and Hindi with escaped text', () => {
    const fs = effectiveFeatures(input);
    const analysis = ruleBasedAnalysis({ ...input, fullName: '<b>Rahul</b>' }, n, fs);
    for (const language of ['en', 'hi'] as const) {
      const html = buildSignatureReportHtml({ client: { fullName: '<b>Rahul</b>', dob: '1990-08-28', profession: 'Business', goals: [], language }, preparedBy: 'Acharya Nandram', numbers: n,
        result: { analysis, source: 'rules', scores: engineScores(input, n, fs), features: fs }, generatedAt: '2026-11-19T10:00:00Z' }, resolveTheme('royal-gold-maroon'), DEFAULT_BRANDING);
      expect(html).not.toContain('<b>Rahul</b>');
      expect((html.match(/class="sec-h"/g) ?? []).length).toBe(8);
      expect((html.match(/<section class="page">/g) ?? []).length).toBe(8);
      // Reports carry Telegram + website only; the WhatsApp number was removed from report CTAs (26 Nov 2026).
      expect(html).not.toContain('88199 99374');
      expect(html).toContain('@MYNUMEROLOGIST8');
      // The closing page uses the shared all-services CTA (lib/report/guide-cta.ts) since 26 Nov 2026.
      if (language === 'hi') { expect(html).toContain('मुख्य निष्कर्ष'); expect(html).toContain('मेरी सभी सेवाएँ'); }
      else expect(html).toContain('All my services');
    }
  });
  it('still renders results saved before letter values and Personal Year existed', () => {
    const fs = effectiveFeatures(input);
    const { letters, personalYear, ...old } = n; void letters; void personalYear;
    const html = buildSignatureReportHtml({ client: { fullName: 'Rahul Kumar Sharma', dob: '1990-08-28', profession: 'Business', goals: [], language: 'en' }, preparedBy: 'Acharya Nandram', numbers: old,
      result: { analysis: ruleBasedAnalysis(input, n, fs), source: 'rules', scores: engineScores(input, n, fs), features: fs }, generatedAt: '2026-11-19T10:00:00Z' }, resolveTheme('royal-gold-maroon'), DEFAULT_BRANDING);
    expect(html).not.toContain('Letter by letter');
    expect(html).toContain('The best way to sign your name');
  });
});

describe('advanced numerology and natural wording', () => {
  it('gives letter values and the Personal Year', () => {
    const n = signatureNumbers({ fullName: 'Rahul Kumar Sharma', signatureName: 'R K Sharma', dob: parseDate('28-08-1990'), professionId: 'business', asOf: parseDate('25-11-2026') });
    expect(n.letters!.signed.map((x) => x.ch).join('')).toBe('RKSHARMA');
    expect(n.letters!.signed.reduce((a, x) => a + x.v, 0)).toBe(n.signName.compound);
    expect(n.letters!.full.reduce((a, x) => a + x.v, 0)).toBe(n.fullName.compound);
    // birthday 28 Aug 2026 has passed: 2+8+8+2+0+2+6 = 28 → 1
    expect(n.personalYear).toMatchObject({ number: 1, nextNumber: 2 });
  });
  it('removes machine-like dashes and stock phrases but keeps number ranges', () => {
    expect(humanise('Warm and expressive — connects easily. Moreover, it rises about 10–15°.')).toBe('Warm and expressive, connects easily. It rises about 10–15°.');
    expect(humanise('This is a testament to your effort – keep going')).toBe('This is a sign of your effort, keep going');
  });
  it('writes the offline headline and closing to the client by first name', () => {
    const n = signatureNumbers({ fullName: 'rahul kumar sharma', dob: parseDate('28-08-1990'), professionId: 'business', asOf: parseDate('25-11-2026') });
    const a = ruleBasedAnalysis({ fullName: 'rahul kumar sharma', dobText: '28-08-1990', profession: 'Business', goals: [], language: 'en', observations: {} }, n, []);
    expect(a.headline).toMatch(/^Rahul,/);
    expect(a.closing).toMatch(/^Rahul,/);
    expect(a.idealSignature.steps[0]).not.toContain('undefined');
  });
  it('lets visual inspection dots and underlines win over pixel none without dropping pixel hits', () => {
    const measuredNone = cls({});
    expect(measuredNone.dots.option).toBe('none');
    expect(measuredNone.underline.option).toBe('none');
    const fusedVision = fuseFeatures(
      { fullName: 'Rahul Sharma', dobText: '28-08-1990', profession: 'Business', goals: [], language: 'en', observations: {}, measured: measuredNone },
      { photoIssues: [], extras: [], features: [
        { id: 'dots', option: 'end', evidence: 'full stop right after final letter', confidence: 'medium' },
        { id: 'underline', option: 'single', evidence: 'curved single underline below surname', confidence: 'medium' },
      ] },
    );
    expect(fusedVision.features.find((f) => f.id === 'dots')?.option).toBe('end');
    expect(fusedVision.features.find((f) => f.id === 'underline')?.option).toBe('single');

    const measuredHit = cls({ underline: true, dot: true });
    const fusedPixel = fuseFeatures(
      { fullName: 'Rahul Sharma', dobText: '28-08-1990', profession: 'Business', goals: [], language: 'en', observations: {}, measured: measuredHit },
      { photoIssues: [], extras: [], features: [
        { id: 'dots', option: 'none', evidence: 'missed tiny dot', confidence: 'medium' },
        { id: 'underline', option: 'none', evidence: 'faint underline', confidence: 'medium' },
      ] },
    );
    expect(fusedPixel.features.find((f) => f.id === 'dots')?.option).toBe('end');
    expect(fusedPixel.features.find((f) => f.id === 'underline')?.option).toBe('single');

    const fusedLowVision = fuseFeatures(
      { fullName: 'Rahul Sharma', dobText: '28-08-1990', profession: 'Business', goals: [], language: 'en', observations: {}, measured: measuredNone },
      { photoIssues: [], extras: [], features: [
        { id: 'dots', option: 'end', evidence: 'faint small dot after last letter', confidence: 'low' },
      ] },
    );
    expect(fusedLowVision.features.find((f) => f.id === 'dots')?.option).toBe('end');
  });
});

describe('dot and full-stop regression cases', () => {
  const paintDot = (img: GrayImage, cx: number, cy: number, r: number) => {
    for (let yy = Math.floor(cy - r); yy <= cy + r; yy++) for (let xx = Math.floor(cx - r); xx <= cx + r; xx++) {
      if (xx >= 0 && yy >= 0 && xx < img.width && yy < img.height && (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r) {
        img.data[yy * img.width + xx] = 25;
      }
    }
  };

  const paintLine = (img: GrayImage, x0: number, y0: number, x1: number, y1: number, r = 2.5) => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    for (let i = 0; i <= L; i += 0.7) paintDot(img, x0 + ((x1 - x0) * i) / L, y0 + ((y1 - y0) * i) / L, r);
  };

  it('detects a small full stop on a high-res photo via measureMultiPass', () => {
    const W = 1400, H = 560, data = new Uint8Array(W * H).fill(250);
    const img: GrayImage = { width: W, height: H, data };
    for (let i = 0; i < 12; i++) {
      const x = 160 + i * 72, h = i % 3 === 1 ? 95 : 55;
      paintLine(img, x, 340, x, 340 - h, 3.2);
      paintLine(img, x, 340 - h, x + 42, 340, 3.2);
    }
    const xEnd = 160 + 12 * 72;
    paintDot(img, xEnd + 22, 336, 2.2); // small ~4-5px full stop
    const m = measureMultiPass(img);
    expect(m.dots.end).toBeGreaterThanOrEqual(1);
    expect(classifyMetrics(m, 12).dots.option).toBe('end');
  });

  it('detects an ending full stop aligned with the local final letter baseline on an arched signature', () => {
    const img = fake({ n: 12 });
    const xEnd = 120 + 12 * 42;
    // Dip the final letter lower than the global baseline, with full stop beside its bottom
    paintLine(img, xEnd - 18, 220, xEnd - 8, 255, 2.5);
    paintLine(img, xEnd - 8, 255, xEnd + 8, 255, 2.5);
    paintDot(img, xEnd + 28, 252, 3.2);
    const m = measureSignature(img);
    expect(m.dots.end).toBeGreaterThanOrEqual(1);
    expect(classifyMetrics(m, 12).dots.option).toBe('end');
  });

  it('detects a full stop tucked slightly inside an overhanging ending flourish', () => {
    const img = fake({ n: 12 });
    const xEnd = 120 + 12 * 42;
    // Upper flourish extends rightwards well past the last letter base
    paintLine(img, xEnd - 15, 165, xEnd + 75, 155, 2.2);
    // Full stop sits on the baseline beneath the overhang
    paintDot(img, xEnd + 30, 217, 3.2);
    const m = measureSignature(img);
    expect(m.dots.end).toBeGreaterThanOrEqual(1);
    expect(classifyMetrics(m, 12).dots.option).toBe('end');
  });

  it('does not misclassify a high i/j dot near the end as a full stop', () => {
    const img = fake({ n: 12 });
    const xEnd = 120 + 12 * 42;
    // High i-dot well above the core baseline near the end
    paintDot(img, xEnd - 24, 155, 3);
    const m = measureSignature(img);
    expect(m.dots.end).toBe(0);
    expect(classifyMetrics(m, 12).dots.option).toBe('none');
  });
});

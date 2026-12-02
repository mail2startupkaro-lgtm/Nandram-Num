import { describe, expect, it } from 'vitest';
import { analyseLogoPixels, scoreLogoAlignment } from '@/lib/business/logo-agent';
import { analyseCompleteBusiness, writeCompleteBusiness } from '@/lib/business/complete';
import { missingIntake } from '@/lib/reading/intake';

describe('Logo Analysis Agent (Numerology + Design)', () => {
  it('detects aspect ratio, symmetry, contrast, and dominant planetary colours from RGBA pixels', () => {
    const W = 120;
    const H = 60;
    const rgba = new Uint8ClampedArray(W * H * 4);
    // White background
    for (let i = 0; i < rgba.length; i += 4) {
      rgba[i] = 255;
      rgba[i + 1] = 255;
      rgba[i + 2] = 255;
      rgba[i + 3] = 255;
    }
    // Draw a symmetrical gold sun emblem in the middle (230, 175, 40 -> gold, Sun=1 / Jupiter=3)
    for (let y = 12; y < 48; y++) {
      for (let x = 35; x < 85; x++) {
        const i = (y * W + x) * 4;
        rgba[i] = 230;
        rgba[i + 1] = 175;
        rgba[i + 2] = 40;
      }
    }

    const metrics = analyseLogoPixels(rgba, W, H, 1);
    expect(metrics.orientation).toBe('wide');
    expect(metrics.leftRightSymmetry).toBeGreaterThanOrEqual(90);
    expect(metrics.inkCoveragePct).toBeGreaterThan(20);
    expect(metrics.inkCoveragePct).toBeLessThan(50);
    expect(metrics.dominantColours[0]?.id).toBe('gold');
    expect(metrics.dominantColours[0]?.relation).toBe('friend');

    const scores = scoreLogoAlignment(metrics, { brandNumber: 1, bhagyank: 3, avoidNums: [8] });
    expect(scores.colourHarmony).toBeGreaterThanOrEqual(80);
    expect(scores.overall).toBeGreaterThanOrEqual(75);
  });
});

describe('Business booking intake & Complete Business location support', () => {
  it('treats business partners as optional even if partnerName is present on a business service', () => {
    const missing = missingIntake(
      ['clientName', 'dob', 'gender', 'businessName', 'partnerName', 'partnerDob'],
      { clientName: 'Sharda Dhruw', dob: '1990-07-11', gender: 'female', businessName: 'Dhruw Creations' },
      'SVC_BUSINESS_COMPLETE',
    );
    expect(missing).toEqual([]);
  });

  it('includes business location inside Complete Business analysis and EN/HI report sections', () => {
    const data = analyseCompleteBusiness({
      owner: { name: 'Sharda Dhruw', dob: '1990-07-11', gender: 'female' },
      names: ['Dhruw Creations'],
      businessType: 'clothing boutique',
      location: 'Raipur, Chhattisgarh',
      asOf: { year: 2026, month: 12, day: 2 },
    });
    expect(data.location).toBe('Raipur, Chhattisgarh');
    const en = writeCompleteBusiness(data, 'en');
    const hi = writeCompleteBusiness(data, 'hi');
    expect(JSON.stringify(en.sections)).toContain('Raipur, Chhattisgarh');
    expect(JSON.stringify(hi.sections)).toContain('Raipur, Chhattisgarh');
  });
});

import { z } from 'zod';
import { todayIST } from '@/lib/numerology';
import { withAdmin } from '@/lib/server/admin';
import { json, readJson } from '@/lib/server/http';
import { rateLimit, tooMany } from '@/lib/server/rate-limit';
import { LogoImage } from '@/lib/billing/services';
import { analyseCompleteBusiness, writeCompleteBusiness } from '@/lib/business/complete';
import { runLogoAgent } from '@/lib/business/logo-agent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const date = z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date');
const Body = z.object({
  ownerName: z.string().trim().min(2).max(120).regex(/[A-Za-z]/, 'Write the owner name in English letters'),
  dob: date, gender: z.enum(['male', 'female', 'other']).default('male'),
  names: z.array(z.string().trim().max(120)).min(1).max(5),
  businessType: z.string().trim().max(200).optional(), location: z.string().trim().max(160).optional(), launchDate: date.optional().or(z.literal('')),
  partners: z.array(z.object({ name: z.string().trim().min(2).max(120), dob: date })).max(6).default([]),
  tagline: z.string().trim().max(160).optional(), brandColours: z.string().trim().max(200).optional(), businessMobile: z.string().trim().max(20).optional(),
  logoImage: LogoImage.optional(),
  lang: z.enum(['en', 'hi']).default('en'),
});

/** Admin-only Complete Business Numerology Report (deterministic – nothing is stored). Returns the data and both language versions. */
export const POST = withAdmin(async (req, user) => {
  const rl = rateLimit(`bizfull:${user.id}`, 60, 10 * 60_000);
  if (!rl.ok) return tooMany(rl.retryAfter);
  const b = Body.parse(await readJson(req, 2_000_000));
  try {
    if (!b.names.some((n) => /[A-Za-z]/.test(n))) return json({ error: 'VALIDATION', issues: [{ path: 'names', message: 'Enter at least one business name in English letters' }] }, 422);
    const data = analyseCompleteBusiness({ owner: { name: b.ownerName, dob: b.dob, gender: b.gender }, names: b.names, businessType: b.businessType, location: b.location, launchDate: b.launchDate || undefined,
      partners: b.partners, tagline: b.tagline, brandColours: b.brandColours, businessMobile: b.businessMobile, asOf: todayIST() });
    let logoEn; let logoHi;
    if (b.logoImage) {
      const logoInput = {
        logoImage: b.logoImage,
        brandName: data.best.text,
        businessType: data.businessTypeText || undefined,
        location: data.location || undefined,
        tagline: data.tagline?.text,
        brandColoursText: data.brandColours || undefined,
        brandNumber: data.best.single,
        ownerName: data.owner.name,
        moolank: data.owner.moolank,
        bhagyank: data.owner.bhagyank,
        kuaSuccess: data.owner.kuaGood.success,
        avoidNums: data.avoidNums,
      };
      [logoEn, logoHi] = await Promise.all([
        runLogoAgent({ ...logoInput, lang: 'en' }).catch(() => undefined),
        runLogoAgent({ ...logoInput, lang: 'hi' }).catch(() => undefined),
      ]);
    }
    return json({
      data,
      report: {
        en: writeCompleteBusiness(data, 'en', logoEn ? { res: logoEn, imageDataUrl: b.logoImage } : null),
        hi: writeCompleteBusiness(data, 'hi', logoHi ? { res: logoHi, imageDataUrl: b.logoImage } : null),
      },
      generatedAt: new Date().toISOString(),
    });
  } catch (e) {
    if (e instanceof Error && !(e as { code?: string }).code) return json({ error: 'VALIDATION', issues: [{ path: '', message: e.message }] }, 422);
    throw e;
  }
});

import { revalidatePath, revalidateTag } from 'next/cache';
import { TESTIMONIALS_TAG } from '@/lib/testimonials-server';
import { z } from 'zod';
import { getSetting, setSetting } from '@/lib/admin/settings';
import { GSTIN_RE } from '@/lib/billing/gst';
import { withAdmin } from '@/lib/server/admin';
import { json, readJson } from '@/lib/server/http';
import { SERVICE_PAGES } from '@/lib/service-pages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = withAdmin(async () => {
  const metaAds = await getSetting('metaAds');
  const mask = (t: string) => (t ? `${t.slice(0, 4)}••••${t.slice(-4)}` : '');
  return json({
    seller: await getSetting('seller'),
    themes: await getSetting('themes'),
    prompts: await getSetting('prompts'),
    analytics: await getSetting('analytics'),
    metaAds: { ...metaAds, accessToken: mask(metaAds.accessToken), capiToken: mask(metaAds.capiToken), hasAccessToken: !!metaAds.accessToken, hasCapiToken: !!metaAds.capiToken },
    metaAutomation: await getSetting('metaAutomation'),
    offer: await getSetting('offer'),
    telegram: await getSetting('telegram'),
    testimonials: await getSetting('testimonials'),
    affiliate: await getSetting('affiliate'),
  });
});

const THEME_IDS = ['royal-gold-maroon', 'cosmic-blue', 'saffron-cream', 'minimal-white'] as const;
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/).optional();
const SVC = ['general', 'SVC_PERSONAL_REPORT', 'SVC_NAME_CORRECTION', 'SVC_LOSHU', 'SVC_MOBILE_NUMBER', 'SVC_BABY_NAME', 'SVC_COUPLE', 'SVC_BUSINESS_NAME', 'SVC_PERSONAL_YEAR', 'SVC_BUSINESS_COMPAT', 'SVC_SIGNATURE'] as const;
const TestimonialItem = z.object({
  id: z.string().regex(/^[a-z0-9]{1,30}$/), name: z.string().trim().min(2).max(60), gender: z.enum(['male', 'female']), location: z.string().trim().max(60),
  service: z.enum(SVC), quoteEn: z.string().trim().min(10).max(600), quoteHi: z.string().trim().max(600), rating: z.number().int().min(1).max(5).nullable(),
  consent: z.boolean(), active: z.boolean(),
});
const Body = z.discriminatedUnion('key', [
  z.object({ key: z.literal('affiliate'), value: z.object({
    enabled: z.boolean(), defaultPercent: z.number().int().min(1).max(90), cookieDays: z.number().int().min(1).max(90), holdDays: z.number().int().min(0).max(60),
    minPayoutInr: z.number().min(0).max(100000), minPayoutUsd: z.number().min(0).max(2000), customerDiscountPercent: z.number().int().min(0).max(50),
  }) }),
  z.object({ key: z.literal('testimonials'), value: z.object({ enabled: z.boolean(), items: z.array(TestimonialItem).max(100) }) }),
  z.object({ key: z.literal('seller'), value: z.object({ legalName: z.string().max(160), gstin: z.string().refine((g) => g === '' || GSTIN_RE.test(g), 'Invalid GSTIN'), address: z.string().max(300), state: z.string().max(60), stateCode: z.string().regex(/^\d{2}$/), sac: z.string().regex(/^\d{6}$/), email: z.string().max(200), phone: z.string().max(30), invoicePrefix: z.string().regex(/^[A-Z0-9-]{1,10}$/) }) }),
  z.object({ key: z.literal('themes'), value: z.object({ defaultTheme: z.enum(THEME_IDS), enabled: z.array(z.enum(THEME_IDS)).min(1), overrides: z.record(z.enum(THEME_IDS), z.object({ primary: hex, accent: hex, border: hex })) }) }),
  z.object({ key: z.literal('prompts'), value: z.object({ extraStyleRules: z.string().max(4000), sectionBriefs: z.record(z.string().max(30), z.string().max(1000)) }) }),
  z.object({
    key: z.literal('analytics'),
    value: z.object({
      measurementId: z.string().max(50),
      gtmId: z.string().max(50),
      enabled: z.boolean(),
      trackPageViews: z.boolean(),
      trackReadings: z.boolean(),
      trackCheckouts: z.boolean(),
      trackPdfDownloads: z.boolean(),
      trackServices: z.boolean(),
    }),
  }),
  z.object({
    key: z.literal('offer'),
    value: z.object({
      enabled: z.boolean(),
      endsAt: z.string().max(40).refine((v) => v === '' || !Number.isNaN(new Date(v).getTime()), 'Invalid date'),
      labelEn: z.string().trim().max(60),
      labelHi: z.string().trim().max(60),
    }),
  }),
  z.object({
    key: z.literal('telegram'),
    value: z.object({
      enabled: z.boolean(),
      botToken: z.string().trim().max(200),
      botUsername: z.string().trim().max(80).transform((s) => s.replace(/^@/, '')),
      adminChatId: z.string().trim().max(60),
      webhookSecret: z.string().trim().max(120),
      notifyClient: z.boolean(),
      notifyAdmin: z.boolean(),
    }),
  }),
  z.object({
    key: z.literal('metaAds'),
    value: z.object({
      pixelId: z.string().trim().max(32).transform((s) => s.replace(/\D/g, '')),
      enabled: z.boolean(),
      trackPageViews: z.boolean(),
      trackStandardEvents: z.boolean(),
      adAccountId: z.string().trim().max(64),
      accessToken: z.string().trim().max(500),
      capiToken: z.string().trim().max(500),
      manualSpendInr: z.number().min(0).max(50_000_000),
    }),
  }),
  z.object({
    key: z.literal('metaAutomation'),
    value: z.object({
      enabled: z.boolean(),
      dryRun: z.boolean(),
      maxCpaInr: z.number().min(50).max(100_000),
      minSpendBeforePauseInr: z.number().min(50).max(100_000),
      scaleMinRoas: z.number().min(1).max(20),
      scaleStepPct: z.number().min(5).max(100),
      maxDailyBudgetInr: z.number().min(100).max(500_000),
      minCtrPct: z.number().min(0.1).max(10),
      highCpcInr: z.number().min(1).max(500),
      testEventCode: z.string().trim().max(40),
    }),
  }),
]);

export const PUT = withAdmin(async (req) => {
  const b = Body.parse(await readJson(req));
  if (b.key === 'themes' && !b.value.enabled.includes(b.value.defaultTheme)) return json({ error: 'VALIDATION', issues: [{ path: 'defaultTheme', message: 'The default theme must be enabled.' }] }, 422);
  if (b.key === 'offer' && b.value.enabled && !(new Date(b.value.endsAt).getTime() > Date.now())) return json({ error: 'VALIDATION', issues: [{ path: 'endsAt', message: 'Set an end date in the future to switch the offer on.' }] }, 422);
  if (b.key === 'metaAds') {
    const existing = await getSetting('metaAds');
    const keepIfMasked = (val: string, prev: string) => (!val || val.includes('••••') ? prev : val);
    await setSetting('metaAds', {
      ...b.value,
      pixelId: b.value.pixelId || '1477514531261423',
      accessToken: b.value.accessToken === '__CLEAR__' ? '' : keepIfMasked(b.value.accessToken, existing.accessToken),
      capiToken: b.value.capiToken === '__CLEAR__' ? '' : keepIfMasked(b.value.capiToken, existing.capiToken),
    });
    return json({ ok: true });
  }
  await setSetting(b.key, b.value as never);
  if (b.key === 'testimonials') { revalidateTag(TESTIMONIALS_TAG); revalidatePath('/', 'layout'); }
  if (b.key === 'affiliate') revalidatePath('/affiliate-program');
  if (b.key === 'offer') { revalidatePath('/services'); for (const p of SERVICE_PAGES) revalidatePath(`/${p.slug}`); }
  return json({ ok: true });
});

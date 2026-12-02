/** Key/value app settings edited from the admin panel (seller details, themes, prompt overrides). */
import { eq } from 'drizzle-orm';
import { getDb, type Db } from '@/lib/db/client';
import { appSettings } from '@/lib/db/schema';
import { DEFAULT_TESTIMONIALS, type TestimonialSettings } from '@/lib/testimonials';

export interface SellerSettings { legalName: string; gstin: string; address: string; state: string; stateCode: string; sac: string; email: string; phone: string; invoicePrefix: string }
export interface ThemeSettings { defaultTheme: string; enabled: string[]; overrides: Record<string, { primary?: string; accent?: string; border?: string }> }
export interface PromptSettings { extraStyleRules: string; sectionBriefs: Record<string, string> }
export interface AnalyticsSettings {
  measurementId: string;
  gtmId: string;
  enabled: boolean;
  trackPageViews: boolean;
  trackReadings: boolean;
  trackCheckouts: boolean;
  trackPdfDownloads: boolean;
  trackServices: boolean;
}
export interface MetaAdsSettings {
  pixelId: string;
  enabled: boolean;
  trackPageViews: boolean;
  trackStandardEvents: boolean;
  adAccountId: string;
  accessToken: string;
  capiToken: string;
  manualSpendInr: number;
}
export interface MetaAutomationSettings {
  enabled: boolean;
  dryRun: boolean;
  maxCpaInr: number;
  minSpendBeforePauseInr: number;
  scaleMinRoas: number;
  scaleStepPct: number;
  maxDailyBudgetInr: number;
  minCtrPct: number;
  highCpcInr: number;
  testEventCode: string;
}
/** Limited-time offer shown on /services and the service pages. Counts down to a REAL end date set by the owner; never resets. */
export interface OfferSettings { enabled: boolean; endsAt: string; labelEn: string; labelHi: string }

export interface TelegramSettings {
  enabled: boolean;
  botToken: string;
  botUsername: string;
  adminChatId: string;
  webhookSecret: string;
  notifyClient: boolean;
  notifyAdmin: boolean;
}

/** Affiliate program rules (Admin → Affiliate Marketing → Program settings). Money in rupees / dollars, not paise. */
export interface AffiliateSettings {
  enabled: boolean;
  /** Commission on the order value excluding GST. An affiliate can have their own rate. */
  defaultPercent: number;
  /** How long a referral link is remembered after the click. */
  cookieDays: number;
  /** Days after payment before a commission can be paid (refund window). */
  holdDays: number;
  minPayoutInr: number;
  minPayoutUsd: number;
  /** Discount the affiliate's coupon code gives the customer (0 = no coupon). */
  customerDiscountPercent: number;
}
export const SETTING_DEFAULTS = {
  seller: {
    legalName: process.env.SELLER_LEGAL_NAME || '[Legal business name]', gstin: process.env.SELLER_GSTIN || '', address: process.env.SELLER_ADDRESS || '[Registered address]',
    state: process.env.SELLER_STATE || 'Rajasthan', stateCode: process.env.SELLER_STATE_CODE || '08', sac: process.env.SELLER_SAC || '999799',
    email: process.env.SELLER_EMAIL || '', phone: process.env.SELLER_PHONE || '', invoicePrefix: process.env.INVOICE_PREFIX || 'INV',
  } as SellerSettings,
  themes: { defaultTheme: 'royal-gold-maroon', enabled: ['royal-gold-maroon', 'cosmic-blue', 'saffron-cream', 'minimal-white'], overrides: {} } as ThemeSettings,
  prompts: { extraStyleRules: '', sectionBriefs: {} } as PromptSettings,
  analytics: {
    measurementId: process.env.NEXT_PUBLIC_GA_ID || process.env.GA_MEASUREMENT_ID || '',
    gtmId: process.env.NEXT_PUBLIC_GTM_ID || 'GTM-NPNKXF4B',
    enabled: true,
    trackPageViews: true,
    trackReadings: true,
    trackCheckouts: true,
    trackPdfDownloads: true,
    trackServices: true,
  } as AnalyticsSettings,
  metaAds: {
    pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || '1477514531261423',
    enabled: true,
    trackPageViews: true,
    trackStandardEvents: true,
    adAccountId: process.env.META_AD_ACCOUNT_ID || '',
    accessToken: process.env.META_ACCESS_TOKEN || '',
    capiToken: process.env.META_CAPI_TOKEN || '',
    manualSpendInr: 0,
  } as MetaAdsSettings,
  metaAutomation: {
    enabled: true,
    dryRun: true,
    maxCpaInr: 700,
    minSpendBeforePauseInr: 500,
    scaleMinRoas: 2.5,
    scaleStepPct: 20,
    maxDailyBudgetInr: 5000,
    minCtrPct: 0.7,
    highCpcInr: 35,
    testEventCode: '',
  } as MetaAutomationSettings,
  offer: { enabled: false, endsAt: '', labelEn: 'Limited-time offer', labelHi: 'सीमित समय का ऑफ़र' } as OfferSettings,
  telegram: {
    enabled: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    botUsername: (process.env.TELEGRAM_BOT_USERNAME || '').replace(/^@/, ''),
    adminChatId: process.env.TELEGRAM_ADMIN_CHAT_ID || '',
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET || '',
    notifyClient: true,
    notifyAdmin: true,
  } as TelegramSettings,
  testimonials: DEFAULT_TESTIMONIALS as TestimonialSettings,
  affiliate: { enabled: true, defaultPercent: 20, cookieDays: 30, holdDays: 7, minPayoutInr: 500, minPayoutUsd: 10, customerDiscountPercent: 10 } as AffiliateSettings,
};
export type SettingKey = keyof typeof SETTING_DEFAULTS;

export async function getSetting<K extends SettingKey>(key: K, db: Db = getDb()): Promise<(typeof SETTING_DEFAULTS)[K]> {
  const [row] = await db.select().from(appSettings).where(eq(appSettings.key, key)).limit(1);
  return { ...SETTING_DEFAULTS[key], ...((row?.value as object) ?? {}) } as (typeof SETTING_DEFAULTS)[K];
}

export async function setSetting<K extends SettingKey>(key: K, value: (typeof SETTING_DEFAULTS)[K], db: Db = getDb()) {
  await db.insert(appSettings).values({ key, value }).onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: new Date() } });
}

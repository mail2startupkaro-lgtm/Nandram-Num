/** Shared constants & types for Member-Wise Annual Numerology Care (client + server safe). */

export const MEMBER_ANNUAL_CODE = 'MEMBER_ANNUAL' as const;
export const DEFAULT_MEMBER_QUESTION_LIMIT = 12;
export const MEMBER_EXPERT_NAME = 'Acharya Prashant' as const;
export const ANNUAL_BRAND_NAME = { en: 'Sankalp 365', hi: 'संकल्प 365' } as const;
export const ANNUAL_BRAND_SUB = { en: 'Annual Numerology Suite', hi: 'वार्षिक अंकज्योतिष पैकेज' } as const;

export const isMemberPlanCode = (code: string | null | undefined): boolean =>
  (code ?? '').trim().toUpperCase() === MEMBER_ANNUAL_CODE;

export const WORK_CATEGORIES = [
  'business',
  'job',
  'finance',
  'property',
  'agreement',
  'travel',
] as const;
export type WorkCategory = (typeof WORK_CATEGORIES)[number];

export const WORK_CATEGORY_LABELS: Record<WorkCategory, { en: string; hi: string }> = {
  business: { en: 'New Business / Shop Launch', hi: 'नया व्यवसाय / दुकान शुभारंभ' },
  job: { en: 'Job Join / Career Switch', hi: 'नई नौकरी / करियर बदलाव' },
  finance: { en: 'Investment / Wealth Decision', hi: 'निवेश / धन संबंधी निर्णय' },
  property: { en: 'Property / Home / Vehicle', hi: 'संपत्ति / गृह / वाहन खरीद' },
  agreement: { en: 'Contract / Partnership Signing', hi: 'अनुबंध / साझेदारी हस्ताक्षर' },
  travel: { en: 'Important Travel / Relocation', hi: 'महत्वपूर्ण यात्रा / स्थान परिवर्तन' },
};

export const QUESTION_TOPICS = [
  'work_start',
  'career',
  'business',
  'finance',
  'marriage',
  'health',
  'remedy',
  'general',
] as const;
export type QuestionTopic = (typeof QUESTION_TOPICS)[number];

export const QUESTION_TOPIC_LABELS: Record<QuestionTopic, { en: string; hi: string }> = {
  work_start: { en: 'Work Start & Muhurta', hi: 'कार्य शुभारंभ व मुहूर्त' },
  career: { en: 'Career & Job Growth', hi: 'करियर व नौकरी उन्नति' },
  business: { en: 'Business & Clients', hi: 'व्यापार व ग्राहक' },
  finance: { en: 'Wealth & Savings', hi: 'धन व बचत' },
  marriage: { en: 'Love, Marriage & Family', hi: 'विवाह, संबंध व परिवार' },
  health: { en: 'Health & Mind Peace', hi: 'स्वास्थ्य व मानसिक शांति' },
  remedy: { en: 'Vastu & Numerology Remedies', hi: 'वास्तु व अंकज्योतिष उपाय' },
  general: { en: 'General Life Question', hi: 'सामान्य जीवन प्रश्न' },
};

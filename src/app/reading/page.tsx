import { isPayable, listServices } from '@/lib/billing/services';
import { getPlan, DEFAULT_PLANS } from '@/lib/billing/plans';
import { planPrice, serviceUsd } from '@/lib/billing/currency';
import { MEMBER_ANNUAL_CODE } from '@/lib/member-care/constants';
import type { PublicService } from '@/components/services/book-service';
import type { AnnualCardPricing } from '@/components/reading/reading-picker';
import { ReadingClient } from '@/components/reading/reading-client';

// Cached and refreshed every 5 minutes (prices edited in Admin appear within 5 min) – the page opens instantly instead of waiting for the database.
export const revalidate = 300;

export default async function ReadingPage() {
  let initialServices: PublicService[] = [];
  let annualPricing: AnnualCardPricing | undefined;
  try {
    const [list, annualRow] = await Promise.all([
      listServices(),
      getPlan(MEMBER_ANNUAL_CODE).catch(() => undefined),
    ]);
    initialServices = list.map((s) => ({
      code: s.code,
      en: s.en,
      hi: s.hi,
      intake: s.intake,
      payable: isPayable(s),
      pricePaise: isPayable(s) ? s.pricePaise : null,
      mrpPaise: isPayable(s) ? s.mrpPaise : null,
      usdCents: isPayable(s) ? serviceUsd(s).usd : null,
      usdMrpCents: isPayable(s) ? serviceUsd(s).usdMrp : null,
    }));
    const plan = annualRow ?? DEFAULT_PLANS.find((p) => p.code === MEMBER_ANNUAL_CODE);
    if (plan) {
      const inr = planPrice(plan, 'INR');
      const usd = planPrice(plan, 'USD');
      annualPricing = {
        inr: { price: inr.price, real: inr.real, percent: inr.percent },
        usd: usd.currency === 'USD' ? { price: usd.price, real: usd.real, percent: usd.percent } : null,
      };
    }
  } catch {
    // Fallback to client fetch if DB is temporarily unreachable during SSR.
  }
  return <ReadingClient initialServices={initialServices} annualPricing={annualPricing} />;
}

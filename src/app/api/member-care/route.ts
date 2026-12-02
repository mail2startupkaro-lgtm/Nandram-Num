import { currencyForRequest, planPrice } from '@/lib/billing/currency';
import { getPlan } from '@/lib/billing/plans';
import { MEMBER_ANNUAL_CODE } from '@/lib/member-care/constants';
import { ensureMemberCareTables, getMemberCareHub, listUserMembersWithCare, memberQuestionLimitFromPlan } from '@/lib/member-care/store';
import { json, withUser } from '@/lib/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Member-Wise Annual Numerology Care API.
 * - Without ?memberId: returns member list + per-member subscription status + plan pricing (no guidance unlocked).
 * - With ?memberId: strictly requires an active subscription for that specific member (returns 402 otherwise).
 */
export const GET = withUser(async (req, user) => {
  await ensureMemberCareTables();
  const memberId = new URL(req.url).searchParams.get('memberId')?.trim();
  const { currency } = currencyForRequest(req);
  const planRow = await getPlan(MEMBER_ANNUAL_CODE);
  const plan = planRow
    ? {
        code: planRow.code,
        name: planRow.name,
        description: planRow.description,
        intervalDays: planRow.intervalDays ?? 365,
        questionLimit: memberQuestionLimitFromPlan(planRow),
        price: planPrice(planRow, currency),
      }
    : null;

  if (memberId) {
    const hub = await getMemberCareHub(user.id, memberId);
    return json({ plan, ...hub });
  }

  const members = await listUserMembersWithCare(user.id);
  return json({ plan, members });
});

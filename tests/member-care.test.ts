import { describe, expect, it } from 'vitest';
import { DEFAULT_PLANS, getPlanPrices } from '@/lib/billing/plans';
import { DEFAULT_MEMBER_QUESTION_LIMIT, isMemberPlanCode, MEMBER_ANNUAL_CODE, MEMBER_EXPERT_NAME } from '@/lib/member-care/constants';
import { buildMemberAnnualGuidance } from '@/lib/member-care/guidance';
import { runRulesAgent } from '@/lib/member-care/agent';
import { isActiveMemberSub, memberQuestionLimitFromPlan, summarizeMemberSub } from '@/lib/member-care/store';

describe('Member-Wise Annual Numerology Care', () => {
  it('defines MEMBER_ANNUAL plan cleanly with 365-day cycle and 12-question limit', () => {
    expect(isMemberPlanCode(MEMBER_ANNUAL_CODE)).toBe(true);
    expect(isMemberPlanCode('SINGLE')).toBe(false);
    expect(MEMBER_EXPERT_NAME).toBe('Acharya Prashant');

    const plan = DEFAULT_PLANS.find((p) => p.code === MEMBER_ANNUAL_CODE)!;
    expect(plan).toBeDefined();
    expect(plan.intervalDays).toBe(365);
    expect(memberQuestionLimitFromPlan(plan)).toBe(DEFAULT_MEMBER_QUESTION_LIMIT);

    const prices = getPlanPrices(plan);
    expect(prices.offerPricePaise).toBe(plan.pricePaise);
    expect(prices.realPricePaise).toBeGreaterThan(prices.offerPricePaise);
  });

  it('strictly enforces active vs expired/missing subscription state and question quota', () => {
    const now = new Date('2026-12-02T10:00:00Z');
    const future = new Date('2027-12-02T10:00:00Z');
    const past = new Date('2026-11-01T10:00:00Z');

    expect(isActiveMemberSub(null, now)).toBe(false);
    expect(isActiveMemberSub({ endsAt: past }, now)).toBe(false);
    expect(isActiveMemberSub({ endsAt: future }, now)).toBe(true);

    const locked = summarizeMemberSub(null, now);
    expect(locked.subscribed).toBe(false);
    expect(locked.questionsRemaining).toBe(0);

    const expired = summarizeMemberSub({
      id: 'sub1',
      userId: 'u1',
      profileId: 'p1',
      planCode: MEMBER_ANNUAL_CODE,
      paymentId: null,
      startsAt: past,
      endsAt: past,
      questionLimit: 12,
      questionsUsed: 3,
      grantedBy: null,
      createdAt: past,
      updatedAt: past,
    }, now);
    expect(expired.subscribed).toBe(false);
    expect(expired.expired).toBe(true);
    expect(expired.questionsRemaining).toBe(0);

    const active = summarizeMemberSub({
      id: 'sub2',
      userId: 'u1',
      profileId: 'p2',
      planCode: MEMBER_ANNUAL_CODE,
      paymentId: 'pay1',
      startsAt: now,
      endsAt: future,
      questionLimit: 12,
      questionsUsed: 5,
      grantedBy: null,
      createdAt: now,
      updatedAt: now,
    }, now);
    expect(active.subscribed).toBe(true);
    expect(active.expired).toBe(false);
    expect(active.questionsRemaining).toBe(7);
  });

  it('computes personalized Work Start Planning, Monthly Guidance, Personal Year, Kua & Family Sync', () => {
    const member = { id: 'p1', fullName: 'Aarav Sharma', dob: '1992-05-15', gender: 'male' as const, relation: 'self' };
    const spouse = { id: 'p2', fullName: 'Meera Sharma', dob: '1994-11-06', gender: 'female' as const, relation: 'spouse' };
    const g = buildMemberAnnualGuidance(member, [member, spouse], '2026-12-02');

    // Moolank (15 -> 6), Bhagyank (1+5+0+5+1+9+9+2 = 32 -> 5)
    expect(g.member.moolank).toBe(6);
    expect(g.member.bhagyank).toBe(5);
    expect(g.helpAndTips.todayTip.en.length).toBeGreaterThan(10);
    expect(g.helpAndTips.todayTip.hi.length).toBeGreaterThan(10);

    // Work start planner covers 30-day calendar & work categories
    expect(g.workStartPlanner.calendar30).toHaveLength(30);
    expect(g.workStartPlanner.bestDates.length).toBeGreaterThan(0);
    expect(g.workStartPlanner.byCategory.business.length).toBeGreaterThan(0);
    expect(g.workStartPlanner.byCategory.job.length).toBeGreaterThan(0);

    // Monthly & Personal year guidance
    expect(g.monthlyGuidance.upcoming).toHaveLength(6);
    expect(g.monthlyGuidance.current.month).toBe(12);
    expect(g.personalYearGuidance.personalYear).toBeGreaterThanOrEqual(1);
    expect(g.personalYearGuidance.personalYear).toBeLessThanOrEqual(9);
    expect(g.personalYearGuidance.cycle9).toHaveLength(9);

    // Kua & Family Sync
    expect(g.luckyIdentifiers.deskDirection.en.length).toBeGreaterThan(2);
    expect(g.familySync).toHaveLength(1);
    expect(g.familySync[0].name).toBe('Meera Sharma');
    expect(g.familySync[0].harmony).toBeGreaterThanOrEqual(0);
    expect(g.familySync[0].harmony).toBeLessThanOrEqual(100);
  });

  it('builds 365-day Good/Bad Numerology Calendar, Manifestation Guide, Reminders & Rules-Based Assistant', () => {
    const member = { id: 'p1', fullName: 'Aarav Sharma', dob: '1992-05-15', gender: 'male' as const, relation: 'self' };
    const spouse = { id: 'p2', fullName: 'Meera Sharma', dob: '1994-11-06', gender: 'female' as const, relation: 'spouse' };
    const g = buildMemberAnnualGuidance(member, [member, spouse], '2026-12-02');

    // Full 365-day calendar
    expect(g.numerologyCalendar.days).toHaveLength(365);
    expect(g.numerologyCalendar.days[0].iso).toBe('2026-12-01');
    const { goodDays, moderateDays, badDays } = g.numerologyCalendar.summary;
    expect(goodDays + moderateDays + badDays).toBe(365);
    expect(goodDays).toBeGreaterThan(0);

    // Manifestation guide
    expect(g.manifestationGuide.archetype.en.length).toBeGreaterThan(5);
    expect(g.manifestationGuide.affirmation.en.length).toBeGreaterThan(10);
    expect(g.manifestationGuide.dailySteps).toHaveLength(3);
    expect(g.manifestationGuide.peakDates.length).toBeGreaterThan(0);

    // Automated reminders
    expect(g.reminders.length).toBeGreaterThanOrEqual(4);
    expect(g.reminders.some((r) => r.kind === 'today')).toBe(true);
    expect(g.reminders.some((r) => r.kind === 'cycle')).toBe(true);

    // Rules-Based Personal Numerologist Assistant across intents
    const baseAgent = {
      member,
      asOfIso: g.asOf,
      moolank: g.member.moolank,
      bhagyank: g.member.bhagyank,
      kua: g.member.kua,
      personalYear: g.personalYearGuidance.personalYear,
      personalMonth: g.monthlyGuidance.current.personalMonth,
      missingNumbers: g.member.loShuMissing,
      calendarDays: g.numerologyCalendar.days,
      manifestation: g.manifestationGuide,
      familySync: g.familySync,
      missingRemedies: g.helpAndTips.missingRemedies,
    };

    const dateCheck = runRulesAgent({ ...baseAgent, query: 'Is 15 Dec 2026 good or bad for me?' });
    expect(dateCheck.intent).toBe('date_check');
    expect(dateCheck.dates[0].iso).toBe('2026-12-15');

    const workStart = runRulesAgent({ ...baseAgent, query: 'Best date to start new business', workCategory: 'business' });
    expect(workStart.intent).toBe('work_start');
    expect(workStart.dates.length).toBeGreaterThan(0);

    const manifest = runRulesAgent({ ...baseAgent, query: 'Give my daily manifestation ritual' });
    expect(manifest.intent).toBe('manifestation');
    expect(manifest.actionSteps).toHaveLength(3);

    const remedy = runRulesAgent({ ...baseAgent, query: 'Remedies for obstacles and weak numbers' });
    expect(remedy.intent).toBe('remedy');
    expect(remedy.remedy.en.length).toBeGreaterThan(10);

    const fam = runRulesAgent({ ...baseAgent, query: 'Tell me about marriage and family harmony' });
    expect(fam.intent).toBe('relationship_family');
    expect(fam.answer.en).toContain('Meera Sharma');
  });
});

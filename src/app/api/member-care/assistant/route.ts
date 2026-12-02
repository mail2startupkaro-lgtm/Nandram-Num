import { z } from 'zod';
import { WORK_CATEGORIES } from '@/lib/member-care/constants';
import { runRulesAgent } from '@/lib/member-care/agent';
import { getMemberCareHub } from '@/lib/member-care/store';
import { json, readJson, withUser } from '@/lib/server/http';
import { rateLimit, tooMany } from '@/lib/server/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Instant Rules-Based Personal Numerologist Assistant (unlimited within an active Annual Pass). */
export const POST = withUser(async (req, user) => {
  const rl = rateLimit(`member-ai:${user.id}`, 60, 15 * 60_000);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const body = z.object({
    profileId: z.string().min(1).max(64),
    query: z.string().trim().min(1).max(500),
    targetDateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    workCategory: z.enum(WORK_CATEGORIES).optional(),
  }).parse(await readJson(req, 8_000));

  const hub = await getMemberCareHub(user.id, body.profileId);
  const g = hub.guidance;
  const response = runRulesAgent({
    member: {
      id: hub.person.id,
      fullName: hub.person.fullName,
      dob: hub.person.dob,
      gender: hub.person.gender,
      relation: hub.person.relation,
    },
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
    query: body.query,
    targetDateIso: body.targetDateIso,
    workCategory: body.workCategory,
  });

  return json({ response });
});

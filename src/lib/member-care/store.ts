/**
 * Persistence & strict subscription-gating for Member-Wise Annual Numerology Care.
 * Tables are created on first use cleanly (matching existing migration 0018_member_annual_care).
 */
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { getDb, type Db } from '@/lib/db/client';
import { getPerson, listPeople, type Person } from '@/lib/db/repo/people';
import { clientProfiles, memberQuestions, memberSubscriptions, plans, users, type MemberQuestion, type MemberSubscription } from '@/lib/db/schema';
import { PaymentRequiredError } from '@/lib/server/http';
import { AuthError } from '@/lib/auth/otp';
import { NotFoundError } from '@/lib/db/repo/profiles';
import { DEFAULT_MEMBER_QUESTION_LIMIT, MEMBER_ANNUAL_CODE, MEMBER_EXPERT_NAME, QUESTION_TOPICS, type QuestionTopic } from './constants';
import { buildMemberAnnualGuidance } from './guidance';
import { FREE_FEATURES } from '@/lib/billing/plans';

const ensured = new WeakSet<object>();

export async function ensureMemberCareTables(db: Db = getDb()) {
  if (ensured.has(db as object)) return;
  await db.execute(sql`ALTER TABLE payments ADD COLUMN IF NOT EXISTS profile_id text`);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS member_subscriptions (
      id text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
      user_id text NOT NULL REFERENCES users(id) ON DELETE cascade,
      profile_id text NOT NULL UNIQUE REFERENCES client_profiles(id) ON DELETE cascade,
      plan_code varchar(30) DEFAULT 'MEMBER_ANNUAL' NOT NULL,
      payment_id text,
      starts_at timestamp with time zone DEFAULT now() NOT NULL,
      ends_at timestamp with time zone NOT NULL,
      question_limit integer DEFAULT 12 NOT NULL,
      questions_used integer DEFAULT 0 NOT NULL,
      granted_by text,
      created_at timestamp with time zone DEFAULT now() NOT NULL,
      updated_at timestamp with time zone DEFAULT now() NOT NULL
    )
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS member_subs_user_idx ON member_subscriptions USING btree (user_id, ends_at)`);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS member_questions (
      id text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
      subscription_id text NOT NULL REFERENCES member_subscriptions(id) ON DELETE cascade,
      user_id text NOT NULL REFERENCES users(id) ON DELETE cascade,
      profile_id text NOT NULL REFERENCES client_profiles(id) ON DELETE cascade,
      member_name text NOT NULL,
      topic varchar(40) DEFAULT 'general' NOT NULL,
      question text NOT NULL,
      answer text,
      answered_by text DEFAULT 'Acharya Nandram' NOT NULL,
      answered_at timestamp with time zone,
      status varchar(20) DEFAULT 'pending' NOT NULL,
      created_at timestamp with time zone DEFAULT now() NOT NULL,
      updated_at timestamp with time zone DEFAULT now() NOT NULL
    )
  `);
  await db.execute(sql`UPDATE member_questions SET answered_by = 'Acharya Nandram' WHERE answered_by = 'Acharya Prashant'`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS member_questions_profile_idx ON member_questions USING btree (profile_id, created_at)`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS member_questions_status_idx ON member_questions USING btree (status, created_at)`);
  // Seed MEMBER_ANNUAL plan safely even if DB already had earlier default plans.
  await db.insert(plans).values({
    code: MEMBER_ANNUAL_CODE,
    name: 'Sankalp 365 — Annual Numerology Suite',
    description: 'Member-wise 1-year subscription: Work Start Muhurta Planner, Monthly & Personal Year Guidance, Lucky Remedies, Kua Vastu & 12 personal Q&A answered by Acharya Nandram.',
    pricePaise: 99_900,
    intervalDays: 365,
    credits: 0,
    features: { ...FREE_FEATURES, mrpPaise: 2_49_900, usdCents: 29_00, usdMrpCents: 59_00, questionLimit: DEFAULT_MEMBER_QUESTION_LIMIT },
    sort: 5,
  }).onConflictDoNothing();
  ensured.add(db as object);
}

export function memberQuestionLimitFromPlan(plan?: { features?: { questionLimit?: number | null } | null } | null): number {
  const q = plan?.features?.questionLimit;
  return typeof q === 'number' && Number.isInteger(q) && q > 0 ? q : DEFAULT_MEMBER_QUESTION_LIMIT;
}

export function isActiveMemberSub(sub: Pick<MemberSubscription, 'endsAt'> | null | undefined, now = new Date()): boolean {
  if (!sub) return false;
  return new Date(sub.endsAt).getTime() > now.getTime();
}

export interface MemberSubSummary {
  subscribed: boolean;
  expired: boolean;
  subscriptionId: string | null;
  planCode: string | null;
  startsAt: string | null;
  endsAt: string | null;
  questionLimit: number;
  questionsUsed: number;
  questionsRemaining: number;
}

export function summarizeMemberSub(sub: MemberSubscription | null | undefined, now = new Date()): MemberSubSummary {
  if (!sub) {
    return {
      subscribed: false,
      expired: false,
      subscriptionId: null,
      planCode: null,
      startsAt: null,
      endsAt: null,
      questionLimit: 0,
      questionsUsed: 0,
      questionsRemaining: 0,
    };
  }
  const active = isActiveMemberSub(sub, now);
  return {
    subscribed: active,
    expired: !active,
    subscriptionId: sub.id,
    planCode: sub.planCode,
    startsAt: new Date(sub.startsAt).toISOString(),
    endsAt: new Date(sub.endsAt).toISOString(),
    questionLimit: sub.questionLimit,
    questionsUsed: sub.questionsUsed,
    questionsRemaining: active ? Math.max(0, sub.questionLimit - sub.questionsUsed) : 0,
  };
}

/** Ensures the member has an active paid/granted annual subscription, otherwise throws 402 PaymentRequiredError. */
export async function requireActiveMemberSubscription(userId: string, profileId: string, db: Db = getDb(), now = new Date()): Promise<MemberSubscription> {
  await ensureMemberCareTables(db);
  const [sub] = await db.select().from(memberSubscriptions)
    .where(and(eq(memberSubscriptions.userId, userId), eq(memberSubscriptions.profileId, profileId)))
    .limit(1);
  if (!isActiveMemberSub(sub, now)) {
    throw new PaymentRequiredError('MEMBER_SUBSCRIPTION_REQUIRED');
  }
  return sub;
}

/** Activates or extends a specific member's annual subscription. Safe inside payment fulfillment tx or admin grant. */
export async function activateMemberSubscription(params: {
  userId: string;
  profileId: string;
  planCode?: string;
  paymentId?: string | null;
  durationDays?: number;
  questionLimit?: number;
  grantedBy?: string | null;
}, db: Db = getDb()): Promise<MemberSubscription> {
  await ensureMemberCareTables(db);
  const [profile] = await db.select({ id: clientProfiles.id })
    .from(clientProfiles)
    .where(and(eq(clientProfiles.id, params.profileId), eq(clientProfiles.ownerId, params.userId)))
    .limit(1);
  if (!profile) throw new NotFoundError('PERSON_NOT_FOUND');

  const now = new Date();
  const days = Math.max(1, params.durationDays ?? 365);
  const quota = Math.max(1, params.questionLimit ?? DEFAULT_MEMBER_QUESTION_LIMIT);
  const planCode = params.planCode ?? MEMBER_ANNUAL_CODE;

  const [existing] = await db.select().from(memberSubscriptions)
    .where(and(eq(memberSubscriptions.userId, params.userId), eq(memberSubscriptions.profileId, params.profileId)))
    .limit(1);

  if (existing && isActiveMemberSub(existing, now)) {
    const newEnd = new Date(new Date(existing.endsAt).getTime() + days * 86_400_000);
    const [updated] = await db.update(memberSubscriptions).set({
      planCode,
      paymentId: params.paymentId ?? existing.paymentId,
      endsAt: newEnd,
      questionLimit: existing.questionLimit + quota,
      grantedBy: params.grantedBy ?? existing.grantedBy,
      updatedAt: now,
    }).where(eq(memberSubscriptions.id, existing.id)).returning();
    return updated;
  }

  const newEnd = new Date(now.getTime() + days * 86_400_000);
  if (existing) {
    const [renewed] = await db.update(memberSubscriptions).set({
      planCode,
      paymentId: params.paymentId ?? null,
      startsAt: now,
      endsAt: newEnd,
      questionLimit: quota,
      questionsUsed: 0,
      grantedBy: params.grantedBy ?? null,
      updatedAt: now,
    }).where(eq(memberSubscriptions.id, existing.id)).returning();
    return renewed;
  }

  const [inserted] = await db.insert(memberSubscriptions).values({
    userId: params.userId,
    profileId: params.profileId,
    planCode,
    paymentId: params.paymentId ?? null,
    startsAt: now,
    endsAt: newEnd,
    questionLimit: quota,
    questionsUsed: 0,
    grantedBy: params.grantedBy ?? null,
  }).returning();
  return inserted;
}

export async function listUserMembersWithCare(userId: string, db: Db = getDb()) {
  await ensureMemberCareTables(db);
  const [people, subs] = await Promise.all([
    listPeople(userId, db),
    db.select().from(memberSubscriptions).where(eq(memberSubscriptions.userId, userId)),
  ]);
  const byProfile = new Map(subs.map((s) => [s.profileId, s]));
  const now = new Date();
  return people.map((p) => ({
    person: p,
    subscription: summarizeMemberSub(byProfile.get(p.id), now),
  }));
}

/** Returns complete subscription-only guidance + Q&A for a member. Throws 402 if not actively subscribed! */
export async function getMemberCareHub(userId: string, profileId: string, db: Db = getDb()) {
  await ensureMemberCareTables(db);
  const person = await getPerson(userId, profileId, db);
  const sub = await requireActiveMemberSubscription(userId, profileId, db);
  const allPeople = await listPeople(userId, db);
  const questions = await db.select().from(memberQuestions)
    .where(and(eq(memberQuestions.userId, userId), eq(memberQuestions.profileId, profileId)))
    .orderBy(desc(memberQuestions.createdAt))
    .limit(100);

  const guidance = buildMemberAnnualGuidance(person, allPeople);
  return {
    person,
    subscription: summarizeMemberSub(sub),
    guidance,
    questions,
  };
}

/** Submits a limited question for Acharya Nandram under an active member subscription (atomic quota check). */
export async function askMemberQuestion(params: {
  userId: string;
  profileId: string;
  topic: QuestionTopic;
  question: string;
}, db: Db = getDb()): Promise<{ question: MemberQuestion; subscription: MemberSubSummary }> {
  await ensureMemberCareTables(db);
  const person = await getPerson(params.userId, params.profileId, db);
  const cleanTopic: QuestionTopic = QUESTION_TOPICS.includes(params.topic) ? params.topic : 'general';
  const cleanQuestion = params.question.trim();
  if (cleanQuestion.length < 8) throw new AuthError('QUESTION_TOO_SHORT', 400);

  return db.transaction(async (tx) => {
    const locked = await tx.execute(sql`
      SELECT id, ends_at, question_limit, questions_used
      FROM member_subscriptions
      WHERE user_id = ${params.userId} AND profile_id = ${params.profileId}
      FOR UPDATE
    `);
    const row = locked.rows[0] as { id: string; ends_at: string | Date; question_limit: number; questions_used: number } | undefined;
    if (!row || new Date(row.ends_at).getTime() <= Date.now()) {
      throw new PaymentRequiredError('MEMBER_SUBSCRIPTION_REQUIRED');
    }
    if (row.questions_used >= row.question_limit) {
      throw new AuthError('QUESTION_LIMIT_REACHED', 409);
    }

    const [updatedSub] = await tx.update(memberSubscriptions)
      .set({ questionsUsed: sql`${memberSubscriptions.questionsUsed} + 1`, updatedAt: new Date() })
      .where(eq(memberSubscriptions.id, row.id))
      .returning();

    const [q] = await tx.insert(memberQuestions).values({
      subscriptionId: row.id,
      userId: params.userId,
      profileId: params.profileId,
      memberName: person.fullName,
      topic: cleanTopic,
      question: cleanQuestion,
      answeredBy: MEMBER_EXPERT_NAME,
      status: 'pending',
    }).returning();

    return { question: q, subscription: summarizeMemberSub(updatedSub) };
  });
}

export async function listAdminMemberCare(db: Db = getDb()) {
  await ensureMemberCareTables(db);
  const [qs, subs] = await Promise.all([
    db.select().from(memberQuestions).orderBy(desc(memberQuestions.createdAt)).limit(200),
    db.select().from(memberSubscriptions).orderBy(desc(memberSubscriptions.updatedAt)).limit(200),
  ]);
  const userIds = [...new Set([...qs.map((q) => q.userId), ...subs.map((s) => s.userId)])];
  const userRows = userIds.length
    ? await db.select({ id: users.id, name: users.name, email: users.email, phone: users.phone, telegramChatId: users.telegramChatId })
      .from(users).where(inArray(users.id, userIds))
    : [];
  const profileIds = [...new Set(subs.map((s) => s.profileId))];
  const profileRows = profileIds.length
    ? await db.select({ id: clientProfiles.id, displayName: clientProfiles.displayName })
      .from(clientProfiles).where(inArray(clientProfiles.id, profileIds))
    : [];

  const uMap = new Map(userRows.map((u) => [u.id, u]));
  const pMap = new Map(profileRows.map((p) => [p.id, p]));
  const now = new Date();

  const questions = qs.map((q) => ({
    ...q,
    client: uMap.get(q.userId) ?? null,
  }));

  const subscriptions = subs.map((s) => ({
    ...s,
    active: isActiveMemberSub(s, now),
    memberName: pMap.get(s.profileId)?.displayName ?? 'Member',
    client: uMap.get(s.userId) ?? null,
  }));

  return {
    questions,
    subscriptions,
    counts: {
      pending: qs.filter((q) => q.status !== 'answered').length,
      answered: qs.filter((q) => q.status === 'answered').length,
      activeSubs: subscriptions.filter((s) => s.active).length,
    },
  };
}

export async function answerMemberQuestion(params: {
  questionId: string;
  answer: string;
  answeredBy?: string;
}, db: Db = getDb()): Promise<MemberQuestion> {
  await ensureMemberCareTables(db);
  const clean = params.answer.trim();
  if (clean.length < 4) throw new AuthError('ANSWER_TOO_SHORT', 400);
  const expert = params.answeredBy?.trim() || MEMBER_EXPERT_NAME;
  const [updated] = await db.update(memberQuestions).set({
    answer: clean,
    answeredBy: expert,
    answeredAt: new Date(),
    status: 'answered',
    updatedAt: new Date(),
  }).where(eq(memberQuestions.id, params.questionId)).returning();
  if (!updated) throw new NotFoundError('QUESTION_NOT_FOUND');
  return updated;
}

export type MemberPersonCareRow = { person: Person; subscription: MemberSubSummary };

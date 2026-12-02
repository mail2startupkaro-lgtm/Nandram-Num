import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/lib/db/client';
import { memberSubscriptions, users } from '@/lib/db/schema';
import { MEMBER_EXPERT_NAME } from '@/lib/member-care/constants';
import { activateMemberSubscription, answerMemberQuestion, listAdminMemberCare } from '@/lib/member-care/store';
import { resolveTelegramConfig, sendTelegramMessage } from '@/lib/telegram/bot';
import { withAdmin } from '@/lib/server/admin';
import { json, readJson } from '@/lib/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Admin / Acharya Prashant workspace: list all member annual subscriptions & client questions. */
export const GET = withAdmin(async () => json(await listAdminMemberCare()));

const AnswerBody = z.object({
  action: z.literal('answer'),
  questionId: z.string().min(1).max(64),
  answer: z.string().trim().min(4).max(4000),
  answeredBy: z.string().trim().min(2).max(80).optional(),
});

const GrantBody = z.object({
  action: z.literal('grant'),
  userId: z.string().min(1).max(64),
  profileId: z.string().min(1).max(64),
  durationDays: z.number().int().min(1).max(1825).default(365),
  questionLimit: z.number().int().min(1).max(200).default(12),
});

const QuotaBody = z.object({
  action: z.literal('quota'),
  subscriptionId: z.string().min(1).max(64),
  questionLimit: z.number().int().min(1).max(200),
});

export const PATCH = withAdmin(async (req) => {
  const body = z.union([AnswerBody, GrantBody, QuotaBody]).parse(await readJson(req, 20_000));
  const db = getDb();

  if (body.action === 'answer') {
    const q = await answerMemberQuestion({
      questionId: body.questionId,
      answer: body.answer,
      answeredBy: body.answeredBy || MEMBER_EXPERT_NAME,
    }, db);

    // Best-effort Telegram notification if client linked Telegram.
    (async () => {
      const [u] = await db.select({ telegramChatId: users.telegramChatId }).from(users).where(eq(users.id, q.userId)).limit(1);
      if (!u?.telegramChatId) return;
      const cfg = await resolveTelegramConfig(db);
      if (!cfg.enabled || !cfg.botToken) return;
      await sendTelegramMessage({
        token: cfg.botToken,
        chatId: u.telegramChatId,
        text: `Namaste! ${q.answeredBy} has answered your question for ${q.memberName}.\n\nQuestion: ${q.question.slice(0, 140)}\n\nGuidance: ${q.answer?.slice(0, 500)}\n\nOpen your Member Hub in My Account to read full guidance.`,
      });
    })().catch(() => {});

    return json({ question: q });
  }

  if (body.action === 'grant') {
    const sub = await activateMemberSubscription({
      userId: body.userId,
      profileId: body.profileId,
      durationDays: body.durationDays,
      questionLimit: body.questionLimit,
      grantedBy: 'admin',
    }, db);
    return json({ subscription: sub });
  }

  const [updated] = await db.update(memberSubscriptions)
    .set({ questionLimit: body.questionLimit, updatedAt: new Date() })
    .where(eq(memberSubscriptions.id, body.subscriptionId))
    .returning();
  return json({ subscription: updated });
});

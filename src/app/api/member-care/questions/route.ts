import { z } from 'zod';
import { QUESTION_TOPICS } from '@/lib/member-care/constants';
import { askMemberQuestion } from '@/lib/member-care/store';
import { json, readJson, withUser } from '@/lib/server/http';
import { rateLimit, tooMany } from '@/lib/server/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Submit a limited personal question answered by Acharya Prashant (strictly gated by active member subscription & quota). */
export const POST = withUser(async (req, user) => {
  const rl = rateLimit(`member-q:${user.id}`, 20, 15 * 60_000);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const body = z.object({
    profileId: z.string().min(1).max(64),
    topic: z.enum(QUESTION_TOPICS).default('general'),
    question: z.string().trim().min(8, 'Please write at least 8 characters').max(1500),
  }).parse(await readJson(req, 10_000));

  const res = await askMemberQuestion({
    userId: user.id,
    profileId: body.profileId,
    topic: body.topic,
    question: body.question,
  });

  return json(res, 201);
});

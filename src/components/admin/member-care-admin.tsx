'use client';
import * as React from 'react';
import { CheckCircle2, Clock, Crown, RefreshCw, Save, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { api } from '@/lib/client/api';
import { MEMBER_EXPERT_NAME, QUESTION_TOPIC_LABELS, type QuestionTopic } from '@/lib/member-care/constants';
import { cn } from '@/lib/utils';

interface AdminQuestion {
  id: string;
  userId: string;
  profileId: string;
  memberName: string;
  topic: string;
  question: string;
  answer: string | null;
  answeredBy: string;
  answeredAt: string | null;
  status: string;
  createdAt: string;
  client: { id: string; name: string | null; email: string | null; phone: string | null; telegramChatId: string | null } | null;
}

interface AdminSub {
  id: string;
  userId: string;
  profileId: string;
  memberName: string;
  planCode: string;
  startsAt: string;
  endsAt: string;
  questionLimit: number;
  questionsUsed: number;
  active: boolean;
  grantedBy: string | null;
  client: { id: string; name: string | null; email: string | null; phone: string | null } | null;
}

interface Data {
  questions: AdminQuestion[];
  subscriptions: AdminSub[];
  counts: { pending: number; answered: number; activeSubs: number };
}

export function MemberCareAdmin({ onCounts }: { onCounts?: (pendingCount: number) => void }) {
  const [data, setData] = React.useState<Data | null>(null);
  const [view, setView] = React.useState<'pending' | 'answered' | 'subs'>('pending');
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [byMap, setByMap] = React.useState<Record<string, string>>({});
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [msg, setMsg] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    const r = await api<Data>('/api/admin/member-care');
    setData(r);
    onCounts?.(r.counts.pending);
  }, [onCounts]);

  React.useEffect(() => { load(); }, [load]);

  async function submitAnswer(q: AdminQuestion) {
    const answer = (drafts[q.id] ?? q.answer ?? '').trim();
    const answeredBy = (byMap[q.id] ?? q.answeredBy ?? MEMBER_EXPERT_NAME).trim() || MEMBER_EXPERT_NAME;
    if (answer.length < 4) return;
    setBusyId(q.id);
    setMsg(null);
    try {
      await api('/api/admin/member-care', {
        method: 'PATCH',
        json: { action: 'answer', questionId: q.id, answer, answeredBy },
      });
      setMsg(`Answer saved by ${answeredBy} for ${q.memberName}.`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function extendSub(s: AdminSub, extraDays = 365, addQuestions = 12) {
    setBusyId(s.id);
    setMsg(null);
    try {
      await api('/api/admin/member-care', {
        method: 'PATCH',
        json: { action: 'grant', userId: s.userId, profileId: s.profileId, durationDays: extraDays, questionLimit: addQuestions },
      });
      setMsg(`Extended annual pass for ${s.memberName} (+${extraDays} days, +${addQuestions} Qs).`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  if (!data) return <div className="glass h-40 animate-pulse rounded-xl" />;
  const shownQuestions = data.questions.filter((q) => (view === 'pending' ? q.status !== 'answered' : q.status === 'answered'));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-semibold">
            <Crown className="h-5 w-5 text-gold" />
            Member Annual Care — {MEMBER_EXPERT_NAME} Q&amp;A
          </h2>
          <p className="text-sm text-muted-foreground">
            Answer limited questions from subscribed family members (auto-notifies clients connected on Telegram).
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load}><RefreshCw className="h-4 w-4" /> Refresh</Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setView('pending')}
          className={cn('rounded-full border px-3 py-1 text-sm', view === 'pending' ? 'border-gold bg-gold/20 font-semibold text-gold' : 'border-border')}
        >
          <Clock className="mr-1 inline h-3.5 w-3.5" /> Pending Questions ({data.counts.pending})
        </button>
        <button
          type="button"
          onClick={() => setView('answered')}
          className={cn('rounded-full border px-3 py-1 text-sm', view === 'answered' ? 'border-gold bg-gold/20 font-semibold text-gold' : 'border-border')}
        >
          <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> Answered ({data.counts.answered})
        </button>
        <button
          type="button"
          onClick={() => setView('subs')}
          className={cn('rounded-full border px-3 py-1 text-sm', view === 'subs' ? 'border-gold bg-gold/20 font-semibold text-gold' : 'border-border')}
        >
          <Sparkles className="mr-1 inline h-3.5 w-3.5" /> Active Member Passes ({data.counts.activeSubs})
        </button>
      </div>

      {msg && <p className="text-sm text-success" role="status">{msg}</p>}

      {view === 'subs' ? (
        <div className="space-y-2.5">
          {data.subscriptions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No member annual subscriptions yet.</p>
          ) : data.subscriptions.map((s) => (
            <div key={s.id} className="glass flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
              <div>
                <p className="font-semibold">
                  {s.memberName}{' '}
                  <Badge tone={s.active ? 'good' : 'warn'}>{s.active ? 'Active' : 'Expired'}</Badge>
                  {s.grantedBy && <span className="ml-2 text-xs text-muted-foreground">granted by {s.grantedBy}</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  Account: {s.client?.name || s.client?.email || s.client?.phone || s.userId} · Ends{' '}
                  {new Date(s.endsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · Questions{' '}
                  <strong>{s.questionsUsed} / {s.questionLimit}</strong>
                </p>
              </div>
              <Button size="sm" variant="outline" disabled={busyId === s.id} onClick={() => extendSub(s)}>
                +1 Year &amp; +12 Qs
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {shownQuestions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No {view} questions right now.</p>
          ) : shownQuestions.map((q) => {
            const topicLabel = QUESTION_TOPIC_LABELS[q.topic as QuestionTopic]?.en ?? q.topic;
            const draft = drafts[q.id] ?? q.answer ?? '';
            const answeredBy = byMap[q.id] ?? q.answeredBy ?? MEMBER_EXPERT_NAME;
            return (
              <div key={q.id} className="glass rounded-xl border border-border/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-gold">{q.memberName}</span>
                    <Badge>{topicLabel}</Badge>
                    <span className="text-muted-foreground">
                      Client: {q.client?.name || q.client?.email || q.client?.phone || q.userId}
                    </span>
                  </div>
                  <span className="text-muted-foreground">{new Date(q.createdAt).toLocaleString('en-IN')}</span>
                </div>

                <p className="rounded-lg bg-muted/40 p-3 text-sm font-medium">{q.question}</p>

                <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
                  <Field label="Answered by">
                    <Input value={answeredBy} onChange={(e) => setByMap({ ...byMap, [q.id]: e.target.value })} />
                  </Field>
                  <Field label="Personal Answer">
                    <textarea
                      rows={3}
                      className="w-full rounded-md border border-input bg-background/70 p-2.5 text-sm"
                      placeholder={`Write ${MEMBER_EXPERT_NAME}'s guidance for ${q.memberName}…`}
                      value={draft}
                      onChange={(e) => setDrafts({ ...drafts, [q.id]: e.target.value })}
                    />
                  </Field>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <Button
                    size="sm"
                    variant="gold"
                    disabled={busyId === q.id || draft.trim().length < 4}
                    onClick={() => submitAnswer(q)}
                  >
                    <Save className="h-4 w-4" />
                    {busyId === q.id ? 'Saving…' : q.status === 'answered' ? 'Update Answer' : 'Send Answer'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

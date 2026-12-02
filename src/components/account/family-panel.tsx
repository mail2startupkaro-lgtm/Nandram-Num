'use client';
import * as React from 'react';
import Link from 'next/link';
import { Crown, Lock, Pencil, Sparkles, Trash2, UserPlus, Users, X } from 'lucide-react';
import { useApp } from '@/components/layout/providers';
import { Button, buttonVariants } from '@/components/ui/button';
import { ChipGroup, Field, Input, Select } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { api, ApiError } from '@/lib/client/api';
import { todayIST, toIso } from '@/lib/numerology';
import { FAMILY_RELATIONS, type FamilyRelation } from '@/lib/numerology/schemas';
import { toIsoDate, type PersonLite } from '@/lib/reading/intake';
import { RELATION_LABEL } from '@/components/reading/labels';
import { formatMoney } from '@/lib/billing/currency';
import type { MemberSubSummary } from '@/lib/member-care/store';
import { MemberCareDrawer, MemberSubscribeModal, type MemberPlanInfo } from '@/components/account/member-care-hub';

type Person = PersonLite & { id: string };
interface MemberRow { person: Person; subscription: MemberSubSummary }
interface Form { relation: FamilyRelation; fullName: string; gender: 'male' | 'female' | 'other'; dob: string; timeOfBirth: string; placeOfBirth: string; mobile: string; signedName: string }
const EMPTY: Form = { relation: 'spouse', fullName: '', gender: 'male', dob: '', timeOfBirth: '', placeOfBirth: '', mobile: '', signedName: '' };

const T = {
  en: {
    title: 'Sankalp 365 · My Family & Annual Numerology Suite',
    sub: 'Manage family profiles and unlock Sankalp 365 per member: 365-Day Good/Bad Calendar, Work Start Planner, Manifestation & Remedies, Reminders & Rules-Based Numerologist Assistant + Q&A.',
    add: 'Add family member', edit: 'Edit', del: 'Remove', save: 'Save', cancel: 'Cancel', reading: 'Get a reading',
    none: 'No one saved yet. Add yourself or family members here to unlock Sankalp 365 (Annual Numerology Suite).',
    relation: 'Relation', name: 'Full name (English letters)', gender: 'Gender', male: 'Male', female: 'Female', dob: 'Date of birth',
    tob: 'Time of birth (optional)', pob: 'Place of birth (optional)', mobile: 'Mobile number (optional)', signed: 'Name as signed (optional)',
    confirm: (n: string) => `Remove ${n}? Their saved readings will be deleted too. Paid orders are kept.`,
    err: 'Could not save. Please write the name in English letters (A–Z) and check the date of birth.',
    limit: 'You have reached the limit of saved people.', born: 'Born',
    openHub: 'Open Sankalp 365 Hub', unlock: 'Explore Sankalp 365', activate: 'Activate Sankalp 365', active: 'Sankalp 365 Active', locked: 'Sankalp 365 Locked', expired: 'Sankalp 365 Expired',
  },
  hi: {
    title: 'संकल्प 365 · मेरा परिवार एवं वार्षिक अंकज्योतिष पैकेज',
    sub: 'परिवार के सदस्यों का विवरण सहेजें और प्रत्येक सदस्य के लिए संकल्प 365 अनलॉक करें: 365-दिन शुभ-अशुभ कैलेंडर, कार्य शुभारंभ योजना, मेनिफेस्टेशन गाइड, रिमाइंडर, उपाय और नियम-आधारित पर्सनल असिस्टेंट।',
    add: 'परिवार का सदस्य जोड़ें', edit: 'बदलें', del: 'हटाएं', save: 'सहेजें', cancel: 'रद्द करें', reading: 'रीडिंग लें',
    none: 'अभी कोई सहेजा नहीं गया। संकल्प 365 (वार्षिक अंकज्योतिष पैकेज) के लिए यहाँ परिवार के सदस्य जोड़ें।',
    relation: 'संबंध', name: 'पूरा नाम (अंग्रेज़ी अक्षरों में)', gender: 'लिंग', male: 'पुरुष', female: 'महिला', dob: 'जन्म तिथि',
    tob: 'जन्म समय (वैकल्पिक)', pob: 'जन्म स्थान (वैकल्पिक)', mobile: 'मोबाइल नंबर (वैकल्पिक)', signed: 'हस्ताक्षर में नाम (वैकल्पिक)',
    confirm: (n: string) => `${n} को हटाएं? उनकी सहेजी गई रीडिंग भी हट जाएंगी। भुगतान किए गए ऑर्डर बने रहेंगे।`,
    err: 'सहेजा नहीं जा सका। कृपया नाम अंग्रेज़ी अक्षरों (A–Z) में लिखें और जन्म तिथि जाँचें।',
    limit: 'सहेजे गए व्यक्तियों की सीमा पूरी हो गई।', born: 'जन्म',
    openHub: 'संकल्प 365 हब खोलें', unlock: 'संकल्प 365 देखें', activate: 'संकल्प 365 सक्रिय करें', active: 'संकल्प 365 सक्रिय', locked: 'संकल्प 365 लॉक', expired: 'संकल्प 365 समाप्त',
  },
};

const EMPTY_SUB: MemberSubSummary = {
  subscribed: false, expired: false, subscriptionId: null, planCode: null,
  startsAt: null, endsAt: null, questionLimit: 0, questionsUsed: 0, questionsRemaining: 0,
};

/** "My family" card grid: displays Sankalp 365 (Annual Numerology Suite) per member. */
export function FamilyPanel({ mode = 'browse' }: { mode?: 'browse' | 'checkout' }) {
  const { lang } = useApp();
  const hi = lang === 'hi';
  const t = T[lang];
  const [members, setMembers] = React.useState<MemberRow[] | null>(null);
  const [plan, setPlan] = React.useState<MemberPlanInfo | null>(null);
  const [editing, setEditing] = React.useState<string | null>(null); // id, 'new' or null
  const [f, setF] = React.useState<Form>(EMPTY);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [hubMember, setHubMember] = React.useState<MemberRow | null>(null);
  const [subTarget, setSubTarget] = React.useState<Person | null>(null);
  const [highlightId, setHighlightId] = React.useState<string | null>(null);

  React.useEffect(() => {
    try {
      const m = new URLSearchParams(window.location.search).get('member');
      if (m) setHighlightId(m);
    } catch { /* ignore */ }
  }, []);

  const load = React.useCallback(async () => {
    try {
      const r = await api<{ plan: MemberPlanInfo | null; members: MemberRow[] }>('/api/member-care');
      setPlan(r.plan);
      setMembers(r.members);
    } catch {
      const fallback = await api<{ people: Person[] }>('/api/people').catch(() => ({ people: [] }));
      setMembers(fallback.people.map((person) => ({ person, subscription: EMPTY_SUB })));
    }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const people = members ? members.map((m) => m.person) : null;

  function open(p: Person | null) {
    setError(null);
    if (!p) { setF({ ...EMPTY, relation: people?.some((x) => x.relation === 'self') ? 'spouse' : 'self' }); setEditing('new'); return; }
    setF({ relation: p.relation, fullName: p.fullName, gender: p.gender, dob: toIsoDate(p.dob), timeOfBirth: p.timeOfBirth ?? '', placeOfBirth: p.placeOfBirth ?? '', mobile: p.mobile ?? '', signedName: p.signedName ?? '' });
    setEditing(p.id);
  }
  async function save() {
    setBusy(true); setError(null);
    const body = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
    try {
      if (editing === 'new') await api('/api/people', { method: 'POST', json: body });
      else await api(`/api/people/${editing}`, { method: 'PATCH', json: body });
      setEditing(null); await load();
    } catch (e) { setError(e instanceof ApiError && e.body.error === 'FAMILY_LIMIT' ? t.limit : t.err); }
    finally { setBusy(false); }
  }
  async function remove(p: Person) {
    if (!window.confirm(t.confirm(p.fullName))) return;
    try { await api(`/api/people/${p.id}`, { method: 'DELETE' }); await load(); } catch { setError(t.err); }
  }
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const ok = /[A-Za-z]{2}/.test(f.fullName) && !!f.dob;

  return (
    <section id="family" className="glass scroll-mt-24 rounded-lg p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-xl font-semibold"><Users className="h-5 w-5 text-gold" />{t.title}</h2>
        {editing === null && <Button size="sm" variant="gold" onClick={() => open(null)}><UserPlus className="h-4 w-4" />{t.add}</Button>}
      </div>
      <p className="mb-3 text-sm text-muted-foreground">{t.sub}</p>

      {plan && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold/30 bg-gold/5 px-3.5 py-2.5 text-xs">
          <span>
            <strong className="text-gold">{hi ? 'संकल्प 365 (वार्षिक पैकेज):' : 'Sankalp 365 Annual Suite:'}</strong>{' '}
            {hi ? `365-दिन शुभ-अशुभ कैलेंडर, कार्य शुभारंभ, मेनिफेस्टेशन, रिमाइंडर व पर्सनल असिस्टेंट + आचार्य प्रशांत से ${plan.questionLimit} प्रश्न`
              : `365-Day Good/Bad Calendar, Work Start Planner, Manifestation, Reminders & Automated Assistant + ${plan.questionLimit} Expert Q&As`}
          </span>
          <span className="font-semibold text-gold">
            <span className="mr-1.5 font-normal text-muted-foreground line-through">{formatMoney(plan.price.real, plan.price.currency)}</span>
            {formatMoney(plan.price.price, plan.price.currency)} / {hi ? 'सदस्य / वर्ष' : 'member / yr'}
          </span>
        </div>
      )}

      {editing !== null && (
        <div className="mb-4 space-y-3 rounded-lg border border-gold/40 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.relation} htmlFor="fm-rel"><Select id="fm-rel" value={f.relation} onChange={set('relation')}>{FAMILY_RELATIONS.map((r) => <option key={r} value={r}>{RELATION_LABEL[r][lang]}</option>)}</Select></Field>
            <Field label={t.name} htmlFor="fm-name" required><Input id="fm-name" value={f.fullName} onChange={set('fullName')} maxLength={120} /></Field>
            <Field label={t.dob} htmlFor="fm-dob" required><Input id="fm-dob" type="date" min="1900-01-01" max={toIso(todayIST())} value={f.dob} onChange={set('dob')} /></Field>
            <Field label={t.gender}><ChipGroup options={[{ value: 'male', label: t.male }, { value: 'female', label: t.female }]} value={[f.gender]} onChange={(v) => setF({ ...f, gender: (v[0] as Form['gender']) ?? 'male' })} /></Field>
            <Field label={t.tob} htmlFor="fm-tob"><Input id="fm-tob" type="time" value={f.timeOfBirth} onChange={set('timeOfBirth')} /></Field>
            <Field label={t.pob} htmlFor="fm-pob"><Input id="fm-pob" value={f.placeOfBirth} onChange={set('placeOfBirth')} maxLength={120} /></Field>
            <Field label={t.mobile} htmlFor="fm-mob"><Input id="fm-mob" type="tel" inputMode="tel" value={f.mobile} onChange={set('mobile')} maxLength={20} /></Field>
            <Field label={t.signed} htmlFor="fm-sig"><Input id="fm-sig" value={f.signedName} onChange={set('signedName')} maxLength={120} /></Field>
          </div>
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex gap-2"><Button variant="gold" size="sm" disabled={!ok || busy} onClick={save}>{t.save}</Button><Button variant="ghost" size="sm" onClick={() => setEditing(null)}><X className="h-4 w-4" />{t.cancel}</Button></div>
        </div>
      )}
      {members === null ? <div className="h-16 animate-pulse rounded-md bg-muted/40" /> : members.length === 0 ? <p className="text-sm text-muted-foreground">{t.none}</p> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {members.map((row) => {
            const { person: p, subscription: s } = row;
            return (
              <li key={p.id} className={`flex flex-col justify-between rounded-lg border p-3.5 ${highlightId === p.id ? 'border-gold ring-2 ring-gold/60 bg-gold/5' : 'border-border/60'}`}>
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-semibold">
                      {p.fullName}{' '}
                      <span className="ml-1 rounded-full bg-gold/15 px-2 py-0.5 text-xs font-medium text-gold">{RELATION_LABEL[p.relation][lang]}</span>
                    </p>
                    {s.subscribed ? (
                      <Badge tone="good">{t.active}</Badge>
                    ) : (
                      <Badge tone={s.expired ? 'bad' : 'warn'}><Lock className="mr-1 inline h-3 w-3" />{s.expired ? t.expired : t.locked}</Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t.born} {toIsoDate(p.dob).split('-').reverse().join('-')}{p.placeOfBirth ? ` · ${p.placeOfBirth}` : ''}{p.mobile ? ` · ${p.mobile}` : ''}
                  </p>
                  {s.subscribed && s.endsAt ? (
                    <p className="mt-1.5 text-xs text-emerald-400">
                      {hi ? `वैध: ${new Date(s.endsAt).toLocaleDateString('hi-IN')} · ${s.questionsRemaining}/${s.questionLimit} प्रश्न शेष`
                        : `Valid till ${new Date(s.endsAt).toLocaleDateString('en-IN')} · ${s.questionsRemaining}/${s.questionLimit} Qs left`}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      {hi ? 'कार्य शुभारंभ, शुभ-अशुभ कैलेंडर व पर्सनल असिस्टेंट संकल्प 365 से अनलॉक होते हैं।'
                        : 'Good/Bad Calendar, Work Start Planner & Assistant unlock with Sankalp 365.'}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-border/40">
                  {s.subscribed ? (
                    <Button size="sm" variant="gold" onClick={() => setHubMember(row)}>
                      <Crown className="h-3.5 w-3.5" /> {t.openHub}
                    </Button>
                  ) : mode === 'browse' ? (
                    <Link
                      href={`/annual-numerology-package?member=${encodeURIComponent(p.id)}#activate-annual`}
                      className={buttonVariants({ size: 'sm', variant: 'gold' })}
                    >
                      <Crown className="h-3.5 w-3.5" /> {t.unlock} {plan ? `(${formatMoney(plan.price.price, plan.price.currency)})` : ''}
                    </Link>
                  ) : (
                    <Button size="sm" variant="gold" onClick={() => setSubTarget(p)} disabled={!plan}>
                      <Crown className="h-3.5 w-3.5" /> {t.activate} {plan ? `(${formatMoney(plan.price.price, plan.price.currency)})` : ''}
                    </Button>
                  )}
                  <Link href={`/reading?for=${encodeURIComponent(p.id)}`} className={buttonVariants({ size: 'sm', variant: 'outline' })}><Sparkles className="h-4 w-4" />{t.reading}</Link>
                  <Button size="sm" variant="ghost" onClick={() => open(p)}><Pencil className="h-4 w-4" />{t.edit}</Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(p)} className="text-danger"><Trash2 className="h-4 w-4" />{t.del}</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {hubMember && (
        <MemberCareDrawer
          person={hubMember.person}
          initialSub={hubMember.subscription}
          plan={plan}
          onClose={() => setHubMember(null)}
          onOpenSubscribe={() => { setHubMember(null); setSubTarget(hubMember.person); }}
        />
      )}

      {subTarget && plan && (
        <MemberSubscribeModal
          person={subTarget}
          plan={plan}
          onClose={() => setSubTarget(null)}
          onSubscribed={async () => {
            const targetId = subTarget.id;
            setSubTarget(null);
            await load();
            const r = await api<{ members: MemberRow[] }>('/api/member-care').catch(() => null);
            const found = r?.members.find((m) => m.person.id === targetId);
            if (found?.subscription.subscribed) setHubMember(found);
          }}
        />
      )}
    </section>
  );
}

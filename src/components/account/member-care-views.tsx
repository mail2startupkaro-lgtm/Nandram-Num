'use client';
import * as React from 'react';
import {
  AlertTriangle, Bell, Bot, Calendar, CheckCircle2, ChevronLeft, ChevronRight,
  Clock, Compass, Download, Flame, Palette, Send, Sparkles, Star, Sun,
} from 'lucide-react';
import { useApp } from '@/components/layout/providers';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { api, ApiError } from '@/lib/client/api';
import { WORK_CATEGORIES, WORK_CATEGORY_LABELS, type WorkCategory } from '@/lib/member-care/constants';
import type { AssistantResponse, AutomatedReminder, CalendarDay } from '@/lib/member-care/agent';
import type { MemberAnnualGuidance } from '@/lib/member-care/guidance';
import { cn } from '@/lib/utils';

const WD_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WD_SHORT_HI = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const MONTH_TITLE_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_TITLE_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];

function downloadRemindersIcs(memberName: string, days: CalendarDay[], reminders: AutomatedReminder[], hi: boolean) {
  const escIcs = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const nextDays = days.slice(0, 60).filter((d) => d.rating !== 'moderate');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//myNumerologist//Member Annual Numerology Care//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escIcs(`${memberName} Numerology Calendar`)}`,
  ];

  for (const d of nextDays) {
    const stamp = d.iso.replace(/-/g, '');
    const title = d.rating === 'good'
      ? `${d.isPowerDay ? '★ Power' : '✓ Good'} Day (${d.score}%) — ${memberName.split(' ')[0]}`
      : `⚠ Caution Day (${d.score}%) — ${memberName.split(' ')[0]}`;
    const desc = hi
      ? `${d.headline.hi}\\nशुभ कार्य: ${d.goodFor.hi}\\nसावधानी: ${d.caution.hi}\\nउपाय: ${d.remedy.hi}`
      : `${d.headline.en}\\nGood For: ${d.goodFor.en}\\nCaution: ${d.caution.en}\\nRemedy: ${d.remedy.en}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:mn-${stamp}-${d.personalDay}@mynumerologist.com`,
      `DTSTAMP:${stamp}T023000Z`,
      `DTSTART;VALUE=DATE:${stamp}`,
      `SUMMARY:${escIcs(title)}`,
      `DESCRIPTION:${escIcs(desc)}`,
      'BEGIN:VALARM',
      'TRIGGER:PT8H',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escIcs(title)}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }

  for (const r of reminders) {
    const stamp = r.dateIso.replace(/-/g, '');
    lines.push(
      'BEGIN:VEVENT',
      `UID:mn-rem-${r.id}@mynumerologist.com`,
      `DTSTAMP:${stamp}T023000Z`,
      `DTSTART;VALUE=DATE:${stamp}`,
      `SUMMARY:${escIcs(hi ? r.title.hi : r.title.en)}`,
      `DESCRIPTION:${escIcs(hi ? r.message.hi : r.message.en)}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `${memberName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-numerology-calendar.ics`,
  });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** 1. Full 12-Month Individual Good / Bad Numerology Calendar + Start Work Highlighter */
export function NumerologyCalendarTab({
  memberName,
  g,
  onAskAboutDate,
}: {
  memberName: string;
  g: MemberAnnualGuidance;
  onAskAboutDate: (iso: string) => void;
}) {
  const { lang } = useApp();
  const hi = lang === 'hi';
  const L = (en: string, h: string) => (hi ? h : en);

  const months = React.useMemo(() => {
    const map = new Map<string, CalendarDay[]>();
    for (const d of g.numerologyCalendar.days) {
      const key = d.iso.slice(0, 7);
      const arr = map.get(key) ?? [];
      arr.push(d);
      map.set(key, arr);
    }
    return [...map.entries()].map(([key, days]) => ({ key, days }));
  }, [g.numerologyCalendar.days]);

  const [mIdx, setMIdx] = React.useState(0);
  const [goalFilter, setGoalFilter] = React.useState<WorkCategory | 'all'>('all');
  const [selectedIso, setSelectedIso] = React.useState(g.asOf);

  const activeMonth = months[mIdx] ?? months[0];
  const monthDays = activeMonth?.days ?? [];
  const leadingBlanks = monthDays.length > 0 ? monthDays[0].weekday : 0;

  const selectedDay = React.useMemo(
    () => g.numerologyCalendar.days.find((d) => d.iso === selectedIso)
      ?? g.numerologyCalendar.days.find((d) => d.iso === g.asOf)
      ?? monthDays[0],
    [g.numerologyCalendar.days, g.asOf, monthDays, selectedIso],
  );

  const goodCnt = monthDays.filter((d) => d.rating === 'good').length;
  const badCnt = monthDays.filter((d) => d.rating === 'bad').length;
  const workMatchCnt = monthDays.filter((d) => d.rating !== 'bad' && (goalFilter === 'all' ? d.bestFor.length > 0 && d.rating === 'good' : d.bestFor.includes(goalFilter))).length;

  return (
    <div className="space-y-4">
      {/* Top Bar: Month Switcher + Goal Highlight + ICS Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/30 bg-gold/5 p-3.5">
        <div className="flex items-center gap-2">
          <Button type="button" size="icon" variant="outline" disabled={mIdx <= 0} onClick={() => setMIdx((i) => Math.max(0, i - 1))} aria-label={L('Previous month', 'पिछला माह')}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-[155px] text-center">
            <p className="font-serif text-lg font-bold text-gold">
              {monthDays[0] ? `${hi ? MONTH_TITLE_HI[monthDays[0].month - 1] : MONTH_TITLE_EN[monthDays[0].month - 1]} ${monthDays[0].year}` : ''}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {L(`${goodCnt} Good · ${badCnt} Caution · ${workMatchCnt} Start Work`, `${goodCnt} शुभ · ${badCnt} सावधानी · ${workMatchCnt} कार्य आरंभ`)}
            </p>
          </div>
          <Button type="button" size="icon" variant="outline" disabled={mIdx >= months.length - 1} onClick={() => setMIdx((i) => Math.min(months.length - 1, i + 1))} aria-label={L('Next month', 'अगला माह')}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={goalFilter} onChange={(e) => setGoalFilter(e.target.value as WorkCategory | 'all')} className="h-9 w-56 text-xs">
            <option value="all">{L('All Good & Caution Days', 'सभी शुभ व सावधानी दिन')}</option>
            {WORK_CATEGORIES.map((c) => (
              <option key={c} value={c}>{L('Highlight:', 'चुनें:')} {hi ? WORK_CATEGORY_LABELS[c].hi : WORK_CATEGORY_LABELS[c].en}</option>
            ))}
          </Select>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => downloadRemindersIcs(memberName, g.numerologyCalendar.days, g.reminders, hi)}
          >
            <Download className="h-3.5 w-3.5" /> {L('Sync Calendar (.ics)', 'कैलेंडर (.ics)')}
          </Button>
        </div>
      </div>

      {/* Colour Key */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm border border-emerald-400 bg-emerald-500/25" />{L('Good Day / Best to Start', 'शुभ दिन / कार्य शुभारंभ')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm border border-gold bg-gold/25" />{L('Power Day (Peak Alignment)', 'महाशुभ दिन (उच्चतम योग)')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm border border-border bg-muted/30" />{L('Moderate / Routine', 'सामान्य / नियमित')}</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm border border-danger/60 bg-danger/15" />{L('Bad / Caution (Avoid Starts)', 'सावधानी / अशुभ (शुभारंभ टालें)')}</span>
      </div>

      {/* 7-Column Calendar Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {(hi ? WD_SHORT_HI : WD_SHORT_EN).map((wd) => (
          <div key={wd} className="pb-1 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{wd}</div>
        ))}
        {Array.from({ length: leadingBlanks }).map((_, i) => <div key={`b-${i}`} className="min-h-[66px]" />)}
        {monthDays.map((d) => {
          const isToday = d.iso === g.asOf;
          const isSelected = selectedDay?.iso === d.iso;
          const goalMatch = goalFilter === 'all' ? false : d.rating !== 'bad' && d.bestFor.includes(goalFilter);
          return (
            <button
              key={d.iso}
              type="button"
              onClick={() => setSelectedIso(d.iso)}
              className={cn(
                'relative flex min-h-[66px] flex-col justify-between rounded-lg border p-1.5 text-left transition hover:border-gold',
                d.isPowerDay ? 'border-gold/80 bg-gold/15'
                  : d.rating === 'good' ? 'border-emerald-500/45 bg-emerald-500/10'
                    : d.rating === 'bad' ? 'border-danger/45 bg-danger/10'
                      : 'border-border/60 bg-background/40',
                goalFilter !== 'all' && !goalMatch && 'opacity-45',
                goalMatch && 'ring-1 ring-gold',
                isSelected && 'ring-2 ring-gold ring-offset-1 ring-offset-background',
              )}
            >
              <div className="flex items-center justify-between gap-0.5">
                <span className={cn('text-xs font-bold sm:text-sm', isToday && 'rounded bg-gold px-1 text-background')}>
                  {d.day}
                </span>
                {d.isPowerDay ? <Star className="h-3 w-3 fill-gold text-gold" />
                  : d.rating === 'bad' ? <AlertTriangle className="h-3 w-3 text-danger" />
                    : d.rating === 'good' ? <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                      : null}
              </div>
              <div className="space-y-0.5 text-[10px] leading-tight">
                <p className={cn('font-semibold', d.rating === 'good' ? 'text-emerald-300' : d.rating === 'bad' ? 'text-danger' : 'text-muted-foreground')}>
                  {d.score}%
                </p>
                <p className="truncate text-[9px] text-muted-foreground">
                  {L(`PD ${d.personalDay}`, `दि ${d.personalDay}`)}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Date Detail Inspector */}
      {selectedDay && (
        <div className={cn(
          'rounded-xl border p-4 space-y-3',
          selectedDay.rating === 'good' ? 'border-emerald-500/50 bg-emerald-500/5'
            : selectedDay.rating === 'bad' ? 'border-danger/50 bg-danger/5'
              : 'border-gold/40 bg-gold/5',
        )}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-muted-foreground">
                {L(`Date #${selectedDay.dayNumber} · Personal Day #${selectedDay.personalDay} · Personal Month #${selectedDay.personalMonth}`,
                  `तिथि अंक ${selectedDay.dayNumber} · व्यक्तिगत दिन ${selectedDay.personalDay} · माह ${selectedDay.personalMonth}`)}
              </p>
              <h4 className="font-serif text-lg font-bold">
                {hi ? selectedDay.dateLabel.hi : selectedDay.dateLabel.en} · {hi ? selectedDay.weekdayLabel.hi : selectedDay.weekdayLabel.en}
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={selectedDay.rating === 'good' ? 'good' : selectedDay.rating === 'bad' ? 'bad' : 'gold'}>
                {selectedDay.isPowerDay ? L(`Power Good Day · ${selectedDay.score}%`, `महाशुभ दिवस · ${selectedDay.score}%`)
                  : selectedDay.rating === 'good' ? L(`Good Day · ${selectedDay.score}%`, `शुभ दिन · ${selectedDay.score}%`)
                    : selectedDay.rating === 'bad' ? L(`Caution / Bad Day · ${selectedDay.score}%`, `सावधानी दिवस · ${selectedDay.score}%`)
                      : L(`Moderate Day · ${selectedDay.score}%`, `सामान्य दिन · ${selectedDay.score}%`)}
              </Badge>
              <Button type="button" size="sm" variant="outline" onClick={() => onAskAboutDate(selectedDay.iso)}>
                <Bot className="h-3.5 w-3.5" /> {L('Ask Assistant', 'सहायक से पूछें')}
              </Button>
            </div>
          </div>

          <p className="text-sm font-medium">{hi ? selectedDay.headline.hi : selectedDay.headline.en}</p>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
              <p className="flex items-center gap-1 font-semibold text-gold"><Clock className="h-3.5 w-3.5" /> {L('Best Time Window', 'शुभ मुहूर्त समय')}</p>
              <p className="mt-1 text-muted-foreground">{hi ? selectedDay.luckyTime.hi : selectedDay.luckyTime.en}</p>
            </div>
            <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
              <p className="flex items-center gap-1 font-semibold text-gold"><Palette className="h-3.5 w-3.5" /> {L('Lucky Colour', 'शुभ रंग')}</p>
              <p className="mt-1 text-muted-foreground">{hi ? selectedDay.luckyColour.hi : selectedDay.luckyColour.en}</p>
            </div>
            <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
              <p className="font-semibold text-emerald-400">{L('Best to Start / Focus', 'आज के लिए उत्तम कार्य')}</p>
              <p className="mt-1 text-muted-foreground">{hi ? selectedDay.goodFor.hi : selectedDay.goodFor.en}</p>
            </div>
            <div className="rounded-lg border border-border/60 bg-background/60 p-2.5">
              <p className="font-semibold text-amber-400">{L('What to Avoid / Caution', 'क्या टालें / सावधानी')}</p>
              <p className="mt-1 text-muted-foreground">{hi ? selectedDay.caution.hi : selectedDay.caution.en}</p>
            </div>
          </div>

          <p className="rounded-lg border border-gold/30 bg-background/70 px-3 py-2 text-xs text-gold">
            <strong>✦ {L('Quick Daily Remedy:', 'आज का सरल उपाय:')}</strong> {hi ? selectedDay.remedy.hi : selectedDay.remedy.en}
          </p>
        </div>
      )}
    </div>
  );
}

interface ChatTurn {
  id: string;
  userText?: string;
  agent: AssistantResponse;
}

/** 2. Automated Rules-Based Personal Numerologist Assistant (unlimited instant responses) */
export function PersonalAssistantTab({
  profileId,
  g,
  prefillDate,
  onClearPrefillDate,
}: {
  profileId: string;
  g: MemberAnnualGuidance;
  prefillDate: string | null;
  onClearPrefillDate: () => void;
}) {
  const { lang } = useApp();
  const hi = lang === 'hi';
  const L = (en: string, h: string) => (hi ? h : en);

  const [turns, setTurns] = React.useState<ChatTurn[]>(() => [{ id: 'init', agent: g.assistantBrief }]);
  const [query, setQuery] = React.useState('');
  const [checkDate, setCheckDate] = React.useState('');
  const [workCat, setWorkCat] = React.useState<WorkCategory | ''>('');
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  const sendQuery = React.useCallback(async (text: string, dateIso?: string, cat?: WorkCategory) => {
    const clean = text.trim();
    if (!clean) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await api<{ response: AssistantResponse }>('/api/member-care/assistant', {
        method: 'POST',
        json: {
          profileId,
          query: clean,
          targetDateIso: dateIso || undefined,
          workCategory: cat || undefined,
        },
      });
      setTurns((prev) => [...prev, { id: `${Date.now()}`, userText: clean, agent: res.response }]);
      setQuery('');
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : L('Assistant unavailable right now.', 'सहायक अभी उपलब्ध नहीं है।'));
    } finally {
      setBusy(false);
    }
  }, [profileId, hi]);

  React.useEffect(() => {
    if (!prefillDate) return;
    setCheckDate(prefillDate);
    sendQuery(L(`Check date ${prefillDate} — good or bad day for me?`, `तारीख ${prefillDate} की जाँच करें — मेरे लिए शुभ है या सावधानी का?`), prefillDate);
    onClearPrefillDate();
  }, [prefillDate, onClearPrefillDate, sendQuery, hi]);

  const QUICK_PROMPTS = [
    { en: 'Best days to start business / job?', hi: 'नया कार्य / नौकरी शुरू करने की शुभ तिथियाँ?' },
    { en: 'My manifestation ritual & peak days', hi: 'मेरी मेनिफेस्टेशन विधि और श्रेष्ठ दिन' },
    { en: 'Show upcoming good & bad days', hi: 'आगामी शुभ और सावधानी के दिन दिखाएँ' },
    { en: 'Remedies for obstacles & weak numbers', hi: 'बाधाओं और कमजोर अंकों के उपाय' },
    { en: 'Love, marriage & family harmony guidance', hi: 'संबंध, विवाह व परिवार सामंजस्य सलाह' },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-gold/40 bg-gold/10 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-gold" />
            <div>
              <h3 className="font-semibold text-gold">
                {L('Automated Personal Numerologist Assistant (Rules-Based Agent)', 'स्वचालित व्यक्तिगत अंकज्योतिष सहायक (नियम-आधारित एजेंट)')}
              </h3>
              <p className="text-xs text-muted-foreground">
                {L(`Instant unlimited guidance tuned to ${g.member.name.split(' ')[0]}'s Moolank #${g.member.moolank}, Bhagyank #${g.member.bhagyank}, Kua #${g.member.kua} & PY #${g.personalYearGuidance.personalYear}.`,
                  `${g.member.name.split(' ')[0]} के मूलांक ${g.member.moolank}, भाग्यांक ${g.member.bhagyank}, कुआ ${g.member.kua} व वर्ष ${g.personalYearGuidance.personalYear} पर आधारित त्वरित मार्गदर्शन।`)}
              </p>
            </div>
          </div>
          <Badge tone="good">{L('Instant · Unlimited', 'त्वरित · असीमित')}</Badge>
        </div>
      </div>

      {/* Quick Suggestion Chips */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p.en}
            type="button"
            disabled={busy}
            onClick={() => sendQuery(hi ? p.hi : p.en)}
            className="rounded-full border border-gold/40 bg-gold/5 px-3 py-1 text-xs font-medium hover:bg-gold/15 disabled:opacity-50"
          >
            ✦ {hi ? p.hi : p.en}
          </button>
        ))}
      </div>

      {/* Conversation History */}
      <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
        {turns.map((turn) => (
          <div key={turn.id} className="space-y-2">
            {turn.userText && (
              <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm border border-gold/40 bg-gold/15 px-3.5 py-2 text-sm">
                {turn.userText}
              </div>
            )}
            <div className="rounded-xl border border-border/70 bg-background/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-serif text-base font-bold text-gold">{hi ? turn.agent.headline.hi : turn.agent.headline.en}</p>
                <Badge tone={turn.agent.verdictTone}>{hi ? turn.agent.verdictBadge.hi : turn.agent.verdictBadge.en}</Badge>
              </div>
              <p className="text-sm leading-relaxed">{hi ? turn.agent.answer.hi : turn.agent.answer.en}</p>

              <ul className="space-y-1 text-xs text-muted-foreground">
                {turn.agent.actionSteps.map((s, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                    <span>{hi ? s.hi : s.en}</span>
                  </li>
                ))}
              </ul>

              {turn.agent.dates.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {turn.agent.dates.map((d) => (
                    <button
                      key={d.iso}
                      type="button"
                      disabled={busy}
                      onClick={() => sendQuery(L(`Check ${d.iso} in detail`, `${d.iso} की विस्तार से जाँच करें`), d.iso)}
                      className={cn(
                        'rounded-md border px-2.5 py-1 text-[11px] font-medium hover:opacity-90',
                        d.rating === 'good' ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                          : d.rating === 'bad' ? 'border-danger/50 bg-danger/10 text-danger'
                            : 'border-gold/40 bg-gold/10 text-gold',
                      )}
                    >
                      {hi ? d.label.hi : d.label.en} ({d.score}%)
                    </button>
                  ))}
                </div>
              )}

              <div className="grid gap-2 pt-1 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-gold/25 bg-gold/5 p-2.5">
                  <p className="font-semibold text-gold">{L('Remedy', 'उपाय')}</p>
                  <p className="mt-0.5 text-muted-foreground">{hi ? turn.agent.remedy.hi : turn.agent.remedy.en}</p>
                </div>
                <div className="rounded-lg border border-border/60 bg-muted/30 p-2.5">
                  <p className="font-semibold">{L('Affirmation', 'संकल्प')}</p>
                  <p className="mt-0.5 italic text-muted-foreground">{hi ? turn.agent.affirmation.hi : turn.agent.affirmation.en}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuery(query, checkDate || undefined, workCat || undefined);
        }}
        className="space-y-2.5 rounded-xl border border-border/70 bg-background/60 p-3"
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-2">
            <label htmlFor="asst-date" className="shrink-0 text-xs text-muted-foreground">{L('Check Date:', 'तारीख जाँचें:')}</label>
            <Input id="asst-date" type="date" value={checkDate} onChange={(e) => setCheckDate(e.target.value)} className="h-8 text-xs" />
          </div>
          <Select value={workCat} onChange={(e) => setWorkCat(e.target.value as WorkCategory | '')} className="h-8 text-xs">
            <option value="">{L('Any Work Goal (Optional)', 'कार्य प्रकार (वैकल्पिक)')}</option>
            {WORK_CATEGORIES.map((c) => (
              <option key={c} value={c}>{hi ? WORK_CATEGORY_LABELS[c].hi : WORK_CATEGORY_LABELS[c].en}</option>
            ))}
          </Select>
        </div>
        <div className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={L('Ask e.g. "Is 15 Dec good for signing a contract?" or "When to start new work?"', 'पूछें जैसे "15 दिसंबर अनुबंध के लिए कैसा है?" या "नया काम कब शुरू करें?"')}
            disabled={busy}
          />
          <Button type="submit" variant="gold" disabled={busy || (!query.trim() && !checkDate)}>
            <Send className="h-4 w-4" />
            {busy ? L('Checking…', 'जाँच…') : L('Ask', 'पूछें')}
          </Button>
        </div>
        {err && <p className="text-xs text-danger">{err}</p>}
      </form>
    </div>
  );
}

/** 3. Automated Reminders & Personal Manifestation Guide */
export function ManifestRemindersTab({ memberName, g }: { memberName: string; g: MemberAnnualGuidance }) {
  const { lang } = useApp();
  const hi = lang === 'hi';
  const L = (en: string, h: string) => (hi ? h : en);
  const mf = g.manifestationGuide;

  return (
    <div className="space-y-5">
      {/* Automated Smart Reminders */}
      <div className="rounded-xl border border-gold/40 bg-gold/5 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 font-semibold text-gold">
              <Bell className="h-4 w-4" />
              {L('Automated Numerology Alerts & Reminders', 'स्वचालित अंकज्योतिष अलर्ट और रिमाइंडर')}
            </h3>
            <p className="text-xs text-muted-foreground">
              {L('Synced automatically from your birth chart: good starts, caution days, weekly remedy & cycle shifts.',
                'आपकी जन्म कुंडली से स्वचालित अलर्ट: शुभ आरंभ, सावधानी दिवस, साप्ताहिक उपाय व माह परिवर्तन।')}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="gold"
            onClick={() => downloadRemindersIcs(memberName, g.numerologyCalendar.days, g.reminders, hi)}
          >
            <Download className="h-3.5 w-3.5" /> {L('Add 60-Day Reminders to Phone (.ics)', 'फोन कैलेंडर में जोड़ें (.ics)')}
          </Button>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {g.reminders.map((r) => (
            <div
              key={r.id}
              className={cn(
                'rounded-lg border p-3 text-xs space-y-1',
                r.kind === 'caution' ? 'border-danger/45 bg-danger/10'
                  : r.kind === 'work_start' || r.kind === 'manifestation' ? 'border-emerald-500/45 bg-emerald-500/10'
                    : 'border-border/70 bg-background/60',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-gold">{hi ? r.dateLabel.hi : r.dateLabel.en}</span>
                <Badge tone={r.kind === 'caution' ? 'bad' : r.kind === 'work_start' ? 'good' : 'gold'}>
                  {r.kind === 'caution' ? L('Caution', 'सावधानी') : r.kind === 'work_start' ? L('Start Work', 'शुभारंभ') : r.kind === 'remedy' ? L('Remedy', 'उपाय') : L('Alert', 'सूचना')}
                </Badge>
              </div>
              <p className="font-semibold text-foreground">{hi ? r.title.hi : r.title.en}</p>
              <p className="text-muted-foreground">{hi ? r.message.hi : r.message.en}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Personal Manifestation Guide */}
      <div className="rounded-xl border border-gold/40 bg-background/60 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold">
              <Flame className="h-3.5 w-3.5" /> {L('Personalised Manifestation Blueprint', 'व्यक्तिगत संकल्प एवं मेनिफेस्टेशन गाइड')}
            </p>
            <h3 className="font-serif text-xl font-bold">{hi ? mf.archetype.hi : mf.archetype.en}</h3>
          </div>
          <Badge tone="gold">{mf.mantraProtocol.recommendedCount}× {L('Daily Japa', 'दैनिक जप')}</Badge>
        </div>

        <div className="rounded-lg border border-gold/40 bg-gold/10 p-3.5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gold">{L('Your Daily Signature Affirmation', 'आपका दैनिक शक्तिशाली संकल्प')}</p>
          <p className="mt-1 font-serif text-base font-medium italic text-foreground">{hi ? mf.affirmation.hi : mf.affirmation.en}</p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-lg bg-muted/40 p-3">
            <p className="flex items-center gap-1 font-semibold text-gold"><Clock className="h-3.5 w-3.5" /> {L('Peak Manifest Time', 'सर्वश्रेष्ठ समय')}</p>
            <p className="mt-1 text-muted-foreground">{hi ? mf.peakWindow.hi : mf.peakWindow.en}</p>
          </div>
          <div className="rounded-lg bg-muted/40 p-3">
            <p className="flex items-center gap-1 font-semibold text-gold"><Compass className="h-3.5 w-3.5" /> {L('Facing Direction', 'मुख दिशा')}</p>
            <p className="mt-1 text-muted-foreground">{hi ? mf.facingDirection.hi : mf.facingDirection.en}</p>
          </div>
          <div className="rounded-lg bg-muted/40 p-3">
            <p className="flex items-center gap-1 font-semibold text-gold"><Sparkles className="h-3.5 w-3.5" /> {L('Scripting Method', 'लेखन विधि')}</p>
            <p className="mt-1 text-muted-foreground">{hi ? mf.scriptingMethod.hi : mf.scriptingMethod.en}</p>
          </div>
          <div className="rounded-lg bg-muted/40 p-3">
            <p className="flex items-center gap-1 font-semibold text-gold"><Palette className="h-3.5 w-3.5" /> {L('Pen Ink Colour', 'स्याही का रंग')}</p>
            <p className="mt-1 text-muted-foreground">{hi ? mf.inkColour.hi : mf.inkColour.en}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {mf.dailySteps.map((st, idx) => (
            <div key={idx} className="rounded-lg border border-border/60 p-3 text-xs space-y-1">
              <p className="font-semibold text-gold">{hi ? st.title.hi : st.title.en}</p>
              <p className="text-muted-foreground">{hi ? st.detail.hi : st.detail.en}</p>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-border/60 p-3 text-xs space-y-2">
          <p className="font-semibold"><Sun className="mr-1 inline h-3.5 w-3.5 text-gold" />{L('Beej Mantra Anchor:', 'बीज मंत्र साधना:')} <span className="text-gold">{mf.mantraProtocol.beej}</span></p>
          <p className="text-muted-foreground">{hi ? mf.mantraProtocol.note.hi : mf.mantraProtocol.note.en}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="text-muted-foreground font-semibold">{L('Upcoming Peak Manifestation Dates:', 'आगामी श्रेष्ठ मेनिफेस्टेशन तिथियाँ:')}</span>
            {mf.peakDates.map((d) => (
              <Badge key={d.iso} tone="good">{hi ? d.label.hi : d.label.en} ({d.score}%)</Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

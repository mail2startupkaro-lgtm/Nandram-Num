'use client';
/** Admin → Financial Reports → Income, Expenses & Net Profit Report (P&L analytics, graphs, & ledger). */
import * as React from 'react';
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, Check, Download, FileText,
  IndianRupee, LineChart, Megaphone, Pencil, Plus, RefreshCw, Sparkles, Trash2,
  TrendingDown, TrendingUp, Wallet, Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { api, ApiError } from '@/lib/client/api';
import { formatMoney, type Currency } from '@/lib/billing/currency';
import type { FinanceEntry, PnlSeriesPoint, ProfitLossData } from '@/lib/admin/profit-loss';
import { cn } from '@/lib/utils';

const ist = (d: Date) => new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

function presets() {
  const now = new Date();
  const t = ist(now);
  const y = Number(t.slice(0, 4));
  const m = Number(t.slice(5, 7));
  const first = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, '0')}-01`;
  const lastOf = (yy: number, mm: number) => ist(new Date(Date.UTC(yy, mm, 0, 12)));
  const pm = m === 1 ? [y - 1, 12] : [y, m - 1];
  const fyStart = m >= 4 ? y : y - 1;
  return [
    { id: '7d', label: 'Last 7 days', from: ist(new Date(now.getTime() - 6 * 86_400_000)), to: t },
    { id: '30d', label: 'Last 30 days', from: ist(new Date(now.getTime() - 29 * 86_400_000)), to: t },
    { id: 'month', label: 'This month', from: first(y, m), to: t },
    { id: 'lastMonth', label: 'Last month', from: first(pm[0], pm[1]), to: lastOf(pm[0], pm[1]) },
    { id: 'fy', label: `FY ${fyStart}-${String(fyStart + 1).slice(2)}`, from: `${fyStart}-04-01`, to: t },
  ];
}

const INCOME_COLORS = ['#d4af37', '#10b981', '#0ea5e9', '#8b5cf6'];
const EXPENSE_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#64748b'];

const CAT_BADGE: Record<string, { label: string; tone: 'good' | 'warn' | 'bad' | 'gold' }> = {
  online_payment: { label: 'Client Payment (Online)', tone: 'good' },
  admin_report: { label: 'Admin Self-Generated Report', tone: 'gold' },
  client_payment: { label: 'Direct Client Payment', tone: 'good' },
  other_income: { label: 'Other Income', tone: 'good' },
  ads: { label: 'Ads Spend', tone: 'bad' },
  operating: { label: 'Operating Charge', tone: 'warn' },
  gateway_fee: { label: 'Gateway / Bank Fee', tone: 'warn' },
  affiliate_payout: { label: 'Affiliate Payout', tone: 'warn' },
};

const QUICK_EXPENSES = [
  { label: 'Meta Ads', category: 'ads' as const, title: 'Meta Ads Spend' },
  { label: 'Google Ads', category: 'ads' as const, title: 'Google Ads Spend' },
  { label: 'Hosting / DB', category: 'operating' as const, title: 'Cloud Hosting & Database Charges' },
  { label: 'AI / SMS / Email', category: 'operating' as const, title: 'AI API, SMS & Email Operating Charges' },
  { label: 'Staff / Misc', category: 'operating' as const, title: 'Other Operating Charges' },
  { label: 'Gateway Fees', category: 'gateway_fee' as const, title: 'Cashfree / Razorpay Gateway Charges' },
];

const QUICK_INCOMES = [
  { label: 'Admin Report (WhatsApp/Direct)', category: 'admin_report' as const, title: 'Self-Generated Report for Client', reportType: 'Complete Life Report' },
  { label: 'Direct Consultation / UPI', category: 'client_payment' as const, title: 'Direct Client Payment (UPI / Bank)', reportType: 'Consultation' },
  { label: 'Sankalp / Remedy Fee', category: 'other_income' as const, title: 'Custom Remedy / Annual Guidance Fee', reportType: 'Sankalp 365' },
];

function useCountUp(target: number, duration = 650): number {
  const [val, setVal] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function KpiCard({ label, target, format, delta, sub, icon: Icon, accent = 'gold', delay = 0 }: {
  label: string; target: number; format: (n: number) => string; delta?: number | null; sub?: string;
  icon: typeof Wallet; accent?: 'gold' | 'green' | 'red' | 'blue'; delay?: number;
}) {
  const v = useCountUp(target);
  const ring = accent === 'green' ? 'text-success border-success/25' : accent === 'red' ? 'text-danger border-danger/25' : accent === 'blue' ? 'text-sky-400 border-sky-400/25' : 'text-gold border-gold/25';
  return (
    <div style={{ animationDelay: `${delay}ms` }} className={cn('mk-rise group relative overflow-hidden rounded-xl border bg-card/65 p-4 backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg', ring)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <Icon className={cn('h-4 w-4 transition-transform duration-300 group-hover:scale-110', accent === 'green' ? 'text-success' : accent === 'red' ? 'text-danger' : accent === 'blue' ? 'text-sky-400' : 'text-gold')} />
      </div>
      <p className={cn('mt-1 font-serif text-2xl font-bold tabular-nums', accent === 'green' ? 'text-success' : accent === 'red' ? 'text-danger' : 'text-gold')}>{format(v)}</p>
      {(sub || (delta !== undefined && delta !== null)) && (
        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          {delta !== undefined && delta !== null && (
            <span className={cn('inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold', delta >= 0 ? 'bg-success/15 text-success' : 'bg-danger/15 text-danger')}>
              {delta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{delta >= 0 ? '+' : ''}{delta}%
            </span>
          )}
          <span className="truncate">{sub}</span>
        </p>
      )}
    </div>
  );
}

function buildSmoothPath(pts: { x: number; y: number }[]): string {
  if (!pts.length) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C ${(p1.x + (p2.x - p0.x) / 6).toFixed(2)} ${(p1.y + (p2.y - p0.y) / 6).toFixed(2)}, ${(p2.x - (p3.x - p1.x) / 6).toFixed(2)} ${(p2.y - (p3.y - p1.y) / 6).toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function PnlTrendChart({ series, bucket, money }: { series: PnlSeriesPoint[]; bucket: 'day' | 'month'; money: (n: number) => string }) {
  const [view, setView] = React.useState<'compare' | 'cumulative'>('compare');
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null);
  const [drawn, setDrawn] = React.useState(false);

  React.useEffect(() => {
    setDrawn(false);
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, [series, view]);

  if (!series.length) return <p className="py-6 text-center text-sm text-muted-foreground">No income or expense entries recorded for this period yet.</p>;

  const activeIdx = hoverIdx !== null && series[hoverIdx] ? hoverIdx : series.length - 1;
  const active = series[activeIdx];

  const W = 740, H = 248, padL = 16, padR = 16, padT = 22, padB = 30;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const labelStride = Math.max(1, Math.ceil(series.length / 10));

  if (view === 'cumulative') {
    const vals = series.map((x) => x.cumulativeProfit);
    const minV = Math.min(0, ...vals);
    const maxV = Math.max(100, ...vals);
    const span = Math.max(1, maxV - minV);
    const stepX = series.length > 1 ? innerW / (series.length - 1) : 0;
    const yOf = (v: number) => padT + innerH - ((v - minV) / span) * innerH;
    const pts = series.map((x, i) => ({ x: series.length === 1 ? padL + innerW / 2 : padL + i * stepX, y: yOf(x.cumulativeProfit) }));
    const zeroY = yOf(0);
    const linePath = buildSmoothPath(pts);
    const areaPath = pts.length > 1 ? `${linePath} L ${pts[pts.length - 1].x.toFixed(2)} ${zeroY.toFixed(2)} L ${pts[0].x.toFixed(2)} ${zeroY.toFixed(2)} Z` : '';

    return (
      <div className="space-y-3">
        <ChartControls view={view} setView={setView} active={active} money={money} />
        <div className="rounded-lg border border-border/40 bg-background/30 p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-64 w-full select-none" onMouseLeave={() => setHoverIdx(null)}>
            <defs>
              <linearGradient id="pnlCumGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line x1={padL} x2={W - padR} y1={zeroY} y2={zeroY} stroke="currentColor" strokeOpacity="0.25" strokeDasharray="4 4" />
            {areaPath && <path d={areaPath} fill="url(#pnlCumGrad)" className="transition-opacity duration-700" style={{ opacity: drawn ? 1 : 0 }} />}
            {linePath && <path d={linePath} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" pathLength={1000} strokeDasharray="1000" strokeDashoffset={drawn ? 0 : 1000} style={{ transition: 'stroke-dashoffset 950ms cubic-bezier(0.22, 1, 0.36, 1)' }} />}
            <line x1={pts[activeIdx].x} x2={pts[activeIdx].x} y1={padT} y2={padT + innerH} stroke="#d4af37" strokeOpacity="0.35" strokeDasharray="3 3" />
            {pts.map((pt, i) => {
              const isAct = i === activeIdx;
              const colW = series.length > 1 ? stepX : innerW;
              return (
                <g key={series[i].key} className="cursor-pointer" onMouseEnter={() => setHoverIdx(i)} onClick={() => setHoverIdx(i)}>
                  <rect x={pt.x - colW / 2} y={padT} width={Math.max(8, colW)} height={innerH + padB} fill="transparent" />
                  {isAct && <circle cx={pt.x} cy={pt.y} r="10" fill="#10b981" fillOpacity="0.2" className="animate-ping" />}
                  <circle cx={pt.x} cy={pt.y} r={isAct ? 5.5 : 3} fill={series[i].cumulativeProfit >= 0 ? '#10b981' : '#ef4444'} stroke="#111" strokeWidth="1.5" />
                  {(i % labelStride === 0 || i === series.length - 1) && (
                    <text x={pt.x} y={H - 8} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity="0.6">
                      {bucket === 'month' ? series[i].key.slice(2) : series[i].key.slice(5)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  }

  // Grouped Income vs Expense bars + Net Profit overlay line
  const maxMoney = Math.max(100, ...series.flatMap((x) => [x.totalIncome, x.totalExpense]));
  const slotW = innerW / series.length;
  const barW = Math.max(4, Math.min(18, slotW * 0.34));
  const profitPts = series.map((x, i) => ({
    x: padL + i * slotW + slotW / 2,
    y: padT + innerH - (Math.max(0, x.netProfit) / maxMoney) * innerH,
  }));
  const netPath = buildSmoothPath(profitPts);

  return (
    <div className="space-y-3">
      <ChartControls view={view} setView={setView} active={active} money={money} />
      <div className="rounded-lg border border-border/40 bg-background/30 p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-64 w-full select-none" onMouseLeave={() => setHoverIdx(null)}>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => (
            <line key={f} x1={padL} x2={W - padR} y1={padT + innerH * (1 - f)} y2={padT + innerH * (1 - f)} stroke="currentColor" strokeOpacity="0.08" strokeDasharray={f === 0 ? undefined : '3 3'} />
          ))}
          {series.map((x, i) => {
            const cx = padL + i * slotW + slotW / 2;
            const incH = drawn ? Math.max(x.totalIncome ? 3 : 0, (x.totalIncome / maxMoney) * innerH) : 0;
            const expH = drawn ? Math.max(x.totalExpense ? 3 : 0, (x.totalExpense / maxMoney) * innerH) : 0;
            const isAct = i === activeIdx;
            return (
              <g key={x.key} className="cursor-pointer" onMouseEnter={() => setHoverIdx(i)} onClick={() => setHoverIdx(i)}>
                <rect x={padL + i * slotW} y={padT} width={slotW} height={innerH + padB} fill={isAct ? 'rgba(212,175,55,0.06)' : 'transparent'} rx="4" />
                <rect
                  x={cx - barW - 1}
                  y={padT + innerH - incH}
                  width={barW}
                  height={incH}
                  rx="3"
                  fill="#d4af37"
                  fillOpacity={isAct ? 1 : 0.85}
                  style={{ transition: `height 650ms cubic-bezier(0.22,1,0.36,1) ${Math.min(i * 18, 300)}ms, y 650ms cubic-bezier(0.22,1,0.36,1) ${Math.min(i * 18, 300)}ms` }}
                />
                <rect
                  x={cx + 1}
                  y={padT + innerH - expH}
                  width={barW}
                  height={expH}
                  rx="3"
                  fill="#ef4444"
                  fillOpacity={isAct ? 0.95 : 0.75}
                  style={{ transition: `height 650ms cubic-bezier(0.22,1,0.36,1) ${Math.min(i * 18, 300)}ms, y 650ms cubic-bezier(0.22,1,0.36,1) ${Math.min(i * 18, 300)}ms` }}
                />
                {(i % labelStride === 0 || i === series.length - 1) && (
                  <text x={cx} y={H - 8} textAnchor="middle" fontSize="10" fill="currentColor" fillOpacity="0.65">
                    {bucket === 'month' ? x.key.slice(2) : x.key.slice(5)}
                  </text>
                )}
              </g>
            );
          })}
          {netPath && series.length > 1 && (
            <path d={netPath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" pathLength={1000} strokeDasharray="1000" strokeDashoffset={drawn ? 0 : 1000} style={{ transition: 'stroke-dashoffset 950ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
          )}
          {profitPts.map((pt, i) => i === activeIdx && (
            <circle key={series[i].key} cx={pt.x} cy={pt.y} r="4.5" fill="#10b981" stroke="#111" strokeWidth="1.5" />
          ))}
        </svg>
        <div className="flex flex-wrap items-center justify-center gap-5 pb-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-gold" /> Income</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-danger" /> Expenses (Ads + Operating)</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 bg-success" /> Net Profit curve</span>
        </div>
      </div>
    </div>
  );
}

function ChartControls({ view, setView, active, money }: {
  view: 'compare' | 'cumulative'; setView: (v: 'compare' | 'cumulative') => void; active: PnlSeriesPoint; money: (n: number) => string;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-border/70 bg-background/50 p-1 text-xs">
          <button type="button" onClick={() => setView('compare')} className={cn('inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition', view === 'compare' ? 'bg-gold font-semibold text-black' : 'text-muted-foreground hover:text-foreground')}><BarChart3 className="h-3.5 w-3.5" /> Income vs Expenses</button>
          <button type="button" onClick={() => setView('cumulative')} className={cn('inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition', view === 'cumulative' ? 'bg-gold font-semibold text-black' : 'text-muted-foreground hover:text-foreground')}><LineChart className="h-3.5 w-3.5" /> Cumulative Profit</button>
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gold/25 bg-gold/5 px-3 py-1.5 text-xs">
          <span className="font-semibold text-gold">{active.key}</span>
          <span>Income: <b className="text-foreground">{money(active.totalIncome)}</b></span>
          <span>Expenses: <b className="text-danger">{money(active.totalExpense)}</b></span>
          <span>Net: <b className={active.netProfit >= 0 ? 'text-success' : 'text-danger'}>{money(active.netProfit)}</b></span>
        </div>
      </div>
    </>
  );
}

function BreakdownCard({ title, rows, total, colors, money, empty }: {
  title: string; rows: ProfitLossData['incomeBreakdown']; total: number; colors: string[]; money: (n: number) => string; empty: string;
}) {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => { setReady(false); const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, [rows]);

  const r = 46, cx = 62, cy = 62, C = 2 * Math.PI * r;
  let off = 0;

  return (
    <section className="glass rounded-xl p-5">
      <h3 className="mb-4 text-lg font-semibold">{title}</h3>
      {total <= 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className="grid items-center gap-4 sm:grid-cols-[136px_1fr]">
          <div className="relative mx-auto h-32 w-32">
            <svg viewBox="0 0 124 124" className="h-full w-full -rotate-90">
              <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="16" />
              {rows.filter((x) => x.amountPaise > 0).map((item, i) => {
                const frac = item.amountPaise / total;
                const len = Math.max(0, frac * C - 2);
                const cur = off;
                off += frac * C;
                return (
                  <circle
                    key={item.category}
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="none"
                    stroke={colors[i % colors.length]}
                    strokeWidth="16"
                    strokeDasharray={`${ready ? len : 0} ${C}`}
                    strokeDashoffset={-cur}
                    className="transition-all duration-700"
                    style={{ transitionDelay: `${i * 75}ms` }}
                  />
                );
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Total</span>
              <span className="font-serif text-sm font-bold text-gold">{money(total)}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {rows.map((item, i) => (
              <div key={item.category} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 font-medium">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="shrink-0 tabular-nums"><b>{money(item.amountPaise)}</b> <span className="text-muted-foreground">({item.sharePct}%)</span></span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted/60">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: ready ? `${Math.max(item.amountPaise ? 3 : 0, item.sharePct)}%` : '0%', backgroundColor: colors[i % colors.length], transitionDelay: `${i * 70}ms` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function ProfitLossReport() {
  const ps = React.useMemo(presets, []);
  const def = ps.find((x) => x.id === 'month')!;
  const [from, setFrom] = React.useState(def.from);
  const [to, setTo] = React.useState(def.to);
  const [currency, setCurrency] = React.useState<Currency>('INR');
  const [data, setData] = React.useState<ProfitLossData | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [filterType, setFilterType] = React.useState<'all' | 'income' | 'expense'>('all');

  // Quick add / edit form state
  const [entryType, setEntryType] = React.useState<'income' | 'expense'>('expense');
  const [category, setCategory] = React.useState<string>('ads');
  const [title, setTitle] = React.useState('');
  const [amountRupees, setAmountRupees] = React.useState('');
  const [entryDate, setEntryDate] = React.useState(ist(new Date()));
  const [paymentMode, setPaymentMode] = React.useState('upi');
  const [clientName, setClientName] = React.useState('');
  const [reportType, setReportType] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const money = React.useCallback((p: number) => formatMoney(p, currency), [currency]);

  const load = React.useCallback(() => {
    setLoading(true);
    api<ProfitLossData>(`/api/admin/profit-loss?from=${from}&to=${to}&currency=${currency}`)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [from, to, currency]);

  React.useEffect(() => { load(); }, [load]);

  function switchType(t: 'income' | 'expense') {
    setEntryType(t);
    setCategory(t === 'income' ? 'admin_report' : 'ads');
    setEditingId(null);
  }

  function startEdit(e: FinanceEntry) {
    setEditingId(e.id);
    setEntryType(e.entryType);
    setCategory(e.category);
    setTitle(e.title);
    setAmountRupees(String(e.amountPaise / 100));
    setEntryDate(e.entryDate);
    setPaymentMode(e.paymentMode);
    setClientName(e.clientName ?? '');
    setReportType(e.reportType ?? '');
    setNotes(e.notes ?? '');
  }

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setAmountRupees('');
    setClientName('');
    setReportType('');
    setNotes('');
  }

  async function saveEntry(ev: React.FormEvent) {
    ev.preventDefault();
    setMsg(null);
    const amountPaise = Math.round(Number(amountRupees) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      setMsg({ ok: false, text: `Enter a valid amount (minimum ${currency === 'USD' ? '$1' : '₹1'}).` });
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await api('/api/admin/profit-loss', {
          method: 'PATCH',
          json: {
            id: editingId, category, title: title.trim(), amountPaise, entryDate,
            paymentMode, clientName: clientName.trim() || null, reportType: reportType.trim() || null, notes: notes.trim() || null,
          },
        });
        setMsg({ ok: true, text: 'Entry updated.' });
      } else {
        await api('/api/admin/profit-loss', {
          method: 'POST',
          json: {
            action: 'add', entryType, category, title: title.trim(), amountPaise, currency, entryDate,
            paymentMode, clientName: clientName.trim() || null, reportType: reportType.trim() || null, notes: notes.trim() || null, source: 'manual',
          },
        });
        setMsg({ ok: true, text: `${entryType === 'income' ? 'Income' : 'Expense'} saved.` });
      }
      resetForm();
      load();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : 'Could not save entry.' });
    } finally {
      setSaving(false);
    }
  }

  async function removeEntry(id: string) {
    if (!window.confirm('Delete this ledger entry?')) return;
    setMsg(null);
    try {
      await api(`/api/admin/profit-loss?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      load();
    } catch {
      setMsg({ ok: false, text: 'Could not delete entry.' });
    }
  }

  async function syncMetaAds() {
    setSaving(true);
    setMsg(null);
    try {
      const res = await api<{ synced: boolean; amountPaise: number; source: string }>('/api/admin/profit-loss', {
        method: 'POST',
        json: { action: 'sync-meta-ads', from, to },
      });
      if (!res.synced) {
        setMsg({ ok: false, text: 'No Meta Ads spend detected for this date range yet. You can add it manually below.' });
      } else {
        setMsg({ ok: true, text: `Synced ${money(res.amountPaise)} Meta Ads spend (${res.source === 'meta_api' ? 'Live Meta API' : 'Manual setting'}).` });
        load();
      }
    } catch {
      setMsg({ ok: false, text: 'Could not sync Meta Ads spend.' });
    } finally {
      setSaving(false);
    }
  }

  const csvUrl = `/api/admin/profit-loss?${new URLSearchParams({ from, to, currency, format: 'csv' })}`;
  const visibleEntries = (data?.entries ?? []).filter((e) => filterType === 'all' || e.entryType === filterType);

  return (
    <div className="space-y-6">
      {/* Header & Range Controls */}
      <section className="glass rounded-xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-semibold">
              <Wallet className="h-6 w-6 text-gold" /> Income, Expenses &amp; Net Profit Report
            </h2>
            <p className="text-xs text-muted-foreground">
              Combines online client checkouts, Admin self-generated client report fees, Ads spend, and operating charges to track true Net Profit.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {currency === 'INR' && (
              <Button size="sm" variant="gold" onClick={syncMetaAds} disabled={saving}>
                <Megaphone className="h-4 w-4" />
                {data?.metaAdsHint.spendPaise ? `Sync Meta Ads (${money(data.metaAdsHint.spendPaise)})` : 'Sync Meta Ads Spend'}
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={load} disabled={loading}>
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /> Refresh
            </Button>
            <a href={csvUrl}>
              <Button size="sm" variant="outline"><Download className="h-4 w-4" /> Export P&amp;L CSV</Button>
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <Field label="Period">
            <Select
              value={ps.find((p) => p.from === from && p.to === to)?.id ?? 'custom'}
              onChange={(e) => { const p = ps.find((x) => x.id === e.target.value); if (p) { setFrom(p.from); setTo(p.to); } }}
              className="w-40"
            >
              {ps.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              <option value="custom">Custom</option>
            </Select>
          </Field>
          <Field label="From"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" /></Field>
          <Field label="To"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" /></Field>
          <Field label="Currency">
            <Select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} className="w-36">
              <option value="INR">₹ INR (India)</option>
              <option value="USD">$ USD (Intl)</option>
            </Select>
          </Field>
        </div>
        {data?.metaAdsHint && currency === 'INR' && data.metaAdsHint.spendPaise > 0 && !data.metaAdsHint.alreadySynced && (
          <p className="mt-2 text-xs text-gold">
            Meta Ads spend detected for this period: <b>{money(data.metaAdsHint.spendPaise)}</b> ({data.metaAdsHint.source === 'meta_api' ? 'Meta Graph API' : 'Meta Ads manual setting'}) — click &ldquo;Sync Meta Ads&rdquo; above to include it in Expenses.
          </p>
        )}
      </section>

      {/* KPI Row */}
      {!data ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-muted/60" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
            <KpiCard
              delay={0}
              icon={ArrowUpRight}
              label="Total Income"
              target={data.totals.totalIncome}
              format={money}
              delta={data.previous.incomeChangePct}
              sub={`${money(data.totals.avgDailyIncome)} / day`}
              accent="gold"
            />
            <KpiCard
              delay={50}
              icon={IndianRupee}
              label="Client Payments"
              target={data.totals.clientPaymentIncome}
              format={money}
              sub={`${data.totals.onlineOrders} online · ${data.totals.directClientCount} direct`}
              accent="blue"
            />
            <KpiCard
              delay={100}
              icon={FileText}
              label="Admin Self-Gen Reports"
              target={data.totals.adminReportIncome}
              format={money}
              sub={`${data.totals.adminReportCount} report fee(s) logged`}
              accent="gold"
            />
            <KpiCard
              delay={150}
              icon={ArrowDownRight}
              label="Total Expenses"
              target={data.totals.totalExpense}
              format={money}
              delta={data.previous.expenseChangePct}
              sub={`Ads + Operating charges`}
              accent="red"
            />
            <KpiCard
              delay={200}
              icon={Megaphone}
              label="Ads Spend"
              target={data.totals.adsExpense}
              format={money}
              sub={data.totals.roas !== null ? `${data.totals.roas}× Total ROAS` : 'Log or sync ads'}
              accent="red"
            />
            <KpiCard
              delay={250}
              icon={Sparkles}
              label="Net Profit"
              target={data.totals.netProfit}
              format={money}
              delta={data.previous.profitChangePct}
              sub={data.totals.profitMarginPct !== null ? `${data.totals.profitMarginPct}% profit margin` : 'No income yet'}
              accent={data.totals.netProfit >= 0 ? 'green' : 'red'}
            />
          </div>

          {/* Interactive P&L Graph */}
          <section className="glass rounded-xl p-5">
            <h3 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <Activity className="h-5 w-5 text-gold" />
              {data.range.bucket === 'month' ? 'Monthly Income, Expenses & Net Profit Trend' : 'Daily Income, Expenses & Net Profit Trend'}
            </h3>
            <PnlTrendChart series={data.series} bucket={data.range.bucket} money={money} />
          </section>

          {/* Dual Donut Breakdowns */}
          <div className="grid gap-6 lg:grid-cols-2">
            <BreakdownCard
              title="Income Sources Breakdown"
              rows={data.incomeBreakdown}
              total={data.totals.totalIncome}
              colors={INCOME_COLORS}
              money={money}
              empty="No income recorded in this period."
            />
            <BreakdownCard
              title="Expenses Breakdown (Ads & Operating Charges)"
              rows={data.expenseBreakdown}
              total={data.totals.totalExpense}
              colors={EXPENSE_COLORS}
              money={money}
              empty="No expenses logged in this period yet."
            />
          </div>
        </>
      )}

      {/* Quick Entry + Ledger */}
      <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
        <section className="glass rounded-xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-lg font-semibold">{editingId ? 'Edit Ledger Entry' : 'Add Income or Expense'}</h3>
            <div className="flex rounded-md border border-border p-0.5 text-xs">
              <button type="button" onClick={() => switchType('expense')} className={cn('rounded px-2.5 py-1 font-medium transition', entryType === 'expense' ? 'bg-danger/20 text-danger' : 'text-muted-foreground')}>Expense</button>
              <button type="button" onClick={() => switchType('income')} className={cn('rounded px-2.5 py-1 font-medium transition', entryType === 'income' ? 'bg-success/20 text-success' : 'text-muted-foreground')}>Income</button>
            </div>
          </div>

          {/* Quick preset chips */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(entryType === 'expense' ? QUICK_EXPENSES : QUICK_INCOMES).map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  setCategory(q.category);
                  setTitle(q.title);
                  if ('reportType' in q) setReportType(q.reportType);
                }}
                className="rounded-full border border-border/70 bg-background/50 px-2.5 py-1 text-[11px] text-muted-foreground transition hover:border-gold/60 hover:text-gold"
              >
                + {q.label}
              </button>
            ))}
          </div>

          <form onSubmit={saveEntry} className="space-y-3">
            <Field label="Category">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {entryType === 'income' ? (
                  <>
                    <option value="admin_report">Admin Report Self-Generated for Client</option>
                    <option value="client_payment">Direct Client Payment (UPI / Bank / Cash)</option>
                    <option value="other_income">Other Income</option>
                  </>
                ) : (
                  <>
                    <option value="ads">Ads (Meta / Google / Social)</option>
                    <option value="operating">Operating Charges (Hosting, AI, SMS, Staff, Misc)</option>
                    <option value="gateway_fee">Payment Gateway &amp; Bank Charges</option>
                    <option value="affiliate_payout">Affiliate / Referral Payout</option>
                  </>
                )}
              </Select>
            </Field>

            <Field label="Description">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={entryType === 'income' ? 'e.g. Complete Life Report for Rajesh' : 'e.g. Meta Ads Dec / Vercel Hosting'}
                required
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label={`Amount (${currency === 'USD' ? '$' : '₹'})`}>
                <Input type="number" step="0.01" min="1" value={amountRupees} onChange={(e) => setAmountRupees(e.target.value)} placeholder="999" required />
              </Field>
              <Field label="Date (IST)">
                <Input type="date" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} required />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label={entryType === 'income' ? 'Payment Mode' : 'Paid Via'}>
                <Select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
                  <option value="upi">UPI</option>
                  <option value="bank">Bank Transfer</option>
                  <option value="card">Card</option>
                  <option value="cash">Cash</option>
                  <option value="wallet">Wallet / Auto</option>
                </Select>
              </Field>
              <Field label={entryType === 'income' ? 'Client Name (optional)' : 'Vendor / Platform'}>
                <Input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder={entryType === 'income' ? 'Client name' : 'Meta / Neon / Vercel'} />
              </Field>
            </div>

            {entryType === 'income' && (
              <Field label="Report / Service Type (optional)">
                <Input value={reportType} onChange={(e) => setReportType(e.target.value)} placeholder="e.g. Complete Life Report, Signature, Business" />
              </Field>
            )}

            <Field label="Notes (optional)">
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Invoice ref, campaign or extra details" />
            </Field>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="submit" variant="gold" disabled={saving}>
                {editingId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {editingId ? 'Update Entry' : entryType === 'income' ? 'Save Income' : 'Save Expense'}
              </Button>
              {editingId && (
                <Button type="button" variant="ghost" onClick={resetForm}>Cancel</Button>
              )}
            </div>
            {msg && <p className={cn('text-xs', msg.ok ? 'text-success' : 'text-danger')}>{msg.text}</p>}
          </form>
        </section>

        {/* Ledger Table */}
        <section className="glass rounded-xl p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-semibold"><Wrench className="h-4 w-4 text-gold" /> Logged Entries ({visibleEntries.length})</h3>
              <p className="text-xs text-muted-foreground">Online Cashfree/Razorpay checkouts ({data?.totals.onlineOrders ?? 0}) are counted automatically above; all Admin self-generated fees, direct client payments, Ads &amp; operating expenses appear below.</p>
            </div>
            <div className="flex rounded-md border border-border p-0.5 text-xs">
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button key={t} type="button" onClick={() => setFilterType(t)} className={cn('rounded px-2.5 py-1 capitalize', filterType === t ? 'bg-gold/25 font-semibold text-gold' : 'text-muted-foreground')}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Description</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 pr-3 text-right">Amount</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleEntries.map((e) => {
                  const badge = CAT_BADGE[e.category];
                  return (
                    <tr key={e.id} className="border-b border-border/40 hover:bg-muted/30">
                      <td className="py-2 pr-3 text-xs tabular-nums">{e.entryDate}</td>
                      <td className="py-2 pr-3">
                        <span className="font-medium">{e.title}</span>
                        {(e.clientName || e.reportType) && (
                          <span className="block text-xs text-muted-foreground">{[e.clientName, e.reportType].filter(Boolean).join(' · ')}</span>
                        )}
                      </td>
                      <td className="py-2 pr-3">
                        <Badge tone={badge?.tone ?? 'gold'}>{badge?.label ?? e.category}</Badge>
                      </td>
                      <td className="py-2 pr-3 text-xs uppercase text-muted-foreground">{e.paymentMode}</td>
                      <td className={cn('py-2 pr-3 text-right font-semibold tabular-nums', e.entryType === 'income' ? 'text-success' : 'text-danger')}>
                        {e.entryType === 'income' ? '+' : '-'}{money(e.amountPaise)}
                      </td>
                      <td className="py-2 text-right">
                        <div className="inline-flex gap-1">
                          <button type="button" onClick={() => startEdit(e)} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-gold" title="Edit">
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => removeEntry(e.id)} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-danger" title="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!visibleEntries.length && (
              <p className="py-6 text-center text-sm text-muted-foreground">No manual entries in this filter for {from} to {to}. Add an Ad spend, Operating Charge, or Admin Self-Generated Report income on the left.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

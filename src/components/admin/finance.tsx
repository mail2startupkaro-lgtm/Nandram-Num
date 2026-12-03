'use client';
/** Admin → Sales report and Payment report (register, GST summary, audit checks). */
import * as React from 'react';
import { Activity, AlertTriangle, BarChart3, CheckCircle2, CreditCard, Crown, Download, LineChart, RefreshCw, Sparkles, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { api } from '@/lib/client/api';
import { cn } from '@/lib/utils';
import { formatMoney, type Currency } from '@/lib/billing/currency';

export const inr = (p: number) => `₹${(p / 100).toLocaleString('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const ist = (d: Date) => new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
const istDT = (iso: string | null) => (iso ? new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');

function presets() {
  const now = new Date(); const t = ist(now);
  const y = Number(t.slice(0, 4)), m = Number(t.slice(5, 7));
  const first = (yy: number, mm: number) => `${yy}-${String(mm).padStart(2, '0')}-01`;
  const lastOf = (yy: number, mm: number) => ist(new Date(Date.UTC(yy, mm, 0, 12)));
  const pm = m === 1 ? [y - 1, 12] : [y, m - 1];
  const fyStart = m >= 4 ? y : y - 1;
  const qStartMonth = [4, 7, 10, 1][Math.floor(((m + 8) % 12) / 3)];
  const qYear = qStartMonth === 1 && m < 4 ? y : qStartMonth === 1 ? y + 1 : y;
  return [
    { id: 'today', label: 'Today', from: t, to: t },
    { id: '7d', label: 'Last 7 days', from: ist(new Date(now.getTime() - 6 * 86_400_000)), to: t },
    { id: '30d', label: 'Last 30 days', from: ist(new Date(now.getTime() - 29 * 86_400_000)), to: t },
    { id: 'month', label: 'This month', from: first(y, m), to: t },
    { id: 'lastMonth', label: 'Last month', from: first(pm[0], pm[1]), to: lastOf(pm[0], pm[1]) },
    { id: 'quarter', label: 'This quarter', from: first(qYear, qStartMonth), to: t },
    { id: 'fy', label: `FY ${fyStart}-${String(fyStart + 1).slice(2)}`, from: `${fyStart}-04-01`, to: t },
    { id: 'lastFy', label: `FY ${fyStart - 1}-${String(fyStart).slice(2)}`, from: `${fyStart - 1}-04-01`, to: `${fyStart}-03-31` },
  ];
}

type RangeV = { from: string; to: string; currency: Currency };
function RangePicker({ v, onChange }: { v: RangeV; onChange: (v: RangeV) => void }) {
  const ps = React.useMemo(presets, []);
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Field label="Period"><Select value={ps.find((p) => p.from === v.from && p.to === v.to)?.id ?? 'custom'} onChange={(e) => { const p = ps.find((x) => x.id === e.target.value); if (p) onChange({ ...v, from: p.from, to: p.to }); }} className="w-40">
        {ps.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}<option value="custom">Custom</option></Select></Field>
      <Field label="From"><Input type="date" value={v.from} onChange={(e) => onChange({ ...v, from: e.target.value })} className="w-40" /></Field>
      <Field label="To"><Input type="date" value={v.to} onChange={(e) => onChange({ ...v, to: e.target.value })} className="w-40" /></Field>
      <Field label="Currency" hint="₹ and $ sales are reported separately"><Select value={v.currency} onChange={(e) => onChange({ ...v, currency: e.target.value as Currency })} className="w-36">
        <option value="INR">₹ INR (India)</option><option value="USD">$ USD (international)</option></Select></Field>
    </div>
  );
}
const useRange = () => React.useState<RangeV>(() => { const p = presets().find((x) => x.id === 'month')!; return { from: p.from, to: p.to, currency: 'INR' }; });

const Card = ({ title, children, className, action }: { title?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) => (
  <section className={cn('glass rounded-lg p-5', className)}>{title && <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-semibold">{title}</h2>{action}</div>}{children}</section>
);
const Stat = ({ label, value, sub, delta }: { label: string; value: string; sub?: string; delta?: number | null }) => (
  <div className="glass rounded-lg p-4">
    <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
    <p className="font-serif text-2xl font-bold text-gold">{value}</p>
    {(sub || delta !== undefined) && <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
      {delta !== undefined && delta !== null && <span className={cn('inline-flex items-center gap-0.5', delta >= 0 ? 'text-success' : 'text-danger')}>{delta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{Math.abs(delta)}%</span>}{sub}</p>}
  </div>
);
const T = ({ head, rows, empty = 'No data for this period.' }: { head: string[]; rows: React.ReactNode[][]; empty?: string }) => (
  <div className="overflow-x-auto"><table className="w-full text-sm">
    <thead><tr className="border-b border-border text-left text-muted-foreground">{head.map((h, i) => <th key={h} className={cn('py-2 pr-3 font-medium', i > 0 && 'text-right')}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-border/50">{r.map((c, j) => <td key={j} className={cn('py-1.5 pr-3', j > 0 && 'text-right tabular-nums')}>{c}</td>)}</tr>)}</tbody>
  </table>{!rows.length && <p className="py-3 text-sm text-muted-foreground">{empty}</p>}</div>
);
const csvHref = (params: Record<string, string>) => `/api/admin/finance?${new URLSearchParams({ ...params, format: 'csv' })}`;

type Sales = {
  range: { from: string; to: string; days: number; bucket: 'day' | 'month' };
  totals: { orders: number; gross: number; list: number; discount: number; taxable: number; cgst: number; sgst: number; igst: number; gst: number; customers: number; aov: number; newCustomers: number; repeatCustomers: number; avgPerDay: number };
  previous: { gross: number; orders: number; grossChangePct: number | null; ordersChangePct: number | null };
  series: { key: string; orders: number; gross: number; taxable: number }[];
  byPlan: { code: string; name: string; orders: number; gross: number; discount: number; taxable: number; share: number }[];
  byCoupon: { code: string; uses: number; discount: number; gross: number }[];
  byState: { state: string; orders: number; taxable: number; cgst: number; sgst: number; igst: number; gross: number }[];
  funnel: { attempts: number; paid: number; failed: number; pending: number; successRate: number | null; lostValue: number };
  topCustomers: { who: string; contact: string; orders: number; gross: number }[];
  credits: { issued: number; used: number; outstanding: number };
  subscriptions: { active: number; mrr: number; byPlan: { code: string; subs: number; mrr: number }[] };
};

const PALETTE = ['#d4af37', '#b45309', '#991b1b', '#059669', '#0284c7', '#7c3aed', '#db2777', '#64748b'];

/** Smooth cubic ease-out counter animation for KPI cards. */
function useCountUp(target: number, duration = 650): number {
  const [val, setVal] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const startVal = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(startVal + (target - startVal) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function AnimStat({ label, target, format, sub, delta, delay = 0, icon: Icon }: {
  label: string; target: number; format: (n: number) => string; sub?: string; delta?: number | null; delay?: number; icon?: typeof TrendingUp;
}) {
  const animated = useCountUp(target);
  return (
    <div style={{ animationDelay: `${delay}ms` }} className="mk-rise group relative overflow-hidden rounded-xl border border-gold/20 bg-card/60 p-4 backdrop-blur transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-[0_8px_24px_rgba(212,175,55,0.12)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-gold/60 to-transparent opacity-60 transition-opacity group-hover:opacity-100" />
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        {Icon && <Icon className="h-3.5 w-3.5 text-gold/70 transition-transform duration-300 group-hover:scale-110" />}
      </div>
      <p className="mt-1 font-serif text-2xl font-bold tabular-nums text-gold">{format(animated)}</p>
      {(sub || delta !== undefined) && (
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
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

function SalesTrendChart({ series, bucket, money }: { series: Sales['series']; bucket: 'day' | 'month'; money: (n: number) => string }) {
  const [mode, setMode] = React.useState<'area' | 'bars'>('area');
  const [metric, setMetric] = React.useState<'gross' | 'taxable' | 'orders'>('gross');
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null);
  const [drawn, setDrawn] = React.useState(false);

  React.useEffect(() => {
    setDrawn(false);
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, [series, mode, metric]);

  if (!series.length) return <p className="py-6 text-center text-sm text-muted-foreground">No sales recorded in this date range yet.</p>;

  const valOf = (x: Sales['series'][number]) => (metric === 'orders' ? x.orders : metric === 'taxable' ? x.taxable : x.gross);
  const fmt = (v: number) => (metric === 'orders' ? `${v} orders` : money(v));
  const values = series.map(valOf);
  const maxV = Math.max(1, ...values);
  const avgV = values.reduce((a, b) => a + b, 0) / values.length;
  const peakIdx = values.indexOf(Math.max(...values));
  const activeIdx = hoverIdx !== null && series[hoverIdx] ? hoverIdx : peakIdx;
  const active = series[activeIdx];

  const W = 720, H = 230, padL = 14, padR = 14, padT = 22, padB = 30;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const stepX = series.length > 1 ? innerW / (series.length - 1) : 0;
  const pts = series.map((x, i) => ({
    x: series.length === 1 ? padL + innerW / 2 : padL + i * stepX,
    y: padT + innerH - (valOf(x) / maxV) * innerH,
  }));
  const avgY = padT + innerH - (avgV / maxV) * innerH;
  const linePath = buildSmoothPath(pts);
  const areaPath = pts.length > 1
    ? `${linePath} L ${pts[pts.length - 1].x.toFixed(2)} ${(padT + innerH).toFixed(2)} L ${pts[0].x.toFixed(2)} ${(padT + innerH).toFixed(2)} Z`
    : '';
  const labelStride = Math.max(1, Math.ceil(series.length / 10));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border/70 bg-background/50 p-1 text-xs">
          {([['gross', 'Gross Revenue'], ['taxable', 'Net Taxable'], ['orders', 'Orders']] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setMetric(k)} className={cn('rounded-md px-2.5 py-1 transition', metric === k ? 'bg-gold font-semibold text-black shadow-sm' : 'text-muted-foreground hover:text-foreground')}>{l}</button>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border/70 bg-background/50 p-1 text-xs">
          <button type="button" onClick={() => setMode('area')} className={cn('inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition', mode === 'area' ? 'bg-gold/25 font-semibold text-gold' : 'text-muted-foreground hover:text-foreground')}><LineChart className="h-3.5 w-3.5" /> Curve</button>
          <button type="button" onClick={() => setMode('bars')} className={cn('inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition', mode === 'bars' ? 'bg-gold/25 font-semibold text-gold' : 'text-muted-foreground hover:text-foreground')}><BarChart3 className="h-3.5 w-3.5" /> Bars</button>
        </div>
      </div>

      {/* Live readout strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold/25 bg-gold/5 px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-gold">{hoverIdx === null ? `Peak (${active.key})` : active.key}</span>
          <span>Gross: <b className="text-foreground">{money(active.gross)}</b></span>
          <span>Net: <b className="text-foreground">{money(active.taxable)}</b></span>
          <span>Orders: <b className="text-foreground">{active.orders}</b></span>
          <span>AOV: <b className="text-foreground">{active.orders ? money(Math.round(active.gross / active.orders)) : '—'}</b></span>
        </div>
        <span className="text-muted-foreground">Avg: <b className="text-foreground">{fmt(Math.round(avgV))}</b></span>
      </div>

      {mode === 'area' ? (
        <div className="relative w-full overflow-hidden rounded-lg border border-border/40 bg-background/30 p-2">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-60 w-full select-none" onMouseLeave={() => setHoverIdx(null)}>
            <defs>
              <linearGradient id="salesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4af37" stopOpacity="0.45" />
                <stop offset="65%" stopColor="#991b1b" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#991b1b" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="salesStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#b45309" />
                <stop offset="50%" stopColor="#d4af37" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>
            {/* Horizontal gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => {
              const y = padT + innerH * (1 - f);
              return <line key={f} x1={padL} x2={W - padR} y1={y} y2={y} stroke="currentColor" strokeOpacity="0.08" strokeDasharray={f === 0 ? undefined : '3 3'} />;
            })}
            {/* Average reference line */}
            <line x1={padL} x2={W - padR} y1={avgY} y2={avgY} stroke="#d4af37" strokeOpacity="0.45" strokeDasharray="5 4" strokeWidth="1" />
            {/* Animated gradient fill */}
            {areaPath && <path d={areaPath} fill="url(#salesAreaGrad)" className="transition-opacity duration-700" style={{ opacity: drawn ? 1 : 0 }} />}
            {/* Animated curve stroke */}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="url(#salesStrokeGrad)"
                strokeWidth="3"
                strokeLinecap="round"
                pathLength={1000}
                strokeDasharray="1000"
                strokeDashoffset={drawn ? 0 : 1000}
                style={{ transition: 'stroke-dashoffset 950ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            )}
            {/* Crosshair on active point */}
            <line x1={pts[activeIdx].x} x2={pts[activeIdx].x} y1={padT} y2={padT + innerH} stroke="#d4af37" strokeOpacity="0.35" strokeDasharray="3 3" />
            {/* Data points + hit columns */}
            {pts.map((pt, i) => {
              const isAct = i === activeIdx;
              const colW = series.length > 1 ? stepX : innerW;
              return (
                <g key={series[i].key} className="cursor-pointer" onMouseEnter={() => setHoverIdx(i)} onClick={() => setHoverIdx(i)}>
                  <rect x={pt.x - colW / 2} y={padT} width={Math.max(8, colW)} height={innerH + padB} fill="transparent" />
                  {isAct && <circle cx={pt.x} cy={pt.y} r="10" fill="#d4af37" fillOpacity="0.2" className="animate-ping" />}
                  <circle cx={pt.x} cy={pt.y} r={isAct ? 5.5 : 3} fill={isAct ? '#f59e0b' : '#d4af37'} stroke="#1a120b" strokeWidth="1.5" className="transition-all duration-200" />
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
      ) : (
        <div className="flex h-60 items-end gap-1.5 overflow-x-auto rounded-lg border border-border/40 bg-background/30 px-3 pb-7 pt-4">
          {series.map((x, i) => {
            const pct = Math.max(4, Math.round((valOf(x) / maxV) * 100));
            const isAct = i === activeIdx;
            return (
              <div
                key={x.key}
                onMouseEnter={() => setHoverIdx(i)}
                onClick={() => setHoverIdx(i)}
                className="group relative flex min-w-[18px] flex-1 cursor-pointer flex-col items-center justify-end"
                style={{ height: '100%' }}
                title={`${x.key}: ${fmt(valOf(x))}`}
              >
                <div
                  className={cn('w-full rounded-t-md bg-gradient-to-t from-maroon via-amber-700 to-gold transition-all duration-500', isAct ? 'brightness-125 shadow-[0_0_16px_rgba(212,175,55,0.45)]' : 'opacity-85 hover:opacity-100')}
                  style={{ height: drawn ? `${pct}%` : '0%', transitionDelay: `${Math.min(i * 22, 420)}ms` }}
                />
                {(i % labelStride === 0 || i === series.length - 1) && (
                  <span className="absolute -bottom-5 text-[10px] text-muted-foreground">{bucket === 'month' ? x.key.slice(2) : x.key.slice(8)}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function RevenueDonutChart({ plans, totalGross, money }: { plans: Sales['byPlan']; totalGross: number; money: (n: number) => string }) {
  const [active, setActive] = React.useState<number | null>(null);
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    setReady(false);
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [plans]);

  if (!plans.length) return <p className="py-4 text-sm text-muted-foreground">No service or plan revenue yet for this range.</p>;

  const top = plans.slice(0, 6);
  const restGross = plans.slice(6).reduce((a, x) => a + x.gross, 0);
  const restOrders = plans.slice(6).reduce((a, x) => a + x.orders, 0);
  const slices = restGross > 0
    ? [...top, { code: 'OTHER', name: 'Other services', orders: restOrders, gross: restGross, discount: 0, taxable: 0, share: totalGross ? Math.round((restGross / totalGross) * 1000) / 10 : 0 }]
    : top;

  const r = 60, cx = 82, cy = 82, C = 2 * Math.PI * r;
  let offset = 0;
  const focus = active !== null ? slices[active] : null;

  return (
    <div className="grid items-center gap-5 sm:grid-cols-[176px_1fr]">
      <div className="relative mx-auto h-44 w-44">
        <svg viewBox="0 0 164 164" className="h-full w-full -rotate-90">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="22" />
          {slices.map((item, i) => {
            const frac = totalGross > 0 ? item.gross / totalGross : 0;
            const len = Math.max(0, frac * C - 2);
            const curOffset = offset;
            offset += frac * C;
            const isSel = active === i;
            return (
              <circle
                key={item.code}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={PALETTE[i % PALETTE.length]}
                strokeWidth={isSel ? 26 : 21}
                strokeDasharray={`${ready ? len : 0} ${C}`}
                strokeDashoffset={-curOffset}
                className="cursor-pointer transition-all duration-700"
                style={{ transitionDelay: `${i * 70}ms`, opacity: active !== null && !isSel ? 0.45 : 1 }}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{focus ? `${focus.share}% share` : 'Total gross'}</span>
          <span className="font-serif text-base font-bold text-gold">{money(focus ? focus.gross : totalGross)}</span>
          <span className="max-w-[100px] truncate text-[10px] text-muted-foreground">{focus ? focus.name : `${plans.length} plans`}</span>
        </div>
      </div>

      <div className="space-y-2">
        {slices.map((item, i) => (
          <div
            key={item.code}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            className={cn('cursor-pointer rounded-md p-1.5 transition', active === i ? 'bg-gold/10' : 'hover:bg-muted/40')}
          >
            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
              <span className="flex min-w-0 items-center gap-2 font-medium">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} />
                <span className="truncate">{item.name}</span>
              </span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                <b className="text-foreground">{money(item.gross)}</b> · {item.orders} ({item.share}%)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/60">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: ready ? `${Math.max(3, item.share)}%` : '0%', backgroundColor: PALETTE[i % PALETTE.length], transitionDelay: `${i * 60}ms` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FunnelPanel({ funnel, totals, money }: { funnel: Sales['funnel']; totals: Sales['totals']; money: (n: number) => string }) {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    setReady(false);
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [funnel]);

  const rate = funnel.successRate ?? 0;
  const r = 42, C = 2 * Math.PI * r;
  const attempts = Math.max(1, funnel.attempts);
  const newPct = totals.customers ? Math.round((totals.newCustomers / totals.customers) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className="relative h-24 w-24 shrink-0">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
            <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeOpacity="0.1" strokeWidth="10" />
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke={rate >= 65 ? '#10b981' : rate >= 40 ? '#d4af37' : '#ef4444'}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={ready ? C * (1 - rate / 100) : C}
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-serif text-lg font-bold">{funnel.successRate === null ? '—' : `${rate}%`}</span>
            <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Success</span>
          </div>
        </div>
        <div className="flex-1 space-y-2 text-xs">
          {[
            { label: 'Paid orders', n: funnel.paid, color: 'bg-success' },
            { label: 'Pending / abandoned', n: funnel.pending, color: 'bg-warning' },
            { label: 'Failed checkouts', n: funnel.failed, color: 'bg-danger' },
          ].map((row, idx) => (
            <div key={row.label}>
              <div className="mb-0.5 flex justify-between"><span>{row.label}</span><b className="tabular-nums">{row.n} ({Math.round((row.n / attempts) * 100)}%)</b></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted/60">
                <div className={cn('h-full rounded-full transition-all duration-700', row.color)} style={{ width: ready ? `${Math.round((row.n / attempts) * 100)}%` : '0%', transitionDelay: `${idx * 90}ms` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Customer Loyalty bar */}
      <div className="rounded-lg border border-border/60 bg-background/40 p-3 text-xs">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-medium"><Users className="h-3.5 w-3.5 text-gold" /> Customer retention</span>
          <span className="text-muted-foreground">{totals.newCustomers} new · {totals.repeatCustomers} repeat</span>
        </div>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-muted/60">
          <div className="bg-gold transition-all duration-700" style={{ width: ready ? `${newPct}%` : '0%' }} />
          <div className="flex-1 bg-emerald-500/80 transition-all duration-700" />
        </div>
      </div>

      {funnel.lostValue > 0 && (
        <p className="rounded-lg border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-warning">
          Potential recoverable checkout value (pending + failed): <b>{money(funnel.lostValue)}</b>
        </p>
      )}
    </div>
  );
}

export function SalesReport() {
  const [range, setRange] = useRange();
  const inr = (p: number) => formatMoney(p, range.currency);
  const [s, setS] = React.useState<Sales | null>(null);
  const [loading, setLoading] = React.useState(false);
  const load = React.useCallback(() => {
    setLoading(true);
    api<Sales>(`/api/admin/finance?report=sales&from=${range.from}&to=${range.to}&currency=${range.currency}`)
      .then(setS)
      .finally(() => setLoading(false));
  }, [range]);
  React.useEffect(() => { load(); }, [load]);

  const maxStateGross = Math.max(1, ...(s?.byState.map((x) => x.gross) ?? [1]));

  return (
    <div className="space-y-6">
      <Card
        title="Sales Analytics & Performance"
        action={<div className="flex gap-2"><Button size="sm" variant="ghost" onClick={load}><RefreshCw className={cn(loading && 'animate-spin')} /> Refresh</Button><a href={csvHref({ report: 'sales', ...range })}><Button size="sm" variant="outline"><Download /> Export CSV</Button></a></div>}
      >
        <RangePicker v={range} onChange={setRange} />
        <p className="mt-2 text-xs text-muted-foreground">Live IST sales report with trend graphs, service share, checkout conversion funnel, and GST split compared against the previous {s?.range.days ?? ''} days.</p>
      </Card>

      {!s ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-muted/60" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <AnimStat delay={0} icon={TrendingUp} label="Gross sales" target={s.totals.gross} format={inr} delta={s.previous.grossChangePct} sub={`prev ${inr(s.previous.gross)}`} />
            <AnimStat delay={50} icon={Activity} label="Net (taxable) revenue" target={s.totals.taxable} format={inr} sub="excl. GST" />
            <AnimStat delay={100} icon={CreditCard} label="Paid orders" target={s.totals.orders} format={(n) => String(n)} delta={s.previous.ordersChangePct} sub={`prev ${s.previous.orders}`} />
            <AnimStat delay={150} icon={Sparkles} label="Avg order value" target={s.totals.aov} format={inr} sub={`${inr(s.totals.avgPerDay)} / day`} />
            <AnimStat delay={200} label="GST collected" target={s.totals.gst} format={inr} sub={`CGST ${inr(s.totals.cgst)} · SGST ${inr(s.totals.sgst)} · IGST ${inr(s.totals.igst)}`} />
            <AnimStat delay={250} label="Discounts given" target={s.totals.discount} format={inr} sub={s.totals.list ? `${Math.round((s.totals.discount / s.totals.list) * 1000) / 10}% of list price` : undefined} />
            <AnimStat delay={300} icon={Users} label="Customers" target={s.totals.customers} format={(n) => String(n)} sub={`${s.totals.newCustomers} new · ${s.totals.repeatCustomers} repeat`} />
            <AnimStat delay={350} icon={Crown} label="Active subscriptions MRR" target={s.subscriptions.mrr} format={inr} sub={`${s.subscriptions.active} active pass(es)`} />
          </div>

          <Card title={s.range.bucket === 'month' ? 'Monthly Revenue & Order Trend' : 'Daily Revenue & Order Trend'}>
            <SalesTrendChart series={s.series} bucket={s.range.bucket} money={inr} />
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Revenue Mix by Service & Plan">
              <RevenueDonutChart plans={s.byPlan} totalGross={s.totals.gross} money={inr} />
            </Card>
            <Card title="Checkout Conversion & Retention">
              <FunnelPanel funnel={s.funnel} totals={s.totals} money={inr} />
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="By state (place of supply)">
              {s.byState.length ? (
                <div className="space-y-2.5">
                  {s.byState.slice(0, 8).map((x, idx) => (
                    <div key={x.state} className="space-y-1 text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="font-medium">{x.state} <span className="text-muted-foreground">({x.orders} orders)</span></span>
                        <span className="tabular-nums font-semibold">{inr(x.gross)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted/60">
                        <div className="h-full rounded-full bg-gradient-to-r from-maroon to-gold transition-all duration-700" style={{ width: `${Math.max(4, Math.round((x.gross / maxStateGross) * 100))}%`, transitionDelay: `${idx * 45}ms` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : <p className="py-3 text-sm text-muted-foreground">No state sales data for this period.</p>}
            </Card>

            <Card title="Coupons & promotions">
              <T head={['Coupon', 'Uses', 'Discount', 'Sales']} rows={s.byCoupon.map((x) => [<span key="c" className="font-mono font-semibold text-gold">{x.code}</span>, x.uses, inr(x.discount), inr(x.gross)])} empty="No coupons used in this period." />
            </Card>

            <Card title="Top customers"><T head={['Customer', 'Orders', 'Spent']} rows={s.topCustomers.map((x) => [<span key="w">{x.who}<br /><span className="text-xs text-muted-foreground">{x.contact}</span></span>, x.orders, inr(x.gross)])} /></Card>

            <Card title="Subscriptions & report credits">
              <div className="mb-3 grid grid-cols-3 gap-2">
                <Stat label="Credits issued" value={String(s.credits.issued)} />
                <Stat label="Credits used" value={String(s.credits.used)} />
                <Stat label="Unused balance" value={String(s.credits.outstanding)} />
              </div>
              <T head={['Plan', 'Subscribers', 'MRR']} rows={s.subscriptions.byPlan.map((x) => [x.code, x.subs, inr(x.mrr)])} empty="No active subscriptions." />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

type Pay = { id: string; createdAt: string; paidAt: string | null; status: string; planCode: string; planName: string | null; customer: string | null; email: string | null; phone: string | null; billingName: string | null; billingState: string | null; gstin: string | null; listPaise: number; discountPaise: number; couponCode: string | null; taxablePaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; amountPaise: number; invoiceNumber: string | null; orderId: string; paymentId: string | null };
type Gst = { range: { from: string; to: string }; sellerGstin: string; sellerState: string; sac: string; rate: number; b2b: { invoiceNumber: string; date: string; gstin: string; billingName: string; placeOfSupply: string; invoiceValue: number; taxable: number; cgst: number; sgst: number; igst: number }[]; b2cs: { placeOfSupply: string; invoices: number; taxable: number; cgst: number; sgst: number; igst: number; gross: number }[]; hsn: { sac: string; quantity: number; taxable: number; cgst: number; sgst: number; igst: number; total: number }; documents: { count: number; first: string | null; last: string | null } };
type Audit = { paidWithoutInvoice: { id: string; orderId: string }[]; amountMismatch: { id: string; invoiceNumber: string | null; amount: number; parts: number; list: number; discount: number }[]; pendingOver30Min: { id: string; orderId: string; createdAt: string; amount: number; email: string | null; phone: string | null }[]; invoiceGaps: { series: string; missing: number[] }[]; invalidGstin: { invoiceNumber: string | null; gstin: string }[] };

export function PaymentReport() {
  const [range, setRange] = useRange();
  const inr = (p: number) => formatMoney(p, range.currency);
  const [view, setView] = React.useState<'register' | 'gst' | 'audit'>('register');
  const [f, setF] = React.useState({ status: '', plan: '', q: '' });
  const [list, setList] = React.useState<Pay[] | null>(null);
  const [gst, setGst] = React.useState<Gst | null>(null);
  const [audit, setAudit] = React.useState<Audit | null>(null);
  const [open, setOpen] = React.useState<string | null>(null);
  const [recheck, setRecheck] = React.useState<Record<string, string>>({});
  const [plans, setPlans] = React.useState<{ code: string; name: string }[]>([]);
  React.useEffect(() => { api<{ plans: { code: string; name: string }[] }>('/api/admin/plans').then((r) => setPlans(r.plans)).catch(() => {}); }, []);
  const params = { report: 'payments', ...range, ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)) };

  React.useEffect(() => {
    if (view !== 'register') return;
    const h = setTimeout(() => { setList(null); api<{ payments: Pay[] }>(`/api/admin/finance?${new URLSearchParams(params)}`).then((r) => setList(r.payments)); }, 250);
    return () => clearTimeout(h);
  }, [view, range, f]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (view === 'gst') { setGst(null); api<Gst>(`/api/admin/finance?report=gst&from=${range.from}&to=${range.to}&currency=${range.currency}`).then(setGst); } }, [view, range]);
  React.useEffect(() => { if (view === 'audit') { setAudit(null); api<Audit>('/api/admin/finance?report=audit').then(setAudit); } }, [view]);

  const sum = (k: keyof Pay) => (list ?? []).filter((p) => p.status === 'paid').reduce((a, p) => a + (p[k] as number), 0);
  const auditCount = audit ? audit.paidWithoutInvoice.length + audit.amountMismatch.length + audit.pendingOver30Min.length + audit.invoiceGaps.length + audit.invalidGstin.length : 0;

  return (
    <div className="space-y-6">
      <Card title="Payment report">
        <div className="mb-4 inline-flex rounded-md bg-muted p-1 text-sm">
          {([['register', 'Payment register'], ['gst', 'GST summary (GSTR-1)'], ['audit', 'Reconciliation checks']] as const).map(([id, l]) => (
            <button key={id} onClick={() => setView(id)} className={cn('rounded px-3 py-1.5', view === id ? 'bg-card font-semibold shadow' : 'text-muted-foreground')}>{l}</button>
          ))}
        </div>
        {view !== 'audit' && <RangePicker v={range} onChange={setRange} />}
        {view === 'register' && (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <Field label="Status"><Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className="w-36"><option value="">All</option><option value="paid">Paid</option><option value="created">Pending / abandoned</option><option value="failed">Failed</option></Select></Field>
            <Field label="Plan"><Select value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })} className="w-44"><option value="">All plans</option>{plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}</Select></Field>
            <Field label="Search"><Input placeholder="Name, email, mobile, invoice, order id, GSTIN" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} className="w-72" /></Field>
            <a href={csvHref(params)}><Button variant="outline"><Download /> Export CSV</Button></a>
          </div>
        )}
      </Card>

      {view === 'register' && (
        <Card>
          {!list ? <div className="h-32 animate-pulse rounded bg-muted" /> : (
            <>
              <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
                <Stat label="Transactions" value={String(list.length)} sub={`${list.filter((p) => p.status === 'paid').length} paid`} />
                <Stat label="Collected" value={inr(sum('amountPaise'))} />
                <Stat label="Taxable" value={inr(sum('taxablePaise'))} />
                <Stat label="GST" value={inr(sum('cgstPaise') + sum('sgstPaise') + sum('igstPaise'))} />
                <Stat label="Discounts" value={inr(sum('discountPaise'))} />
              </div>
              <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-sm">
                <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2">Date (IST)</th><th>Customer</th><th>Plan</th><th className="text-right">Amount</th><th className="text-right">GST</th><th>Coupon</th><th>Status</th><th>Invoice</th></tr></thead>
                <tbody>{list.map((p) => (
                  <React.Fragment key={p.id}>
                    <tr className="cursor-pointer border-b border-border/50 hover:bg-muted/40" onClick={() => setOpen(open === p.id ? null : p.id)}>
                      <td className="py-2 text-xs">{istDT(p.paidAt ?? p.createdAt)}</td>
                      <td><span className="font-medium">{p.customer ?? p.billingName ?? '—'}</span><br /><span className="text-xs text-muted-foreground">{p.email ?? p.phone}</span></td>
                      <td>{p.planName ?? p.planCode}</td>
                      <td className="text-right tabular-nums">{inr(p.amountPaise)}{p.discountPaise ? <span className="block text-xs text-muted-foreground">-{inr(p.discountPaise)}</span> : null}</td>
                      <td className="text-right tabular-nums text-xs">{inr(p.cgstPaise + p.sgstPaise + p.igstPaise)}<br /><span className="text-muted-foreground">{p.igstPaise ? 'IGST' : 'CGST+SGST'}</span></td>
                      <td className="font-mono text-xs">{p.couponCode ?? ''}</td>
                      <td><Badge tone={p.status === 'paid' ? 'good' : p.status === 'failed' ? 'bad' : 'warn'}>{p.status === 'created' ? 'pending' : p.status}</Badge></td>
                      <td>{p.invoiceNumber && <a onClick={(e) => e.stopPropagation()} className="text-gold underline" href={`/api/billing/invoices/${p.id}`}>{p.invoiceNumber}</a>}</td>
                    </tr>
                    {open === p.id && (
                      <tr className="border-b border-border/50 bg-muted/30"><td colSpan={8} className="p-3 text-xs">
                        <div className="grid gap-x-6 gap-y-1 sm:grid-cols-3">
                          <span>List price: <b>{inr(p.listPaise)}</b></span><span>Discount: <b>{inr(p.discountPaise)}</b></span><span>Taxable: <b>{inr(p.taxablePaise)}</b></span>
                          <span>CGST: <b>{inr(p.cgstPaise)}</b></span><span>SGST: <b>{inr(p.sgstPaise)}</b></span><span>IGST: <b>{inr(p.igstPaise)}</b></span>
                          <span>Billing name: <b>{p.billingName ?? '—'}</b></span><span>State: <b>{p.billingState ?? '—'}</b></span><span>GSTIN: <b>{p.gstin ?? '—'}</b></span>
                          <span>Created: <b>{istDT(p.createdAt)}</b></span><span>{p.orderId.startsWith('cf_') ? 'Cashfree' : p.orderId.startsWith('mock_') ? 'Test-mode' : 'Older (Razorpay)'} order: <b className="font-mono">{p.orderId}</b></span><span>Payment id: <b className="font-mono">{p.paymentId ?? '—'}</b></span>
                        </div>
                      </td></tr>
                    )}
                  </React.Fragment>
                ))}</tbody>
              </table>{!list.length && <p className="py-3 text-sm text-muted-foreground">No payments match.</p>}</div>
              {list.length >= 2000 && <p className="mt-2 text-xs text-warning">Showing the latest 2,000 – narrow the period or export CSV.</p>}
            </>
          )}
        </Card>
      )}

      {view === 'gst' && (!gst ? <div className="h-40 animate-pulse rounded-lg bg-muted" /> : (
        <>
          {!gst.sellerGstin && <p className="glass flex items-center gap-2 rounded-lg p-3 text-xs text-muted-foreground">Seller GSTIN is not set (optional — receipts &amp; invoices work without GSTIN; add it in Admin → Invoice settings if GST-registered).</p>}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Invoices issued" value={String(gst.documents.count)} sub={gst.documents.first ? `${gst.documents.first} → ${gst.documents.last}` : undefined} />
            <Stat label="Taxable value" value={inr(gst.hsn.taxable)} />
            <Stat label="CGST + SGST" value={inr(gst.hsn.cgst + gst.hsn.sgst)} sub={`intra-state (${gst.sellerState || 'your state'})`} />
            <Stat label="IGST" value={inr(gst.hsn.igst)} sub="inter-state" />
          </div>
          <Card title="B2C (small) – by place of supply" action={<a href={csvHref({ report: 'gst', kind: 'b2cs', ...range })}><Button size="sm" variant="outline"><Download /> B2CS CSV</Button></a>}>
            <T head={['Place of supply', 'Invoices', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total']} rows={gst.b2cs.map((x) => [x.placeOfSupply, x.invoices, inr(x.taxable), inr(x.cgst), inr(x.sgst), inr(x.igst), inr(x.gross)])} />
          </Card>
          <Card title="B2B – invoices with customer GSTIN" action={<a href={csvHref({ report: 'gst', kind: 'b2b', ...range })}><Button size="sm" variant="outline"><Download /> B2B CSV</Button></a>}>
            <T head={['Invoice', 'Date', 'GSTIN', 'Taxable', 'CGST+SGST', 'IGST', 'Value']} rows={gst.b2b.map((x) => [`${x.invoiceNumber} · ${x.billingName}`, x.date, x.gstin, inr(x.taxable), inr(x.cgst + x.sgst), inr(x.igst), inr(x.invoiceValue)])} empty="No B2B invoices in this period." />
          </Card>
          <Card title="SAC summary" action={<a href={csvHref({ report: 'gst', kind: 'hsn', ...range })}><Button size="sm" variant="outline"><Download /> HSN/SAC CSV</Button></a>}>
            <T head={['SAC', 'Qty', 'Taxable', 'CGST', 'SGST', 'IGST', 'Total']} rows={[[gst.hsn.sac || '—', gst.hsn.quantity, inr(gst.hsn.taxable), inr(gst.hsn.cgst), inr(gst.hsn.sgst), inr(gst.hsn.igst), inr(gst.hsn.total)]]} />
            <p className="mt-3 text-xs text-muted-foreground">Invoice date = payment date (IST). These files follow the GSTR-1 table layout to help your accountant – have them check before filing.</p>
          </Card>
        </>
      ))}

      {view === 'audit' && (!audit ? <div className="h-40 animate-pulse rounded-lg bg-muted" /> : (
        <Card title="Reconciliation checks" action={auditCount ? <Badge tone="warn">{auditCount} item(s) to review</Badge> : <Badge tone="good">all clear</Badge>}>
          <div className="space-y-5 text-sm">
            <AuditBlock ok={!audit.pendingOver30Min.length} title="Pending orders older than 30 minutes" hint="The customer may have paid but the confirmation didn't arrive. For Cashfree orders press Re-check – if Cashfree shows it paid, the order is completed and the invoice issued. Older Razorpay orders (if any) must be checked in the Razorpay dashboard.">
              {audit.pendingOver30Min.map((x) => <li key={x.id}><span className="font-mono">{x.orderId}</span> · {inr(x.amount)} · {x.email ?? x.phone} · {istDT(x.createdAt)}
                {x.orderId.startsWith('cf_') && <> · <button className="text-gold underline" onClick={async () => {
                  try { const r = await api<{ status: string; invoiceNumber?: string }>('/api/admin/finance', { method: 'POST', json: { orderId: x.orderId } }); setRecheck({ ...recheck, [x.orderId]: r.status === 'paid' ? `paid – invoice ${r.invoiceNumber}` : r.status }); }
                  catch { setRecheck({ ...recheck, [x.orderId]: 'could not reach Cashfree' }); }
                }}>Re-check with Cashfree</button>{recheck[x.orderId] && <b className="ml-1">{recheck[x.orderId]}</b>}</>}
              </li>)}
            </AuditBlock>
            <AuditBlock ok={!audit.paidWithoutInvoice.length} title="Paid orders without an invoice number">
              {audit.paidWithoutInvoice.map((x) => <li key={x.id} className="font-mono">{x.orderId}</li>)}
            </AuditBlock>
            <AuditBlock ok={!audit.amountMismatch.length} title="Amounts that don't add up" hint="Checks: amount = taxable + GST, and amount = list price − discount.">
              {audit.amountMismatch.map((x) => <li key={x.id}>{x.invoiceNumber ?? x.id}: amount {inr(x.amount)}, taxable+GST {inr(x.parts)}, list−discount {inr(x.list - x.discount)}</li>)}
            </AuditBlock>
            <AuditBlock ok={!audit.invoiceGaps.length} title="Gaps in invoice numbering" hint="GST law expects one continuous series per financial year.">
              {audit.invoiceGaps.map((x) => <li key={x.series}><span className="font-mono">{x.series}</span> missing {x.missing.join(', ')}</li>)}
            </AuditBlock>
            <AuditBlock ok={!audit.invalidGstin.length} title="Invalid customer GSTIN format">
              {audit.invalidGstin.map((x, i) => <li key={i}>{x.invoiceNumber}: <span className="font-mono">{x.gstin}</span></li>)}
            </AuditBlock>
          </div>
        </Card>
      ))}
    </div>
  );
}

function AuditBlock({ ok, title, hint, children }: { ok: boolean; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="flex items-center gap-2 font-medium">{ok ? <CheckCircle2 className="h-4 w-4 text-success" /> : <AlertTriangle className="h-4 w-4 text-warning" />}{title}</p>
      {hint && <p className="ml-6 text-xs text-muted-foreground">{hint}</p>}
      {!ok && <ul className="ml-6 mt-1 list-disc space-y-0.5 pl-4 text-xs">{children}</ul>}
    </div>
  );
}

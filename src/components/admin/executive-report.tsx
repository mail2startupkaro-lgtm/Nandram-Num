'use client';
import * as React from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Languages,
  Mail,
  MessageSquare,
  Printer,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/misc';
import { api } from '@/lib/client/api';
import { cn } from '@/lib/utils';
import type { ExecutivePeriod, ExecutiveReportData } from '@/lib/admin/executive-report';

const inr = (p: number) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const usd = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const fmtMin = (m: number | null) => {
  if (m == null) return '—';
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
};

const PERIODS: { id: ExecutivePeriod; label: string }[] = [
  { id: '7', label: '7 days' },
  { id: '30', label: '30 days' },
  { id: '90', label: '90 days' },
  { id: '365', label: '12 months' },
  { id: 'all', label: 'All time' },
];

function BarList({
  items,
  empty = 'No data in this window.',
}: {
  items: { label: string; count: number; hint?: string }[];
  empty?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  if (!items.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="space-y-2">
      {items.map((x) => (
        <div key={x.label} className="space-y-1 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium capitalize">{x.label.replace(/[-_]/g, ' ')}</span>
            <span className="tabular-nums text-muted-foreground">
              <b className="text-foreground">{x.count}</b>
              {x.hint ? ` · ${x.hint}` : ''}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-maroon via-amber-500 to-gold"
              style={{ width: `${Math.max(4, Math.round((x.count / max) * 100))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Admin → Dashboard & Reports → Service & Operations Report:
 * Consultation performance by service, 3-hour SLA turnaround compliance,
 * bilingual EN+HI PDF coverage, notification reach (Email/SMS/Telegram), and numerology reading mix.
 */
export function ExecutiveReport({ onOpenTab }: { onOpenTab?: (tab: 'services' | 'telegram' | 'crm' | 'sales') => void }) {
  const [period, setPeriod] = React.useState<ExecutivePeriod>('30');
  const [data, setData] = React.useState<ExecutiveReportData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [err, setErr] = React.useState<string | null>(null);

  const load = React.useCallback(async (p: ExecutivePeriod) => {
    setLoading(true);
    setErr(null);
    try {
      const r = await api<ExecutiveReportData>(`/api/admin/executive-report?days=${p}`);
      setData(r);
    } catch {
      setErr('Could not load executive report.');
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load(period);
  }, [period, load]);

  const o = data?.orders;
  const bothPct = o && o.delivered > 0 ? Math.round((o.withBothPdfs / o.delivered) * 100) : null;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/30 p-5">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-gold">
            <Activity className="h-6 w-6" /> Service &amp; Operations Report
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Track consultation revenue by service, 3-hour SLA fulfillment, bilingual EN+HI readiness, Telegram/Email/SMS reach, and numerology lead trends.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-border bg-background/60 p-1 text-xs">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={cn(
                  'rounded-md px-2.5 py-1 transition',
                  period === p.id ? 'bg-gold/25 font-semibold text-gold' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => load(period)} disabled={loading}>
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} /> Refresh
          </Button>
          <a
            href={`/api/admin/executive-report?days=${period}&format=csv`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-gold/50 px-3 text-xs font-medium text-gold transition hover:bg-gold/10"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
          <Button type="button" size="sm" variant="ghost" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print
          </Button>
        </div>
      </div>

      {err && <p className="rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{err}</p>}
      {loading && !data && <div className="h-48 animate-pulse rounded-xl bg-muted" />}

      {data && o && (
        <>
          {/* 4 Key Operational Scorecards */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="glass rounded-xl border border-gold/30 p-4">
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
                <span>Consultation Revenue</span>
                <TrendingUp className="h-4 w-4 text-gold" />
              </div>
              <p className="mt-1 font-serif text-2xl font-bold text-gold">{inr(o.revenueInrPaise)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {o.total} paid orders{o.revenueUsdCents > 0 ? ` · + ${usd(o.revenueUsdCents)} USD` : ''}
              </p>
            </div>

            <div className="glass rounded-xl border border-border p-4">
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
                <span>3h SLA &amp; Turnaround</span>
                <Clock className="h-4 w-4 text-gold" />
              </div>
              <p className="mt-1 font-serif text-2xl font-bold text-foreground">
                {o.slaOnTimePct != null ? `${o.slaOnTimePct}% on time` : '—'}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Avg turnaround: <b className="text-foreground">{fmtMin(o.avgTurnaroundMin)}</b> · {o.pending} pending
                {o.overdue > 0 && <span className="ml-1 font-semibold text-danger">({o.overdue} overdue)</span>}
              </p>
            </div>

            <div className="glass rounded-xl border border-border p-4">
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
                <span>Bilingual PDF Coverage</span>
                <Languages className="h-4 w-4 text-gold" />
              </div>
              <p className="mt-1 font-serif text-2xl font-bold text-foreground">
                {bothPct != null ? `${bothPct}% EN + HI` : `${o.withBothPdfs} dual`}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                English: <b>{o.withEnPdf}</b> · Hindi: <b>{o.withHiPdf}</b> · Both: <b>{o.withBothPdfs}</b>
              </p>
            </div>

            <div className="glass rounded-xl border border-[#229ED9]/35 bg-[#229ED9]/5 p-4">
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
                <span>Telegram Bot &amp; Alerts</span>
                <Send className="h-4 w-4 text-[#229ED9]" />
              </div>
              <p className="mt-1 font-serif text-2xl font-bold text-[#229ED9]">
                {data.telegram.linkedUsers} linked
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.telegram.linkedPct}% of {data.telegram.totalUsers} users · Client TG: {data.notifications.telegramClientOk} · Admin TG: {data.notifications.telegramAdminOk}
              </p>
            </div>
          </div>

          {/* Alerts / Fulfillment Attention Bar */}
          {(o.overdue > 0 || o.failedDelivery > 0 || o.onHold > 0) && (
            <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-warning" />
                <span>
                  Attention needed:
                  {o.overdue > 0 && <b className="ml-1 text-danger">{o.overdue} overdue</b>}
                  {o.failedDelivery > 0 && <b className="ml-2 text-danger">{o.failedDelivery} failed auto-delivery</b>}
                  {o.onHold > 0 && <b className="ml-2 text-warning">{o.onHold} on hold</b>}
                </span>
              </div>
              {onOpenTab && (
                <Button size="sm" variant="outline" onClick={() => onOpenTab('services')}>
                  Open Service Orders →
                </Button>
              )}
            </div>
          )}

          {/* Service-by-Service Performance Table */}
          <section className="glass rounded-xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold">Performance by Consultation Service</h3>
                <p className="text-xs text-muted-foreground">Ordered by booking volume and revenue share</p>
              </div>
              {onOpenTab && (
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => onOpenTab('services')}>
                    Manage Orders
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => onOpenTab('sales')}>
                    GST &amp; Sales Detail
                  </Button>
                </div>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-2 pr-3">Service</th>
                    <th className="py-2 px-2 text-right">Orders</th>
                    <th className="py-2 px-2 text-right">Share</th>
                    <th className="py-2 px-2 text-right">Delivered / Pending</th>
                    <th className="py-2 px-2 text-right">EN / HI PDFs</th>
                    <th className="py-2 px-2 text-right">Avg Time</th>
                    <th className="py-2 pl-2 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {data.byService.map((s) => (
                    <tr key={s.code} className="border-b border-border/50 hover:bg-muted/20">
                      <td className="py-2.5 pr-3">
                        <span className="font-medium">{s.name}</span>
                        <span className="block font-mono text-[11px] text-muted-foreground">{s.code}</span>
                      </td>
                      <td className="px-2 text-right font-semibold tabular-nums">{s.total}</td>
                      <td className="px-2 text-right tabular-nums">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="h-1.5 w-12 overflow-hidden rounded-full bg-muted">
                            <span className="block h-full bg-gold" style={{ width: `${s.sharePct}%` }} />
                          </span>
                          <span className="text-xs">{s.sharePct}%</span>
                        </div>
                      </td>
                      <td className="px-2 text-right tabular-nums">
                        <span className="text-success">{s.delivered} ✓</span>
                        {s.pending > 0 && <span className="ml-1.5 text-warning">{s.pending} waiting</span>}
                        {s.onHold > 0 && <span className="ml-1 text-xs text-muted-foreground">({s.onHold} hold)</span>}
                      </td>
                      <td className="px-2 text-right text-xs tabular-nums">
                        {s.enCount} EN · {s.hiCount} HI <span className="text-muted-foreground">({s.bothCount} dual)</span>
                      </td>
                      <td className="px-2 text-right text-xs tabular-nums">{fmtMin(s.avgTurnaroundMin)}</td>
                      <td className="pl-2 text-right font-semibold tabular-nums text-gold">
                        {inr(s.revenueInrPaise)}
                        {s.revenueUsdCents > 0 && (
                          <span className="block text-[11px] font-normal text-muted-foreground">{usd(s.revenueUsdCents)}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!data.byService.length && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-sm text-muted-foreground">
                        No paid service orders in this period yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Operations, Channels & Numerology Insights Grid */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Fulfillment & Notifications */}
            <section className="glass space-y-4 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Bot className="h-4 w-4 text-gold" /> Fulfillment &amp; Channels
                </h3>
                {onOpenTab && (
                  <button type="button" onClick={() => onOpenTab('telegram')} className="text-xs text-gold hover:underline">
                    Telegram setup
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-border bg-background/40 p-3">
                  <p className="text-muted-foreground">Admin Approved</p>
                  <p className="mt-0.5 text-lg font-bold text-success">{o.deliveredByAdmin}</p>
                </div>
                <div className="rounded-lg border border-border bg-background/40 p-3">
                  <p className="text-muted-foreground">Auto (3h Engine)</p>
                  <p className="mt-0.5 text-lg font-bold text-gold">{o.deliveredByAuto}</p>
                </div>
              </div>
              <div className="space-y-2 border-t border-border/60 pt-3 text-xs">
                <p className="font-semibold uppercase tracking-wider text-muted-foreground">Notification Deliveries</p>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-gold" /> Email delivered</span>
                  <Badge tone="good">{data.notifications.emailOk}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><MessageSquare className="h-3.5 w-3.5 text-gold" /> SMS delivered</span>
                  <Badge tone="good">{data.notifications.smsOk}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><Send className="h-3.5 w-3.5 text-[#229ED9]" /> Client Telegram PDF</span>
                  <Badge tone="gold">{data.notifications.telegramClientOk}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-[#229ED9]" /> Admin Telegram Copy</span>
                  <Badge>{data.notifications.telegramAdminOk}</Badge>
                </div>
              </div>
            </section>

            {/* Reader Modules, Languages & Themes */}
            <section className="glass space-y-4 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-semibold">
                  <FileText className="h-4 w-4 text-gold" /> Numerology Reports ({data.reports.inPeriod})
                </h3>
                <span className="text-xs text-muted-foreground">{data.reports.total} all-time</span>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">By Module</p>
                  <BarList items={data.reports.byModule} />
                </div>
                <div className="border-t border-border/60 pt-3">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Language &amp; PDF Theme</p>
                  <div className="grid grid-cols-2 gap-3">
                    <BarList items={data.reports.byLanguage} empty="—" />
                    <BarList items={data.reports.byTheme} empty="—" />
                  </div>
                </div>
              </div>
            </section>

            {/* Lead Funnel & Moolank Distribution */}
            <section className="glass space-y-4 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Sparkles className="h-4 w-4 text-gold" /> Leads &amp; Numerology Mix
                </h3>
                {onOpenTab && (
                  <button type="button" onClick={() => onOpenTab('crm')} className="text-xs text-gold hover:underline">
                    Open CRM
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg border border-border bg-background/40 p-2.5">
                  <p className="text-muted-foreground">Leads</p>
                  <p className="mt-0.5 text-lg font-bold">{data.leads.total}</p>
                </div>
                <div className="rounded-lg border border-border bg-background/40 p-2.5">
                  <p className="text-muted-foreground">Won / Client</p>
                  <p className="mt-0.5 text-lg font-bold text-success">{data.leads.converted}</p>
                </div>
                <div className="rounded-lg border border-border bg-background/40 p-2.5">
                  <p className="text-muted-foreground">Conv. Rate</p>
                  <p className="mt-0.5 text-lg font-bold text-gold">{data.leads.conversionPct}%</p>
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Lead Sources</p>
                <BarList items={data.leads.bySource} />
              </div>
              {data.leads.topMoolank.length > 0 && (
                <div className="border-t border-border/60 pt-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Top Client Moolank Numbers</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.leads.topMoolank.map((m) => (
                      <span key={m.moolank} className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-xs">
                        <b className="text-gold">#{m.moolank}</b>
                        <span className="text-muted-foreground">{m.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

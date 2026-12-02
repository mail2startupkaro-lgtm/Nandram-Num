/**
 * Admin Executive & Service Operations Report:
 * Aggregates paid service orders, 3-hour SLA performance, bilingual PDF readiness,
 * notification channels (Email / SMS / Telegram), free reading mix, and lead analytics.
 */
import { sql } from 'drizzle-orm';
import { getDb, type Db } from '@/lib/db/client';
import { toCsv } from '@/lib/admin/finance';
import { DEFAULT_SERVICES, ensureDeliveryColumns } from '@/lib/billing/services';
import { SERVICE_TURNAROUND_MIN } from '@/lib/service-delivery';
import { ensureTelegramColumns } from '@/lib/telegram/bot';

export type ExecutivePeriod = '7' | '30' | '90' | '365' | 'all';

export function parseExecutivePeriod(raw: string | null | undefined): ExecutivePeriod {
  return raw === '7' || raw === '30' || raw === '90' || raw === '365' || raw === 'all' ? raw : '30';
}

export interface NotifyCounts {
  ordersNotified: number;
  emailOk: number;
  smsOk: number;
  telegramClientOk: number;
  telegramAdminOk: number;
}

/** Tally notification channel successes from raw `service_orders.notify_log` JSON strings. */
export function summarizeNotifyLogs(logs: (string | null | undefined)[]): NotifyCounts {
  const out: NotifyCounts = { ordersNotified: 0, emailOk: 0, smsOk: 0, telegramClientOk: 0, telegramAdminOk: 0 };
  for (const raw of logs) {
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as Record<string, { ok?: boolean } | undefined>;
      let any = false;
      if (parsed.email?.ok) { out.emailOk++; any = true; }
      if (parsed.sms?.ok) { out.smsOk++; any = true; }
      if (parsed.telegram?.ok) { out.telegramClientOk++; any = true; }
      if (parsed.adminTelegram?.ok) { out.telegramAdminOk++; any = true; }
      if (any) out.ordersNotified++;
    } catch {
      // ignore malformed log entries
    }
  }
  return out;
}

export interface ServiceBreakdownRow {
  code: string;
  name: string;
  total: number;
  delivered: number;
  pending: number;
  onHold: number;
  revenueInrPaise: number;
  revenueUsdCents: number;
  enCount: number;
  hiCount: number;
  bothCount: number;
  avgTurnaroundMin: number | null;
  sharePct: number;
}

export interface ExecutiveReportData {
  period: ExecutivePeriod;
  generatedAt: string;
  slaMinutes: number;
  orders: {
    total: number;
    delivered: number;
    pending: number;
    cancelled: number;
    onHold: number;
    overdue: number;
    failedDelivery: number;
    deliveredByAdmin: number;
    deliveredByAuto: number;
    revenueInrPaise: number;
    revenueUsdCents: number;
    withEnPdf: number;
    withHiPdf: number;
    withBothPdfs: number;
    avgTurnaroundMin: number | null;
    slaOnTimePct: number | null;
    slaOnTimeCount: number;
  };
  notifications: NotifyCounts;
  telegram: {
    linkedUsers: number;
    totalUsers: number;
    linkedPct: number;
  };
  byService: ServiceBreakdownRow[];
  reports: {
    total: number;
    inPeriod: number;
    byLanguage: { label: string; count: number }[];
    byTheme: { label: string; count: number }[];
    byModule: { label: string; count: number }[];
  };
  leads: {
    total: number;
    converted: number;
    conversionPct: number;
    bySource: { label: string; count: number }[];
    topMoolank: { moolank: number; count: number }[];
  };
}

const SERVICE_NAMES = new Map<string, string>(DEFAULT_SERVICES.map((s) => [s.code, s.en.name]));

const num = (v: unknown) => Number(v ?? 0);

const execReportCache = new WeakMap<object, Map<ExecutivePeriod, { at: number; data: ExecutiveReportData }>>();
const EXEC_CACHE_TTL_MS = 30_000;

export async function buildExecutiveReport(
  period: ExecutivePeriod = '30',
  db: Db = getDb(),
): Promise<ExecutiveReportData> {
  const byDb = execReportCache.get(db as object);
  const cached = byDb?.get(period);
  if (cached && Date.now() - cached.at < EXEC_CACHE_TTL_MS) return cached.data;
  await Promise.all([ensureDeliveryColumns(db), ensureTelegramColumns(db)]);
  const cutoff = period === 'all' ? null : new Date(Date.now() - Number(period) * 86_400_000);
  const slaGraceCutoff = new Date(Date.now() - SERVICE_TURNAROUND_MIN * 60_000);

  const payFilter = cutoff ? sql`and p.paid_at >= ${cutoff}` : sql``;
  const repFilter = cutoff ? sql`where created_at >= ${cutoff}` : sql``;
  const leadFilter = cutoff ? sql`where created_at >= ${cutoff}` : sql``;

  const exec = async <T,>(q: ReturnType<typeof sql>) => (await db.execute(q)).rows as T[];

  const [
    [orderStats],
    serviceRows,
    notifyRows,
    [tgStats],
    [repTotalRow],
    [repPeriodRow],
    repLangRows,
    repThemeRows,
    repModuleRows,
    [leadTotals],
    leadSourceRows,
    leadMoolankRows,
    catalogNames,
  ] = await Promise.all([
    exec<Record<string, unknown>>(sql`
      select
        count(*)::int total,
        count(*) filter (where o.status = 'delivered')::int delivered,
        count(*) filter (where o.status in ('paid', 'in_progress'))::int pending,
        count(*) filter (where o.status = 'cancelled')::int cancelled,
        count(*) filter (where o.status in ('paid', 'in_progress') and o.on_hold = true)::int "onHold",
        count(*) filter (where o.status in ('paid', 'in_progress') and o.on_hold = false and p.paid_at <= ${slaGraceCutoff})::int overdue,
        count(*) filter (where o.status in ('paid', 'in_progress') and o.delivery_error is not null)::int "failedDelivery",
        count(*) filter (where o.status = 'delivered' and o.delivered_by = 'admin')::int "deliveredByAdmin",
        count(*) filter (where o.status = 'delivered' and o.delivered_by = 'auto')::int "deliveredByAuto",
        coalesce(sum(p.amount_paise) filter (where p.currency = 'INR' and o.status != 'cancelled'), 0)::bigint "revenueInrPaise",
        coalesce(sum(p.amount_paise) filter (where p.currency = 'USD' and o.status != 'cancelled'), 0)::bigint "revenueUsdCents",
        count(*) filter (where o.report_pdf is not null)::int "withEnPdf",
        count(*) filter (where o.report_pdf_hi is not null)::int "withHiPdf",
        count(*) filter (where o.report_pdf is not null and o.report_pdf_hi is not null)::int "withBothPdfs",
        round(avg(extract(epoch from (o.delivered_at - p.paid_at)) / 60.0) filter (where o.delivered_at is not null and p.paid_at is not null and o.delivered_at >= p.paid_at))::int "avgTurnaroundMin",
        count(*) filter (where o.delivered_at is not null and p.paid_at is not null and extract(epoch from (o.delivered_at - p.paid_at)) / 60.0 <= ${SERVICE_TURNAROUND_MIN})::int "slaOnTimeCount",
        count(*) filter (where o.delivered_at is not null and p.paid_at is not null)::int "slaMeasuredCount"
      from service_orders o
      inner join payments p on p.id = o.payment_id
      where p.status = 'paid' and o.status != 'awaiting_payment' ${payFilter}
    `),
    exec<Record<string, unknown>>(sql`
      select
        o.service_code code,
        count(*)::int total,
        count(*) filter (where o.status = 'delivered')::int delivered,
        count(*) filter (where o.status in ('paid', 'in_progress'))::int pending,
        count(*) filter (where o.status in ('paid', 'in_progress') and o.on_hold = true)::int "onHold",
        coalesce(sum(p.amount_paise) filter (where p.currency = 'INR' and o.status != 'cancelled'), 0)::bigint "revenueInrPaise",
        coalesce(sum(p.amount_paise) filter (where p.currency = 'USD' and o.status != 'cancelled'), 0)::bigint "revenueUsdCents",
        count(*) filter (where o.report_pdf is not null)::int "enCount",
        count(*) filter (where o.report_pdf_hi is not null)::int "hiCount",
        count(*) filter (where o.report_pdf is not null and o.report_pdf_hi is not null)::int "bothCount",
        round(avg(extract(epoch from (o.delivered_at - p.paid_at)) / 60.0) filter (where o.delivered_at is not null and p.paid_at is not null and o.delivered_at >= p.paid_at))::int "avgTurnaroundMin"
      from service_orders o
      inner join payments p on p.id = o.payment_id
      where p.status = 'paid' and o.status != 'awaiting_payment' ${payFilter}
      group by o.service_code
      order by count(*) desc, coalesce(sum(p.amount_paise), 0) desc
    `),
    exec<{ notify_log: string | null }>(sql`
      select o.notify_log
      from service_orders o
      inner join payments p on p.id = o.payment_id
      where p.status = 'paid' and o.notify_log is not null ${payFilter}
    `),
    exec<Record<string, unknown>>(sql`
      select
        count(*)::int "totalUsers",
        count(*) filter (where telegram_chat_id is not null)::int "linkedUsers"
      from users
    `),
    exec<{ n: number }>(sql`select count(*)::int n from reports`),
    exec<{ n: number }>(sql`select count(*)::int n from reports ${repFilter}`),
    exec<{ label: string; count: number }>(sql`select coalesce(language, 'en') label, count(*)::int count from reports ${repFilter} group by 1 order by 2 desc`),
    exec<{ label: string; count: number }>(sql`select coalesce(theme, 'royal-gold-maroon') label, count(*)::int count from reports ${repFilter} group by 1 order by 2 desc`),
    exec<{ label: string; count: number }>(sql`select module::text label, count(*)::int count from reports ${repFilter} group by 1 order by 2 desc`),
    exec<Record<string, unknown>>(sql`
      select
        count(*)::int total,
        count(*) filter (where crm_stage = 'won' or lifecycle_stage = 'customer')::int converted
      from marketing_leads ${leadFilter}
    `),
    exec<{ label: string; count: number }>(sql`select coalesce(lead_source, 'website') label, count(*)::int count from marketing_leads ${leadFilter} group by 1 order by 2 desc limit 8`),
    exec<{ moolank: number; count: number }>(sql`select moolank::int moolank, count(*)::int count from marketing_leads where moolank is not null ${cutoff ? sql`and created_at >= ${cutoff}` : sql``} group by 1 order by 2 desc limit 9`),
    exec<{ code: string; name: string | null }>(sql`select code, en->>'name' as name from services`),
  ]);

  const nameMap = new Map(SERVICE_NAMES);
  for (const r of catalogNames) if (r.name) nameMap.set(r.code, r.name);

  const totalOrders = num(orderStats?.total);
  const slaMeasured = num(orderStats?.slaMeasuredCount);
  const slaOnTime = num(orderStats?.slaOnTimeCount);
  const totalUsers = num(tgStats?.totalUsers);
  const linkedUsers = num(tgStats?.linkedUsers);
  const leadTotal = num(leadTotals?.total);
  const leadConverted = num(leadTotals?.converted);

  const out: ExecutiveReportData = {
    period,
    generatedAt: new Date().toISOString(),
    slaMinutes: SERVICE_TURNAROUND_MIN,
    orders: {
      total: totalOrders,
      delivered: num(orderStats?.delivered),
      pending: num(orderStats?.pending),
      cancelled: num(orderStats?.cancelled),
      onHold: num(orderStats?.onHold),
      overdue: num(orderStats?.overdue),
      failedDelivery: num(orderStats?.failedDelivery),
      deliveredByAdmin: num(orderStats?.deliveredByAdmin),
      deliveredByAuto: num(orderStats?.deliveredByAuto),
      revenueInrPaise: num(orderStats?.revenueInrPaise),
      revenueUsdCents: num(orderStats?.revenueUsdCents),
      withEnPdf: num(orderStats?.withEnPdf),
      withHiPdf: num(orderStats?.withHiPdf),
      withBothPdfs: num(orderStats?.withBothPdfs),
      avgTurnaroundMin: orderStats?.avgTurnaroundMin != null ? num(orderStats.avgTurnaroundMin) : null,
      slaOnTimePct: slaMeasured > 0 ? Math.round((slaOnTime / slaMeasured) * 100) : null,
      slaOnTimeCount: slaOnTime,
    },
    notifications: summarizeNotifyLogs(notifyRows.map((r) => r.notify_log)),
    telegram: {
      linkedUsers,
      totalUsers,
      linkedPct: totalUsers > 0 ? Math.round((linkedUsers / totalUsers) * 100) : 0,
    },
    byService: serviceRows.map((r) => {
      const t = num(r.total);
      return {
        code: String(r.code),
        name: nameMap.get(String(r.code)) ?? String(r.code),
        total: t,
        delivered: num(r.delivered),
        pending: num(r.pending),
        onHold: num(r.onHold),
        revenueInrPaise: num(r.revenueInrPaise),
        revenueUsdCents: num(r.revenueUsdCents),
        enCount: num(r.enCount),
        hiCount: num(r.hiCount),
        bothCount: num(r.bothCount),
        avgTurnaroundMin: r.avgTurnaroundMin != null ? num(r.avgTurnaroundMin) : null,
        sharePct: totalOrders > 0 ? Math.round((t / totalOrders) * 100) : 0,
      };
    }),
    reports: {
      total: num(repTotalRow?.n),
      inPeriod: num(repPeriodRow?.n),
      byLanguage: repLangRows.map((x) => ({ label: String(x.label), count: num(x.count) })),
      byTheme: repThemeRows.map((x) => ({ label: String(x.label), count: num(x.count) })),
      byModule: repModuleRows.map((x) => ({ label: String(x.label), count: num(x.count) })),
    },
    leads: {
      total: leadTotal,
      converted: leadConverted,
      conversionPct: leadTotal > 0 ? Math.round((leadConverted / leadTotal) * 100) : 0,
      bySource: leadSourceRows.map((x) => ({ label: String(x.label), count: num(x.count) })),
      topMoolank: leadMoolankRows.map((x) => ({ moolank: num(x.moolank), count: num(x.count) })),
    },
  };
  let m = execReportCache.get(db as object);
  if (!m) { m = new Map(); execReportCache.set(db as object, m); }
  m.set(period, { at: Date.now(), data: out });
  return out;
}

export function executiveReportToCsv(d: ExecutiveReportData): string {
  type CsvCell = string | number | null | undefined;
  const rs: CsvCell[][] = [
    ['Section', 'Metric / Service', 'Orders / Count', 'Delivered', 'Pending', 'Revenue INR', 'Revenue USD', 'EN PDFs', 'HI PDFs', 'Both PDFs', 'Avg Turnaround (min)'],
    ['Summary', `Period (${d.period === 'all' ? 'All time' : `Last ${d.period} days`})`, d.orders.total, d.orders.delivered, d.orders.pending, (d.orders.revenueInrPaise / 100).toFixed(2), (d.orders.revenueUsdCents / 100).toFixed(2), d.orders.withEnPdf, d.orders.withHiPdf, d.orders.withBothPdfs, d.orders.avgTurnaroundMin ?? ''],
    ['Notifications', 'Email sent OK', d.notifications.emailOk, '', '', '', '', '', '', '', ''],
    ['Notifications', 'SMS sent OK', d.notifications.smsOk, '', '', '', '', '', '', '', ''],
    ['Notifications', 'Client Telegram OK', d.notifications.telegramClientOk, '', '', '', '', '', '', '', ''],
    ['Notifications', 'Admin Telegram OK', d.notifications.telegramAdminOk, '', '', '', '', '', '', '', ''],
    ['Telegram', `Linked users (${d.telegram.linkedPct}%)`, d.telegram.linkedUsers, '', '', '', '', '', '', '', ''],
    ...d.byService.map((s) => [
      'Service',
      s.name,
      s.total,
      s.delivered,
      s.pending,
      (s.revenueInrPaise / 100).toFixed(2),
      (s.revenueUsdCents / 100).toFixed(2),
      s.enCount,
      s.hiCount,
      s.bothCount,
      s.avgTurnaroundMin ?? '',
    ]),
    ...d.reports.byModule.map((m) => ['Report module', m.label, m.count, '', '', '', '', '', '', '', '']),
    ...d.reports.byLanguage.map((l) => ['Report language', l.label, l.count, '', '', '', '', '', '', '', '']),
    ...d.leads.bySource.map((s) => ['Lead source', s.label, s.count, '', '', '', '', '', '', '', '']),
  ];
  return toCsv(rs[0] as string[], rs.slice(1));
}

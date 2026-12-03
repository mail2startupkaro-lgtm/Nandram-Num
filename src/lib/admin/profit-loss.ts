/**
 * Admin Profit & Loss (Income, Expenses & Net Profit) ledger and reporting engine.
 *
 * Income combines:
 *   1. Automatic Online Client Payments (`payments` table where status = 'paid')
 *   2. Admin Self-Generated Reports for Clients (`admin_report` ledger entries, recorded from Report Studio or manually)
 *   3. Direct / Offline Client Payments & Other Income (`client_payment` / `other_income` ledger entries)
 *
 * Expenses combine:
 *   1. Ads Spend (`ads` — Meta Ads sync or manual Meta/Google/Social Ads entries)
 *   2. Other Operating Charges (`operating` — Hosting, AI, SMS, Software, Staff, Rent, Misc)
 *   3. Gateway & Bank Charges (`gateway_fee`) & Affiliate Payouts (`affiliate_payout`)
 */
import { randomUUID } from 'node:crypto';
import { sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, type Db } from '@/lib/db/client';
import type { Currency } from '@/lib/billing/currency';
import { getSetting } from './settings';
import { metaAdsReport } from '@/lib/analytics/meta-ads';
import type { Range } from './finance';

export const INCOME_CATEGORIES = ['admin_report', 'client_payment', 'other_income'] as const;
export const EXPENSE_CATEGORIES = ['ads', 'operating', 'gateway_fee', 'affiliate_payout'] as const;
export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES] as const;

export type EntryType = 'income' | 'expense';
export type LedgerCategory = (typeof ALL_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<string, string> = {
  online_payment: 'Client Payment (Online Checkout)',
  client_payment: 'Client Payment (Direct UPI / Bank / Cash)',
  admin_report: 'Admin Report Self-Generated for Client',
  other_income: 'Other Consultation / Income',
  ads: 'Ads Spend (Meta / Google / Social)',
  operating: 'Operating Charges (Server, AI, SMS, Office, Misc)',
  gateway_fee: 'Payment Gateway & Bank Charges',
  affiliate_payout: 'Affiliate / Referral Payout',
};

export interface FinanceEntry {
  id: string;
  entryType: EntryType;
  category: LedgerCategory;
  title: string;
  amountPaise: number;
  currency: Currency;
  entryDate: string; // YYYY-MM-DD (IST)
  paymentMode: string;
  clientName: string | null;
  reportType: string | null;
  notes: string | null;
  source: string;
  createdAt: string;
}

export const CreateFinanceEntrySchema = z.object({
  entryType: z.enum(['income', 'expense']),
  category: z.enum(ALL_CATEGORIES),
  title: z.string().trim().min(2, 'Enter a short description').max(160),
  amountPaise: z.number().int().min(100, 'Amount must be at least ₹1 / $1').max(500_000_000),
  currency: z.enum(['INR', 'USD']).default('INR'),
  entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date'),
  paymentMode: z.string().trim().max(32).default('upi'),
  clientName: z.string().trim().max(120).optional().nullable(),
  reportType: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  source: z.enum(['manual', 'studio', 'meta_sync']).default('manual'),
}).refine(
  (v) => (v.entryType === 'income'
    ? (INCOME_CATEGORIES as readonly string[]).includes(v.category)
    : (EXPENSE_CATEGORIES as readonly string[]).includes(v.category)),
  { message: 'Category does not match entry type' },
);

export const UpdateFinanceEntrySchema = z.object({
  id: z.string().min(1).max(64),
  category: z.enum(ALL_CATEGORIES).optional(),
  title: z.string().trim().min(2).max(160).optional(),
  amountPaise: z.number().int().min(100).max(500_000_000).optional(),
  entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  paymentMode: z.string().trim().max(32).optional(),
  clientName: z.string().trim().max(120).optional().nullable(),
  reportType: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

const ensured = new WeakSet<object>();

export async function ensureFinanceTables(db: Db = getDb()) {
  if (ensured.has(db as object)) return;
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS finance_entries (
      id text PRIMARY KEY NOT NULL,
      entry_type varchar(16) NOT NULL,
      category varchar(40) NOT NULL,
      title text NOT NULL,
      amount_paise integer NOT NULL,
      currency varchar(8) DEFAULT 'INR' NOT NULL,
      entry_date varchar(10) NOT NULL,
      payment_mode varchar(32) DEFAULT 'upi' NOT NULL,
      client_name text,
      report_type text,
      notes text,
      source varchar(24) DEFAULT 'manual' NOT NULL,
      created_by text,
      created_at timestamp with time zone DEFAULT now() NOT NULL,
      updated_at timestamp with time zone DEFAULT now() NOT NULL
    )
  `);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS finance_entries_cur_date_idx ON finance_entries (currency, entry_date)`);
  await db.execute(sql`CREATE INDEX IF NOT EXISTS finance_entries_type_date_idx ON finance_entries (entry_type, entry_date)`);
  ensured.add(db as object);
}

const rows = async <T,>(db: Db, q: SQL) => (await db.execute(q)).rows as T[];
const num = (v: unknown) => Number(v ?? 0);
const IST_MS = 5.5 * 3600_000;
const isoIST = (d: Date) => new Date(d.getTime() + IST_MS).toISOString().slice(0, 10);

export async function addFinanceEntry(input: z.infer<typeof CreateFinanceEntrySchema>, userId: string | null = null, db: Db = getDb()): Promise<FinanceEntry> {
  await ensureFinanceTables(db);
  const id = randomUUID();
  const [row] = await rows<Record<string, unknown>>(db, sql`
    INSERT INTO finance_entries (id, entry_type, category, title, amount_paise, currency, entry_date, payment_mode, client_name, report_type, notes, source, created_by)
    VALUES (
      ${id}, ${input.entryType}, ${input.category}, ${input.title}, ${input.amountPaise},
      ${input.currency}, ${input.entryDate}, ${input.paymentMode || 'upi'},
      ${input.clientName ?? null}, ${input.reportType ?? null}, ${input.notes ?? null},
      ${input.source}, ${userId}
    )
    RETURNING id, entry_type "entryType", category, title, amount_paise "amountPaise", currency, entry_date "entryDate",
      payment_mode "paymentMode", client_name "clientName", report_type "reportType", notes, source, created_at "createdAt"
  `);
  return { ...row, createdAt: new Date(row.createdAt as string).toISOString() } as FinanceEntry;
}

export async function updateFinanceEntry(patch: z.infer<typeof UpdateFinanceEntrySchema>, db: Db = getDb()): Promise<FinanceEntry | null> {
  await ensureFinanceTables(db);
  const existing = (await rows<Record<string, unknown>>(db, sql`SELECT * FROM finance_entries WHERE id = ${patch.id} LIMIT 1`))[0];
  if (!existing) return null;
  const entryType = existing.entry_type as EntryType;
  const nextCat = patch.category ?? (existing.category as LedgerCategory);
  const allowedCats = entryType === 'income' ? (INCOME_CATEGORIES as readonly string[]) : (EXPENSE_CATEGORIES as readonly string[]);
  if (!allowedCats.includes(nextCat)) throw new Error('CATEGORY_TYPE_MISMATCH');

  const [row] = await rows<Record<string, unknown>>(db, sql`
    UPDATE finance_entries SET
      category = ${nextCat},
      title = ${patch.title ?? String(existing.title)},
      amount_paise = ${patch.amountPaise ?? Number(existing.amount_paise)},
      entry_date = ${patch.entryDate ?? String(existing.entry_date)},
      payment_mode = ${patch.paymentMode ?? String(existing.payment_mode)},
      client_name = ${patch.clientName !== undefined ? patch.clientName : (existing.client_name as string | null)},
      report_type = ${patch.reportType !== undefined ? patch.reportType : (existing.report_type as string | null)},
      notes = ${patch.notes !== undefined ? patch.notes : (existing.notes as string | null)},
      updated_at = now()
    WHERE id = ${patch.id}
    RETURNING id, entry_type "entryType", category, title, amount_paise "amountPaise", currency, entry_date "entryDate",
      payment_mode "paymentMode", client_name "clientName", report_type "reportType", notes, source, created_at "createdAt"
  `);
  return row ? ({ ...row, createdAt: new Date(row.createdAt as string).toISOString() } as FinanceEntry) : null;
}

export async function deleteFinanceEntry(id: string, db: Db = getDb()): Promise<boolean> {
  await ensureFinanceTables(db);
  const res = await rows<{ id: string }>(db, sql`DELETE FROM finance_entries WHERE id = ${id} RETURNING id`);
  return res.length > 0;
}

/** Syncs Meta Ads spend for a date range into `finance_entries` without duplicating identical sync keys. */
export async function syncMetaAdsExpense(from: string, to: string, userId: string | null = null, db: Db = getDb()): Promise<{ synced: boolean; amountPaise: number; source: string; entry?: FinanceEntry }> {
  await ensureFinanceTables(db);
  const rep = await metaAdsReport(from, to, db);
  const spendInr = Number(rep.kpis.spendInr ?? 0);
  const amountPaise = Math.round(spendInr * 100);
  if (amountPaise < 100) {
    return { synced: false, amountPaise: 0, source: rep.kpis.spendSource ?? 'none' };
  }
  const syncKey = `meta-sync:${from}:${to}`;
  const existing = (await rows<{ id: string }>(db, sql`SELECT id FROM finance_entries WHERE source = 'meta_sync' AND notes = ${syncKey} LIMIT 1`))[0];
  const title = `Meta Ads Spend (${from} to ${to})`;
  if (existing) {
    const updated = await updateFinanceEntry({ id: existing.id, amountPaise, entryDate: to, title }, db);
    return { synced: true, amountPaise, source: rep.kpis.spendSource, entry: updated ?? undefined };
  }
  const created = await addFinanceEntry({
    entryType: 'expense',
    category: 'ads',
    title,
    amountPaise,
    currency: 'INR',
    entryDate: to,
    paymentMode: 'card',
    clientName: 'Meta Ads Manager',
    reportType: rep.kpis.spendSource === 'meta_api' ? 'Meta Marketing API' : 'Meta Manual Spend',
    notes: syncKey,
    source: 'meta_sync',
  }, userId, db);
  return { synced: true, amountPaise, source: rep.kpis.spendSource, entry: created };
}

export interface PnlSeriesPoint {
  key: string;
  onlineIncome: number;
  adminReportIncome: number;
  directClientIncome: number;
  otherIncome: number;
  totalIncome: number;
  adsExpense: number;
  operatingExpense: number;
  otherExpense: number;
  totalExpense: number;
  netProfit: number;
  cumulativeProfit: number;
}

export interface PnlBreakdownRow {
  category: string;
  label: string;
  count: number;
  amountPaise: number;
  sharePct: number;
}

export interface ProfitLossData {
  range: { from: string; to: string; days: number; bucket: 'day' | 'month'; currency: Currency };
  totals: {
    onlineIncome: number;
    onlineOrders: number;
    onlineGst: number;
    adminReportIncome: number;
    adminReportCount: number;
    directClientIncome: number;
    directClientCount: number;
    otherIncome: number;
    clientPaymentIncome: number;
    totalIncome: number;
    adsExpense: number;
    operatingExpense: number;
    gatewayExpense: number;
    affiliateExpense: number;
    totalExpense: number;
    netProfit: number;
    profitMarginPct: number | null;
    roas: number | null;
    avgDailyIncome: number;
    avgDailyExpense: number;
    avgDailyProfit: number;
  };
  previous: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    incomeChangePct: number | null;
    expenseChangePct: number | null;
    profitChangePct: number | null;
  };
  series: PnlSeriesPoint[];
  incomeBreakdown: PnlBreakdownRow[];
  expenseBreakdown: PnlBreakdownRow[];
  entries: FinanceEntry[];
  metaAdsHint: { spendPaise: number; source: 'meta_api' | 'manual' | 'none'; alreadySynced: boolean };
}

export function computeProfitLossSummary(args: {
  range: Range;
  bucket: 'day' | 'month';
  prevRange: { from: string; to: string };
  onlineCur: { gross: number; orders: number; gst: number };
  onlinePrevGross: number;
  onlineSeries: { key: string; gross: number }[];
  entriesCur: FinanceEntry[];
  prevEntryTotals: { income: number; expense: number };
  metaAdsHint: { spendPaise: number; source: 'meta_api' | 'manual' | 'none'; alreadySynced: boolean };
}): ProfitLossData {
  const { range, bucket, onlineCur, onlinePrevGross, onlineSeries, entriesCur, prevEntryTotals, metaAdsHint } = args;

  let adminReportIncome = 0, adminReportCount = 0;
  let directClientIncome = 0, directClientCount = 0;
  let otherIncome = 0, otherIncomeCount = 0;
  let adsExpense = 0, adsCount = 0;
  let operatingExpense = 0, operatingCount = 0;
  let gatewayExpense = 0, gatewayCount = 0;
  let affiliateExpense = 0, affiliateCount = 0;

  const bucketMap = new Map<string, Omit<PnlSeriesPoint, 'cumulativeProfit'>>();
  const ensureBucket = (key: string) => {
    let b = bucketMap.get(key);
    if (!b) {
      b = {
        key,
        onlineIncome: 0,
        adminReportIncome: 0,
        directClientIncome: 0,
        otherIncome: 0,
        totalIncome: 0,
        adsExpense: 0,
        operatingExpense: 0,
        otherExpense: 0,
        totalExpense: 0,
        netProfit: 0,
      };
      bucketMap.set(key, b);
    }
    return b;
  };
  const keyOf = (dateStr: string) => (bucket === 'month' ? dateStr.slice(0, 7) : dateStr);

  for (const x of onlineSeries) {
    const b = ensureBucket(x.key);
    b.onlineIncome += x.gross;
  }

  for (const e of entriesCur) {
    const b = ensureBucket(keyOf(e.entryDate));
    if (e.entryType === 'income') {
      if (e.category === 'admin_report') {
        adminReportIncome += e.amountPaise; adminReportCount++;
        b.adminReportIncome += e.amountPaise;
      } else if (e.category === 'client_payment') {
        directClientIncome += e.amountPaise; directClientCount++;
        b.directClientIncome += e.amountPaise;
      } else {
        otherIncome += e.amountPaise; otherIncomeCount++;
        b.otherIncome += e.amountPaise;
      }
    } else {
      if (e.category === 'ads') {
        adsExpense += e.amountPaise; adsCount++;
        b.adsExpense += e.amountPaise;
      } else if (e.category === 'operating') {
        operatingExpense += e.amountPaise; operatingCount++;
        b.operatingExpense += e.amountPaise;
      } else if (e.category === 'gateway_fee') {
        gatewayExpense += e.amountPaise; gatewayCount++;
        b.otherExpense += e.amountPaise;
      } else {
        affiliateExpense += e.amountPaise; affiliateCount++;
        b.otherExpense += e.amountPaise;
      }
    }
  }

  const clientPaymentIncome = onlineCur.gross + directClientIncome;
  const totalIncome = onlineCur.gross + adminReportIncome + directClientIncome + otherIncome;
  const totalExpense = adsExpense + operatingExpense + gatewayExpense + affiliateExpense;
  const netProfit = totalIncome - totalExpense;
  const profitMarginPct = totalIncome > 0 ? Math.round((netProfit / totalIncome) * 1000) / 10 : null;
  const roas = adsExpense > 0 ? Math.round((totalIncome / adsExpense) * 100) / 100 : null;

  const prevTotalIncome = onlinePrevGross + prevEntryTotals.income;
  const prevTotalExpense = prevEntryTotals.expense;
  const prevNetProfit = prevTotalIncome - prevTotalExpense;
  const delta = (a: number, b: number) => (b !== 0 ? Math.round(((a - b) / Math.abs(b)) * 1000) / 10 : null);

  let cum = 0;
  const series: PnlSeriesPoint[] = [...bucketMap.values()]
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((b) => {
      const totalInc = b.onlineIncome + b.adminReportIncome + b.directClientIncome + b.otherIncome;
      const totalExp = b.adsExpense + b.operatingExpense + b.otherExpense;
      const net = totalInc - totalExp;
      cum += net;
      return { ...b, totalIncome: totalInc, totalExpense: totalExp, netProfit: net, cumulativeProfit: cum };
    });

  const share = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 1000) / 10 : 0);

  const incomeBreakdown: PnlBreakdownRow[] = [
    { category: 'online_payment', label: CATEGORY_LABELS.online_payment, count: onlineCur.orders, amountPaise: onlineCur.gross, sharePct: share(onlineCur.gross, totalIncome) },
    { category: 'admin_report', label: CATEGORY_LABELS.admin_report, count: adminReportCount, amountPaise: adminReportIncome, sharePct: share(adminReportIncome, totalIncome) },
    { category: 'client_payment', label: CATEGORY_LABELS.client_payment, count: directClientCount, amountPaise: directClientIncome, sharePct: share(directClientIncome, totalIncome) },
    { category: 'other_income', label: CATEGORY_LABELS.other_income, count: otherIncomeCount, amountPaise: otherIncome, sharePct: share(otherIncome, totalIncome) },
  ].filter((x) => x.amountPaise > 0 || x.category === 'online_payment' || x.category === 'admin_report');

  const expenseBreakdown: PnlBreakdownRow[] = [
    { category: 'ads', label: CATEGORY_LABELS.ads, count: adsCount, amountPaise: adsExpense, sharePct: share(adsExpense, totalExpense) },
    { category: 'operating', label: CATEGORY_LABELS.operating, count: operatingCount, amountPaise: operatingExpense, sharePct: share(operatingExpense, totalExpense) },
    { category: 'gateway_fee', label: CATEGORY_LABELS.gateway_fee, count: gatewayCount, amountPaise: gatewayExpense, sharePct: share(gatewayExpense, totalExpense) },
    { category: 'affiliate_payout', label: CATEGORY_LABELS.affiliate_payout, count: affiliateCount, amountPaise: affiliateExpense, sharePct: share(affiliateExpense, totalExpense) },
  ].filter((x) => x.amountPaise > 0 || x.category === 'ads' || x.category === 'operating');

  const days = Math.max(1, range.days);
  return {
    range: { from: range.from, to: range.to, days: range.days, bucket, currency: range.currency },
    totals: {
      onlineIncome: onlineCur.gross,
      onlineOrders: onlineCur.orders,
      onlineGst: onlineCur.gst,
      adminReportIncome,
      adminReportCount,
      directClientIncome,
      directClientCount,
      otherIncome,
      clientPaymentIncome,
      totalIncome,
      adsExpense,
      operatingExpense,
      gatewayExpense,
      affiliateExpense,
      totalExpense,
      netProfit,
      profitMarginPct,
      roas,
      avgDailyIncome: Math.round(totalIncome / days),
      avgDailyExpense: Math.round(totalExpense / days),
      avgDailyProfit: Math.round(netProfit / days),
    },
    previous: {
      totalIncome: prevTotalIncome,
      totalExpense: prevTotalExpense,
      netProfit: prevNetProfit,
      incomeChangePct: delta(totalIncome, prevTotalIncome),
      expenseChangePct: delta(totalExpense, prevTotalExpense),
      profitChangePct: delta(netProfit, prevNetProfit),
    },
    series,
    incomeBreakdown,
    expenseBreakdown,
    entries: entriesCur,
    metaAdsHint,
  };
}

export async function profitLossReport(r: Range, db: Db = getDb(), fetchImpl: typeof fetch = fetch): Promise<ProfitLossData> {
  await ensureFinanceTables(db);
  const span = r.end.getTime() - r.start.getTime();
  const prevStart = new Date(r.start.getTime() - span);
  const prevFrom = isoIST(prevStart);
  const prevTo = isoIST(new Date(r.start.getTime() - 1));
  const bucket: 'day' | 'month' = r.days > 62 ? 'month' : 'day';
  const fmt = bucket === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD';

  const [onlineCurRows, onlinePrevRows, onlineSeriesRows, entryRows, prevEntryRows, metaAdsSettings] = await Promise.all([
    rows<{ orders: number; gross: string; gst: string }>(db, sql`
      SELECT count(*)::int orders, coalesce(sum(amount_paise),0)::bigint gross,
        coalesce(sum(cgst_paise + sgst_paise + igst_paise),0)::bigint gst
      FROM payments WHERE currency = ${r.currency} AND status = 'paid' AND paid_at >= ${r.start} AND paid_at < ${r.end}
    `),
    rows<{ gross: string }>(db, sql`
      SELECT coalesce(sum(amount_paise),0)::bigint gross
      FROM payments WHERE currency = ${r.currency} AND status = 'paid' AND paid_at >= ${prevStart} AND paid_at < ${r.start}
    `),
    rows<{ key: string; gross: string }>(db, sql`
      SELECT to_char(date_trunc(${bucket}, paid_at AT TIME ZONE 'Asia/Kolkata'), ${fmt}) key, sum(amount_paise)::bigint gross
      FROM payments WHERE currency = ${r.currency} AND status = 'paid' AND paid_at >= ${r.start} AND paid_at < ${r.end}
      GROUP BY 1 ORDER BY 1
    `),
    rows<Record<string, unknown>>(db, sql`
      SELECT id, entry_type "entryType", category, title, amount_paise "amountPaise", currency, entry_date "entryDate",
        payment_mode "paymentMode", client_name "clientName", report_type "reportType", notes, source, created_at "createdAt"
      FROM finance_entries
      WHERE currency = ${r.currency} AND entry_date >= ${r.from} AND entry_date <= ${r.to}
      ORDER BY entry_date DESC, created_at DESC
    `),
    rows<{ entryType: string; total: string }>(db, sql`
      SELECT entry_type "entryType", coalesce(sum(amount_paise),0)::bigint total
      FROM finance_entries
      WHERE currency = ${r.currency} AND entry_date >= ${prevFrom} AND entry_date <= ${prevTo}
      GROUP BY 1
    `),
    getSetting('metaAds', db).catch(() => null),
  ]);

  const entriesCur: FinanceEntry[] = entryRows.map((x) => ({
    id: String(x.id),
    entryType: x.entryType as EntryType,
    category: x.category as LedgerCategory,
    title: String(x.title),
    amountPaise: num(x.amountPaise),
    currency: x.currency as Currency,
    entryDate: String(x.entryDate),
    paymentMode: String(x.paymentMode),
    clientName: x.clientName ? String(x.clientName) : null,
    reportType: x.reportType ? String(x.reportType) : null,
    notes: x.notes ? String(x.notes) : null,
    source: String(x.source),
    createdAt: new Date(x.createdAt as string).toISOString(),
  }));

  let metaHint: { spendPaise: number; source: 'meta_api' | 'manual' | 'none'; alreadySynced: boolean } = {
    spendPaise: 0,
    source: 'none',
    alreadySynced: entriesCur.some((e) => e.source === 'meta_sync' && e.notes === `meta-sync:${r.from}:${r.to}`),
  };

  if (r.currency === 'INR' && metaAdsSettings) {
    try {
      const m = await metaAdsReport(r.from, r.to, db, fetchImpl);
      metaHint = {
        spendPaise: Math.round(Number(m.kpis.spendInr ?? 0) * 100),
        source: m.kpis.spendSource ?? 'none',
        alreadySynced: metaHint.alreadySynced,
      };
    } catch {
      if (metaAdsSettings.manualSpendInr > 0) {
        metaHint = { spendPaise: Math.round(metaAdsSettings.manualSpendInr * 100), source: 'manual', alreadySynced: metaHint.alreadySynced };
      }
    }
  }

  const prevInc = num(prevEntryRows.find((x) => x.entryType === 'income')?.total);
  const prevExp = num(prevEntryRows.find((x) => x.entryType === 'expense')?.total);

  return computeProfitLossSummary({
    range: r,
    bucket,
    prevRange: { from: prevFrom, to: prevTo },
    onlineCur: {
      orders: num(onlineCurRows[0]?.orders),
      gross: num(onlineCurRows[0]?.gross),
      gst: num(onlineCurRows[0]?.gst),
    },
    onlinePrevGross: num(onlinePrevRows[0]?.gross),
    onlineSeries: onlineSeriesRows.map((x) => ({ key: x.key, gross: num(x.gross) })),
    entriesCur,
    prevEntryTotals: { income: prevInc, expense: prevExp },
    metaAdsHint: metaHint,
  });
}

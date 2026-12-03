/**
 * Admin Profit & Loss (Income, Expenses & Net Profit Report) API.
 *   GET  /api/admin/profit-loss?from=YYYY-MM-DD&to=YYYY-MM-DD&currency=INR|USD[&format=csv]
 *   POST /api/admin/profit-loss { action: 'add' | 'sync-meta-ads', ... }
 *   PATCH /api/admin/profit-loss { id, ... }
 *   DELETE /api/admin/profit-loss?id=...
 */
import { z } from 'zod';
import { parseRange, rupees, toCsv } from '@/lib/admin/finance';
import {
  addFinanceEntry, CATEGORY_LABELS, CreateFinanceEntrySchema, deleteFinanceEntry,
  profitLossReport, syncMetaAdsExpense, updateFinanceEntry, UpdateFinanceEntrySchema,
} from '@/lib/admin/profit-loss';
import { withAdmin } from '@/lib/server/admin';
import { json, NO_STORE, readJson } from '@/lib/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const csv = (body: string, name: string) => new Response(body, {
  headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${name}"`, ...NO_STORE },
});

export const GET = withAdmin(async (req) => {
  const sp = new URL(req.url).searchParams;
  const r = parseRange(sp);
  const data = await profitLossReport(r);
  if (sp.get('format') !== 'csv') return json(data);

  const cur = r.currency === 'USD' ? '$' : '₹';
  const rows: (string | number | null)[][] = [
    ['Summary', `${r.from} to ${r.to}`, '', '', '', ''],
    ['Summary', 'Total Income', cur, rupees(data.totals.totalIncome), '', ''],
    ['Summary', 'Online Client Payments', cur, rupees(data.totals.onlineIncome), `${data.totals.onlineOrders} orders`, ''],
    ['Summary', 'Admin Reports Self-Generated', cur, rupees(data.totals.adminReportIncome), `${data.totals.adminReportCount} report(s)`, ''],
    ['Summary', 'Direct Client Payments', cur, rupees(data.totals.directClientIncome), `${data.totals.directClientCount} entry(ies)`, ''],
    ['Summary', 'Total Expenses', cur, rupees(data.totals.totalExpense), '', ''],
    ['Summary', 'Ads Spend', cur, rupees(data.totals.adsExpense), '', ''],
    ['Summary', 'Operating Charges', cur, rupees(data.totals.operatingExpense), '', ''],
    ['Summary', 'Net Profit', cur, rupees(data.totals.netProfit), data.totals.profitMarginPct !== null ? `${data.totals.profitMarginPct}% margin` : '', ''],
    ...data.series.map((p) => ['Period', p.key, cur, rupees(p.totalIncome), rupees(p.totalExpense), rupees(p.netProfit)]),
    ...data.entries.map((e) => [
      e.entryType === 'income' ? 'Income Entry' : 'Expense Entry',
      e.entryDate,
      CATEGORY_LABELS[e.category] ?? e.category,
      rupees(e.amountPaise),
      e.title,
      [e.clientName, e.reportType, e.paymentMode, e.notes].filter(Boolean).join(' · '),
    ]),
  ];

  return csv(
    toCsv(['Section', 'Label / Date', 'Category / Currency', `Amount / Income (${cur})`, `Expense / Detail (${cur})`, `Net Profit / Notes (${cur})`], rows),
    `income_profit_loss_${r.from}_to_${r.to}_${r.currency}.csv`,
  );
});

const SyncMetaSchema = z.object({
  action: z.literal('sync-meta-ads'),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const POST = withAdmin(async (req, user) => {
  const raw = await readJson<Record<string, unknown>>(req, 20_000);
  if (raw?.action === 'sync-meta-ads') {
    const body = SyncMetaSchema.parse(raw);
    return json(await syncMetaAdsExpense(body.from, body.to, user.id));
  }
  const entry = await addFinanceEntry(CreateFinanceEntrySchema.parse(raw), user.id);
  return json({ ok: true, entry }, 201);
});

export const PATCH = withAdmin(async (req) => {
  const patch = UpdateFinanceEntrySchema.parse(await readJson(req, 20_000));
  const entry = await updateFinanceEntry(patch);
  if (!entry) return json({ error: 'NOT_FOUND' }, 404);
  return json({ ok: true, entry });
});

export const DELETE = withAdmin(async (req) => {
  const sp = new URL(req.url).searchParams;
  const id = sp.get('id') || (await readJson<{ id?: string }>(req).catch(() => null))?.id;
  if (!id) return json({ error: 'ID_REQUIRED' }, 400);
  const ok = await deleteFinanceEntry(id);
  return ok ? json({ ok: true }) : json({ error: 'NOT_FOUND' }, 404);
});

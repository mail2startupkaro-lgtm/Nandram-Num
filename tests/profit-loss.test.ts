import { describe, expect, it } from 'vitest';
import { computeProfitLossSummary, CreateFinanceEntrySchema, type FinanceEntry } from '@/lib/admin/profit-loss';

describe('Admin Income, Expenses & Net Profit Report (P&L)', () => {
  it('validates income & expense category alignment cleanly', () => {
    expect(CreateFinanceEntrySchema.safeParse({
      entryType: 'income',
      category: 'admin_report',
      title: 'Complete Life Report – Ramesh',
      amountPaise: 99_900,
      currency: 'INR',
      entryDate: '2026-12-03',
    }).success).toBe(true);

    expect(CreateFinanceEntrySchema.safeParse({
      entryType: 'expense',
      category: 'ads',
      title: 'Meta Ads Spend',
      amountPaise: 1_50_000,
      currency: 'INR',
      entryDate: '2026-12-03',
    }).success).toBe(true);

    // Mismatched category vs entryType must fail
    expect(CreateFinanceEntrySchema.safeParse({
      entryType: 'income',
      category: 'ads',
      title: 'Invalid',
      amountPaise: 1000,
      entryDate: '2026-12-03',
    }).success).toBe(false);
  });

  it('calculates total income, ads + operating expenses, net profit, margin, ROAS & cumulative curve', () => {
    const start = new Date('2026-12-01T00:00:00+05:30');
    const end = new Date('2026-12-04T00:00:00+05:30');
    const entries: FinanceEntry[] = [
      {
        id: 'e1',
        entryType: 'income',
        category: 'admin_report',
        title: 'Report Studio – Sunita',
        amountPaise: 1_50_000,
        currency: 'INR',
        entryDate: '2026-12-01',
        paymentMode: 'upi',
        clientName: 'Sunita',
        reportType: 'Complete Life Report',
        notes: null,
        source: 'studio',
        createdAt: '2026-12-01T10:00:00Z',
      },
      {
        id: 'e2',
        entryType: 'income',
        category: 'client_payment',
        title: 'Direct UPI Consultation – Amit',
        amountPaise: 50_000,
        currency: 'INR',
        entryDate: '2026-12-02',
        paymentMode: 'upi',
        clientName: 'Amit',
        reportType: null,
        notes: null,
        source: 'manual',
        createdAt: '2026-12-02T11:00:00Z',
      },
      {
        id: 'e3',
        entryType: 'expense',
        category: 'ads',
        title: 'Meta Ads Dec 1–2',
        amountPaise: 1_00_000,
        currency: 'INR',
        entryDate: '2026-12-02',
        paymentMode: 'card',
        clientName: 'Meta',
        reportType: null,
        notes: null,
        source: 'meta_sync',
        createdAt: '2026-12-02T18:00:00Z',
      },
      {
        id: 'e4',
        entryType: 'expense',
        category: 'operating',
        title: 'Hosting + AI API + SMS',
        amountPaise: 50_000,
        currency: 'INR',
        entryDate: '2026-12-03',
        paymentMode: 'bank',
        clientName: 'Vercel',
        reportType: null,
        notes: null,
        source: 'manual',
        createdAt: '2026-12-03T09:00:00Z',
      },
    ];

    const out = computeProfitLossSummary({
      range: { from: '2026-12-01', to: '2026-12-03', start, end, days: 3, currency: 'INR' },
      bucket: 'day',
      prevRange: { from: '2026-11-28', to: '2026-11-30' },
      onlineCur: { gross: 2_00_000, orders: 2, gst: 30_508 },
      onlinePrevGross: 1_50_000,
      onlineSeries: [
        { key: '2026-12-01', gross: 1_00_000 },
        { key: '2026-12-03', gross: 1_00_000 },
      ],
      entriesCur: entries,
      prevEntryTotals: { income: 50_000, expense: 1_00_000 },
      metaAdsHint: { spendPaise: 1_00_000, source: 'meta_api', alreadySynced: true },
    });

    // Total income = 2000 online + 1500 admin report + 500 direct client = 4000 (400_000 paise)
    expect(out.totals.onlineIncome).toBe(2_00_000);
    expect(out.totals.adminReportIncome).toBe(1_50_000);
    expect(out.totals.directClientIncome).toBe(50_000);
    expect(out.totals.clientPaymentIncome).toBe(2_50_000);
    expect(out.totals.totalIncome).toBe(4_00_000);

    // Total expenses = 1000 ads + 500 operating = 1500 (150_000 paise)
    expect(out.totals.adsExpense).toBe(1_00_000);
    expect(out.totals.operatingExpense).toBe(50_000);
    expect(out.totals.totalExpense).toBe(1_50_000);

    // Net profit = 4000 - 1500 = 2500 (250_000 paise) -> margin 62.5%, ROAS 4.0
    expect(out.totals.netProfit).toBe(2_50_000);
    expect(out.totals.profitMarginPct).toBe(62.5);
    expect(out.totals.roas).toBe(4);

    // Previous net profit = (1500 + 500) - 1000 = 1000 -> +150%
    expect(out.previous.netProfit).toBe(1_00_000);
    expect(out.previous.profitChangePct).toBe(150);

    // Time series cumulative profit:
    // Dec 1: (1000+1500)-0 = +2500 (cum 2500)
    // Dec 2: 500-1000 = -500 (cum 2000)
    // Dec 3: 1000-500 = +500 (cum 2500)
    expect(out.series.map((s) => s.netProfit)).toEqual([2_50_000, -50_000, 50_000]);
    expect(out.series.map((s) => s.cumulativeProfit)).toEqual([2_50_000, 2_00_000, 2_50_000]);
  });
});

import { describe, expect, it } from 'vitest';
import {
  executiveReportToCsv,
  parseExecutivePeriod,
  summarizeNotifyLogs,
  type ExecutiveReportData,
} from '@/lib/admin/executive-report';

describe('executive report helpers', () => {
  it('normalizes period params safely', () => {
    expect(parseExecutivePeriod('7')).toBe('7');
    expect(parseExecutivePeriod('90')).toBe('90');
    expect(parseExecutivePeriod('all')).toBe('all');
    expect(parseExecutivePeriod('invalid')).toBe('30');
    expect(parseExecutivePeriod(null)).toBe('30');
  });

  it('summarizes email, sms, client telegram and admin telegram notification logs', () => {
    const counts = summarizeNotifyLogs([
      null,
      'not-json',
      JSON.stringify({
        email: { ok: true, to: 'a@b.com' },
        sms: { ok: false, skipped: 'intl' },
        telegram: { ok: true, to: '@user1' },
        adminTelegram: { ok: true, to: '999' },
      }),
      JSON.stringify({
        email: { ok: true },
        sms: { ok: true },
        telegram: { ok: false, skipped: 'not linked' },
      }),
    ]);

    expect(counts).toEqual({
      ordersNotified: 2,
      emailOk: 2,
      smsOk: 1,
      telegramClientOk: 1,
      telegramAdminOk: 1,
    });
  });

  it('exports valid CSV rows with service breakdowns and channel summary', () => {
    const sample: ExecutiveReportData = {
      period: '30',
      generatedAt: '2026-12-02T00:00:00.000Z',
      slaMinutes: 180,
      orders: {
        total: 10,
        delivered: 8,
        pending: 2,
        cancelled: 0,
        onHold: 1,
        overdue: 0,
        failedDelivery: 0,
        deliveredByAdmin: 5,
        deliveredByAuto: 3,
        revenueInrPaise: 475000,
        revenueUsdCents: 2900,
        withEnPdf: 8,
        withHiPdf: 7,
        withBothPdfs: 7,
        avgTurnaroundMin: 82,
        slaOnTimePct: 100,
        slaOnTimeCount: 8,
      },
      notifications: { ordersNotified: 8, emailOk: 8, smsOk: 6, telegramClientOk: 4, telegramAdminOk: 8 },
      telegram: { linkedUsers: 12, totalUsers: 50, linkedPct: 24 },
      byService: [
        {
          code: 'SVC_PERSONAL_REPORT',
          name: 'Complete Life Report by Acharya Nandram',
          total: 6,
          delivered: 5,
          pending: 1,
          onHold: 0,
          revenueInrPaise: 285000,
          revenueUsdCents: 2900,
          enCount: 5,
          hiCount: 5,
          bothCount: 5,
          avgTurnaroundMin: 75,
          sharePct: 60,
        },
      ],
      reports: {
        total: 100,
        inPeriod: 35,
        byLanguage: [{ label: 'en', count: 25 }, { label: 'hi', count: 10 }],
        byTheme: [{ label: 'royal-gold-maroon', count: 35 }],
        byModule: [{ label: 'complete', count: 20 }],
      },
      leads: {
        total: 40,
        converted: 10,
        conversionPct: 25,
        bySource: [{ label: 'services-funnel', count: 24 }],
        topMoolank: [{ moolank: 5, count: 9 }],
      },
    };

    const csv = executiveReportToCsv(sample);
    expect(csv).toContain('Complete Life Report by Acharya Nandram');
    expect(csv).toContain('4750.00');
    expect(csv).toContain('Client Telegram OK,4');
  });
});

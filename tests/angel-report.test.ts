import { describe, expect, it } from 'vitest';
import { angelCoverRequest, angelReportHtml, buildAngelCompleteData, extractRecurringAngels } from '@/lib/angel/report';
import { DEFAULT_SERVICES } from '@/lib/billing/services';
import { canAutoGenerate, reportTitle } from '@/lib/service-delivery';
import { servicePageByCode, servicePageBySlug } from '@/lib/service-pages';

describe('Find Your Angel Number – Complete Report service', () => {
  it('registers SVC_ANGEL_NUMBER, /find-your-angel-number page, and auto-delivery capability', () => {
    const svc = DEFAULT_SERVICES.find((s) => s.code === 'SVC_ANGEL_NUMBER');
    expect(svc).toBeDefined();
    expect(svc!.priceConfirmed).toBe(true);

    const pageBySlug = servicePageBySlug('find-your-angel-number');
    const pageByCode = servicePageByCode('SVC_ANGEL_NUMBER');
    expect(pageBySlug?.serviceCode).toBe('SVC_ANGEL_NUMBER');
    expect(pageByCode?.slug).toBe('find-your-angel-number');

    expect(canAutoGenerate('SVC_ANGEL_NUMBER', { clientName: 'Riya Sharma', dob: '1992-08-14', gender: 'female' })).toBe(true);
    expect(reportTitle('SVC_ANGEL_NUMBER', 'en')).toContain('Find Your Angel Number');
  });

  it('extracts recurring angel numbers cleanly while skipping birth/calendar years', () => {
    const res = extractRecurringAngels('Born 1992, in 2026 I keep seeing 777, 1111 and 505.', '777');
    expect(res).toEqual(['777', '1111', '505', '111']);
  });

  it('generates Complete Report data and A4 print HTML in English & Hindi with Q&A', () => {
    const data = buildAngelCompleteData({
      name: 'Riya Sharma',
      dob: '1992-08-14',
      gender: 'female',
      questions: 'Why do I keep seeing 1111 and 808 everywhere?',
      asOf: '2026-12-03',
    });

    expect(data.personal).toHaveLength(4);
    expect(data.recurring.map((x) => x.n)).toEqual(expect.arrayContaining(['1111', '808']));

    const cover = angelCoverRequest(data, 'en', 'Acharya Nandram');
    expect(cover.facts.length).toBeGreaterThanOrEqual(3);

    const htmlEn = angelReportHtml(data, 'en', 'Acharya Nandram', null, [{ q: 'Why 1111?', a: 'Alignment guidance.' }]);
    expect(htmlEn).toContain('Find Your Angel Number – Complete Report');
    expect(htmlEn).toContain('Riya Sharma');
    expect(htmlEn).toContain('1111');
    expect(htmlEn).toContain('Your Questions Answered');

    const htmlHi = angelReportHtml(data, 'hi', 'आचार्य नंदराम', null, []);
    expect(htmlHi).toContain('फाइंड योर एंजेल नंबर – संपूर्ण रिपोर्ट');
    expect(htmlHi).not.toMatch(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/);
  });
});

import { buildExecutiveReport, executiveReportToCsv, parseExecutivePeriod } from '@/lib/admin/executive-report';
import { withAdmin } from '@/lib/server/admin';
import { json, NO_STORE } from '@/lib/server/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/executive-report?days=7|30|90|365|all[&format=csv] */
export const GET = withAdmin(async (req) => {
  const sp = new URL(req.url).searchParams;
  const period = parseExecutivePeriod(sp.get('days'));
  const report = await buildExecutiveReport(period);
  if (sp.get('format') === 'csv') {
    const csv = executiveReportToCsv(report);
    const tag = period === 'all' ? 'all_time' : `last_${period}d`;
    return new Response(csv, {
      headers: {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': `attachment; filename="service_operations_report_${tag}.csv"`,
        ...NO_STORE,
      },
    });
  }
  return json(report);
});

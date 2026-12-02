import { z } from 'zod';
import { getSetting, setSetting } from '@/lib/admin/settings';
import {
  applyAutomationDecision,
  META_AD_BLUEPRINTS,
  listRecentAutomationLogs,
  runMetaAutomationCycle,
} from '@/lib/analytics/meta-automation';
import { ensureMetaAutomationTables, listRecentCapiLogs, sendMetaCapiEvent } from '@/lib/analytics/meta-capi';
import { withAdmin } from '@/lib/server/admin';
import { clientIp, json, readJson } from '@/lib/server/http';
import { sql } from 'drizzle-orm';
import { getDb } from '@/lib/db/client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** GET /api/admin/meta-ads/automation – config, latest audit preview, CAPI logs, execution logs & ad blueprints. */
export const GET = withAdmin(async () => {
  const [config, capiLogs, automationLogs, audit] = await Promise.all([
    getSetting('metaAutomation'),
    listRecentCapiLogs(),
    listRecentAutomationLogs(),
    runMetaAutomationCycle({ dryRunOverride: true }).catch(() => null),
  ]);
  return json({
    config,
    capiLogs,
    automationLogs,
    audit,
    blueprints: META_AD_BLUEPRINTS,
  });
});

const ActionBody = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('save_config'),
    config: z.object({
      enabled: z.boolean(),
      dryRun: z.boolean(),
      maxCpaInr: z.number().min(50).max(100_000),
      minSpendBeforePauseInr: z.number().min(50).max(100_000),
      scaleMinRoas: z.number().min(1).max(20),
      scaleStepPct: z.number().min(5).max(100),
      maxDailyBudgetInr: z.number().min(100).max(500_000),
      minCtrPct: z.number().min(0.1).max(10),
      highCpcInr: z.number().min(1).max(500),
      testEventCode: z.string().trim().max(40),
    }),
  }),
  z.object({
    action: z.literal('run_rules'),
    dryRun: z.boolean().optional(),
  }),
  z.object({
    action: z.literal('apply_decision'),
    entityType: z.enum(['campaign', 'adset']),
    entityId: z.string().min(3).max(64),
    entityName: z.string().min(1).max(160),
    decisionAction: z.enum(['PAUSE', 'SCALE_UP']),
    recommendedBudgetInr: z.number().positive().max(500_000).nullable(),
    reason: z.string().max(400),
  }),
  z.object({
    action: z.literal('test_capi'),
    eventName: z.enum(['ViewContent', 'Lead', 'Purchase']).default('ViewContent'),
    testEventCode: z.string().trim().max(40).optional(),
  }),
]);

/** POST /api/admin/meta-ads/automation – run optimizer rules, apply live Graph changes, save rules, or test CAPI. */
export const POST = withAdmin(async (req) => {
  const b = ActionBody.parse(await readJson(req, 12_000));

  if (b.action === 'save_config') {
    await setSetting('metaAutomation', b.config);
    return json({ ok: true, config: b.config });
  }

  if (b.action === 'run_rules') {
    const out = await runMetaAutomationCycle({ dryRunOverride: b.dryRun });
    const automationLogs = await listRecentAutomationLogs();
    return json({ ok: true, ...out, automationLogs });
  }

  if (b.action === 'apply_decision') {
    const db = getDb();
    await ensureMetaAutomationTables(db);
    const metaAds = await getSetting('metaAds', db);
    const res = await applyAutomationDecision(metaAds, {
      entityId: b.entityId,
      action: b.decisionAction,
      recommendedBudgetInr: b.recommendedBudgetInr,
    });
    await db.execute(sql`
      INSERT INTO meta_automation_logs (mode, target_type, target_id, target_name, action, reason, applied, error)
      VALUES ('manual_apply', ${b.entityType}, ${b.entityId}, ${b.entityName}, ${b.decisionAction}, ${b.reason}, ${res.ok}, ${res.error ?? null})
    `).catch(() => {});
    return json({ ...res, automationLogs: await listRecentAutomationLogs(db) });
  }

  // test_capi
  const out = await sendMetaCapiEvent({
    eventName: b.eventName,
    eventId: `admin_test_${Date.now()}`,
    contentName: 'admin_capi_test',
    value: b.eventName === 'Purchase' ? 999 : undefined,
    currency: b.eventName === 'Purchase' ? 'INR' : undefined,
    clientIp: clientIp(req),
    userAgent: req.headers.get('user-agent'),
    testEventCode: b.testEventCode,
    forceLog: true,
  });
  return json({ ...out, capiLogs: await listRecentCapiLogs() });
});

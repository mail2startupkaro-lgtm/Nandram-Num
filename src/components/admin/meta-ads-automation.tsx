'use client';
import * as React from 'react';
import {
  Activity, AlertTriangle, Bot, CheckCircle2, Copy, Flame, Megaphone,
  PauseCircle, Play, RefreshCw, Save, Send, ShieldCheck, TrendingUp, Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { api } from '@/lib/client/api';
import type { MetaAutomationSettings } from '@/lib/admin/settings';
import type { AdBlueprint, AutomationDecision } from '@/lib/analytics/meta-automation';
import { cn } from '@/lib/utils';

interface CapiLogRow {
  id: number;
  eventName: string;
  eventId: string;
  status: string;
  value: number | null;
  currency: string | null;
  orderId: string | null;
  error: string | null;
  createdAt: string;
}

interface AutoLogRow {
  id: number;
  mode: string;
  targetType: string;
  targetId: string | null;
  targetName: string;
  action: string;
  reason: string;
  applied: boolean;
  error: string | null;
  createdAt: string;
}

interface AutomationPayload {
  config: MetaAutomationSettings;
  capiLogs: CapiLogRow[];
  automationLogs: AutoLogRow[];
  audit: {
    source: 'meta_graph' | 'first_party';
    dryRun: boolean;
    graphError: string | null;
    evaluated: number;
    applied: number;
    decisions: AutomationDecision[];
  } | null;
  blueprints: AdBlueprint[];
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

const ACTION_TONE: Record<AutomationDecision['action'], 'bad' | 'good' | 'warn' | 'gold' | 'default'> = {
  PAUSE: 'bad',
  SCALE_UP: 'good',
  CREATIVE_FATIGUE: 'warn',
  HIGH_CPC_WATCH: 'warn',
  HEALTHY: 'gold',
};

export function MetaAdsAutomationPanel({ hasCapiToken }: { hasCapiToken: boolean }) {
  const [subTab, setSubTab] = React.useState<'rules' | 'capi' | 'blueprints'>('rules');
  const [data, setData] = React.useState<AutomationPayload | null>(null);
  const [cfg, setCfg] = React.useState<MetaAutomationSettings | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [selectedBp, setSelectedBp] = React.useState('sankalp-365');
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const res = await api<AutomationPayload>('/api/admin/meta-ads/automation');
      setData(res);
      setCfg(res.config);
    } catch { /* handled smoothly */ }
  }, []);

  React.useEffect(() => { load(); }, [load]);

  const notify = (ok: boolean, text: string) => {
    setMsg({ ok, text });
    setTimeout(() => setMsg(null), 7000);
  };

  async function saveRules() {
    if (!cfg) return;
    setBusy(true);
    try {
      await api('/api/admin/meta-ads/automation', { method: 'POST', json: { action: 'save_config', config: cfg } });
      notify(true, 'Meta Ads Automation rules saved.');
      await load();
    } catch {
      notify(false, 'Failed to save automation rules.');
    } finally {
      setBusy(false);
    }
  }

  async function runRules(dryRun: boolean) {
    if (!dryRun && !window.confirm('Run LIVE Meta Ads automation now? Active Meta campaigns/adsets meeting PAUSE or SCALE thresholds will be modified via Graph API.')) {
      return;
    }
    setBusy(true);
    try {
      const res = await api<{
        ok: boolean;
        source: 'meta_graph' | 'first_party';
        dryRun: boolean;
        evaluated: number;
        applied: number;
        decisions: AutomationDecision[];
        automationLogs: AutoLogRow[];
      }>('/api/admin/meta-ads/automation', { method: 'POST', json: { action: 'run_rules', dryRun } });
      setData((prev) => prev ? {
        ...prev,
        automationLogs: res.automationLogs,
        audit: {
          source: res.source,
          dryRun: res.dryRun,
          graphError: prev.audit?.graphError ?? null,
          evaluated: res.evaluated,
          applied: res.applied,
          decisions: res.decisions,
        },
      } : prev);
      notify(true, dryRun
        ? `Dry-run audit complete (${res.evaluated} evaluated, 0 live mutations).`
        : `Live automation complete: ${res.applied} Graph API updates applied across ${res.evaluated} entities.`);
    } catch {
      notify(false, 'Automation cycle failed.');
    } finally {
      setBusy(false);
    }
  }

  async function applyOne(d: AutomationDecision) {
    if (!d.entityId || (d.action !== 'PAUSE' && d.action !== 'SCALE_UP')) return;
    setBusy(true);
    try {
      const res = await api<{ ok: boolean; error?: string; automationLogs: AutoLogRow[] }>('/api/admin/meta-ads/automation', {
        method: 'POST',
        json: {
          action: 'apply_decision',
          entityType: d.entityType === 'adset' ? 'adset' : 'campaign',
          entityId: d.entityId,
          entityName: d.entityName,
          decisionAction: d.action,
          recommendedBudgetInr: d.recommendedBudgetInr,
          reason: d.reason,
        },
      });
      setData((prev) => prev ? { ...prev, automationLogs: res.automationLogs } : prev);
      notify(res.ok, res.ok ? `${d.action} applied to ${d.entityName}.` : `Failed: ${res.error}`);
    } catch {
      notify(false, 'Could not apply decision.');
    } finally {
      setBusy(false);
    }
  }

  async function sendTestCapi(eventName: 'ViewContent' | 'Lead' | 'Purchase') {
    setBusy(true);
    try {
      const res = await api<{ ok: boolean; status: string; error?: string; capiLogs: CapiLogRow[] }>('/api/admin/meta-ads/automation', {
        method: 'POST',
        json: { action: 'test_capi', eventName, testEventCode: cfg?.testEventCode || undefined },
      });
      setData((prev) => prev ? { ...prev, capiLogs: res.capiLogs } : prev);
      notify(res.ok, res.ok ? `CAPI ${eventName} sent cleanly to Meta Events Manager!` : `CAPI ${res.status}: ${res.error ?? 'Check token'}`);
    } catch {
      notify(false, 'Test CAPI call failed.');
    } finally {
      setBusy(false);
    }
  }

  const bp = data?.blueprints.find((b) => b.id === selectedBp) ?? data?.blueprints[0];

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <section className="glass rounded-xl border border-gold/40 bg-gold/5 p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Bot className="h-5 w-5 text-gold" />
            <h3 className="font-serif text-xl font-bold">Meta Ads Automation Suite</h3>
            <Badge tone={hasCapiToken ? 'good' : 'warn'}>{hasCapiToken ? 'Server CAPI Armed' : 'CAPI Token Missing'}</Badge>
            {cfg && <Badge tone={cfg.dryRun ? 'gold' : 'good'}>{cfg.dryRun ? 'Safety Dry-Run Mode' : 'Live Auto-Rules Active'}</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">
            Server-side Conversions API (Purchase, InitiateCheckout, Lead), Rules-Based CPA/ROAS Optimizer (Cron daily 9:30 AM IST), and Ad Blueprints.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'rules' as const, label: 'Rules Optimizer', icon: Zap },
            { id: 'capi' as const, label: 'Server CAPI & Logs', icon: Activity },
            { id: 'blueprints' as const, label: 'Ad Blueprints & UTM', icon: Megaphone },
          ].map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setSubTab(tb.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition',
                subTab === tb.id ? 'border-gold bg-gold/20 text-gold font-semibold' : 'border-border/70 bg-background/50 hover:border-gold/50',
              )}
            >
              <tb.icon className="h-3.5 w-3.5" />
              {tb.label}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <p className={cn('rounded-lg border px-3.5 py-2 text-xs', msg.ok ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-danger/40 bg-danger/10 text-danger')}>
          {msg.text}
        </p>
      )}

      {/* TAB 1: RULES OPTIMIZER */}
      {subTab === 'rules' && cfg && (
        <div className="space-y-4">
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <Field label="Max CPA ₹">
                <Input type="number" min={50} value={cfg.maxCpaInr} onChange={(e) => setCfg({ ...cfg, maxCpaInr: Number(e.target.value) })} />
              </Field>
              <Field label="Min Spend Pause ₹">
                <Input type="number" min={50} value={cfg.minSpendBeforePauseInr} onChange={(e) => setCfg({ ...cfg, minSpendBeforePauseInr: Number(e.target.value) })} />
              </Field>
              <Field label="Scale Min ROAS">
                <Input type="number" min={1} step={0.1} value={cfg.scaleMinRoas} onChange={(e) => setCfg({ ...cfg, scaleMinRoas: Number(e.target.value) })} />
              </Field>
              <Field label="Scale Step %">
                <Input type="number" min={5} max={100} value={cfg.scaleStepPct} onChange={(e) => setCfg({ ...cfg, scaleStepPct: Number(e.target.value) })} />
              </Field>
              <Field label="Max Daily Budget ₹">
                <Input type="number" min={100} value={cfg.maxDailyBudgetInr} onChange={(e) => setCfg({ ...cfg, maxDailyBudgetInr: Number(e.target.value) })} />
              </Field>
              <Field label="Min CTR %">
                <Input type="number" min={0.1} step={0.1} value={cfg.minCtrPct} onChange={(e) => setCfg({ ...cfg, minCtrPct: Number(e.target.value) })} />
              </Field>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} />
                  Enable Daily Auto-Rules Cron (<code className="text-[10px]">/api/cron/meta-ads</code>)
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={cfg.dryRun} onChange={(e) => setCfg({ ...cfg, dryRun: e.target.checked })} />
                  Safety Dry-Run Mode (Audit only, no auto-pause/scale)
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={saveRules}>
                  <Save className="h-3.5 w-3.5" /> Save Rules
                </Button>
                <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => runRules(true)}>
                  <RefreshCw className={cn('h-3.5 w-3.5', busy && 'animate-spin')} /> Audit Now (Dry Run)
                </Button>
                <Button type="button" size="sm" variant="gold" disabled={busy} onClick={() => runRules(false)}>
                  <Play className="h-3.5 w-3.5" /> Execute Live Rules
                </Button>
              </div>
            </div>
          </div>

          {/* Decisions Table */}
          <div className="rounded-xl border border-border/70 bg-background/60 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-sm flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-gold" />
                Live Rule Evaluation ({data?.audit?.source === 'meta_graph' ? 'Live Meta Graph API' : 'Site Attributed Fallback'})
              </h4>
              {data?.audit?.graphError && <Badge tone="warn">{data.audit.graphError}</Badge>}
            </div>

            {!data?.audit?.decisions.length ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No active Meta campaigns or attributed UTM sessions found in the last 7 days yet. Add your Ad Account ID + Access Token or run UTM traffic to populate rules.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-xs">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th className="py-2">Entity</th><th>Status</th><th className="text-right">Spend</th>
                      <th className="text-right">Orders</th><th className="text-right">CPA</th><th className="text-right">ROAS</th>
                      <th>Verdict</th><th>Rule Reason</th><th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.audit.decisions.map((d, i) => (
                      <tr key={i} className="border-b border-border/40">
                        <td className="py-2 font-medium">{d.entityName} <span className="text-[10px] text-muted-foreground">({d.entityType})</span></td>
                        <td><Badge>{d.currentStatus}</Badge></td>
                        <td className="text-right tabular-nums">{inr(d.spendInr)}</td>
                        <td className="text-right tabular-nums">{d.purchases}</td>
                        <td className="text-right tabular-nums">{d.cpaInr ? inr(d.cpaInr) : '—'}</td>
                        <td className="text-right tabular-nums">{d.roas ? `${d.roas}x` : '—'}</td>
                        <td><Badge tone={ACTION_TONE[d.action]}>{d.action}</Badge></td>
                        <td className="max-w-[240px] text-muted-foreground">{d.reason}</td>
                        <td className="text-right">
                          {d.canApplyLive ? (
                            <Button type="button" size="sm" variant={d.action === 'PAUSE' ? 'outline' : 'gold'} disabled={busy} onClick={() => applyOne(d)}>
                              {d.action === 'PAUSE' ? <><PauseCircle className="h-3 w-3" /> Pause</> : <>Scale {inr(d.recommendedBudgetInr ?? 0)}</>}
                            </Button>
                          ) : <span className="text-[10px] text-muted-foreground">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {data && data.automationLogs.length > 0 && (
            <div className="rounded-xl border border-border/60 bg-background/50 p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent Rule Execution Log</h4>
              <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
                {data.automationLogs.map((l) => (
                  <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border/30 pb-1">
                    <span>
                      <Badge tone={l.applied ? 'good' : 'gold'}>{l.mode}</Badge>{' '}
                      <strong>{l.action}</strong> on {l.targetName} — <span className="text-muted-foreground">{l.reason}</span>
                      {l.error && <span className="ml-1 text-danger">({l.error})</span>}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{new Date(l.createdAt).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SERVER CAPI */}
      {subTab === 'capi' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border/70 bg-background/60 p-4">
            <div className="space-y-1 max-w-lg">
              <h4 className="font-semibold text-sm flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold" /> Server-Side Meta Conversions API (CAPI v21.0)
              </h4>
              <p className="text-xs text-muted-foreground">
                Fires SHA-256 encrypted <code className="text-gold">Purchase</code> directly on payment confirmation + <code className="text-gold">InitiateCheckout</code> / <code className="text-gold">Lead</code> from server beacons with Pixel deduplication.
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              {cfg && (
                <Field label="Test Event Code (optional)">
                  <Input
                    value={cfg.testEventCode}
                    onChange={(e) => setCfg({ ...cfg, testEventCode: e.target.value })}
                    placeholder="TEST12345"
                    className="h-8 w-36 text-xs"
                  />
                </Field>
              )}
              <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => sendTestCapi('ViewContent')}>
                <Send className="h-3.5 w-3.5" /> Test ViewContent
              </Button>
              <Button type="button" size="sm" variant="gold" disabled={busy} onClick={() => sendTestCapi('Purchase')}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Test Purchase CAPI
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-border/70 bg-background/60 p-4">
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent CAPI Dispatches</h4>
            {!data?.capiLogs.length ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                No server-side CAPI events logged yet. Save your CAPI Token below and click Test ViewContent or complete an order.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-xs">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th className="py-1.5">Event</th><th>Status</th><th>Event ID</th><th>Value</th><th>Note / Error</th><th className="text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.capiLogs.map((c) => (
                      <tr key={c.id} className="border-b border-border/30">
                        <td className="py-1.5 font-semibold">{c.eventName}</td>
                        <td><Badge tone={c.status === 'sent' ? 'good' : c.status === 'error' ? 'bad' : 'warn'}>{c.status}</Badge></td>
                        <td className="font-mono text-[11px] text-muted-foreground">{c.eventId}</td>
                        <td>{c.value ? `${c.currency ?? 'INR'} ${c.value}` : '—'}</td>
                        <td className="text-muted-foreground">{c.error || 'Delivered'}</td>
                        <td className="text-right text-[10px] text-muted-foreground">{new Date(c.createdAt).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: AD BLUEPRINTS & DYNAMIC UTMS */}
      {subTab === 'blueprints' && bp && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">Pick a service to generate proven Meta Ad copy (English + Hinglish/Hindi), audience settings, and tracked Dynamic UTM URL:</p>
            <Select value={selectedBp} onChange={(e) => setSelectedBp(e.target.value)} className="w-80 text-xs">
              {data?.blueprints.map((b) => <option key={b.id} value={b.id}>{b.serviceName}</option>)}
            </Select>
          </div>

          <div className="rounded-xl border border-gold/30 bg-background/70 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-serif text-base font-bold text-gold">{bp.serviceName}</h4>
                <p className="text-muted-foreground">Objective: <b>{bp.objective}</b> · CTA: <b>{bp.ctaLabel}</b></p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="gold"
                onClick={() => copyText(bp.id, `HEADLINE: ${bp.headline}\n\nPRIMARY TEXT (EN):\n${bp.primaryTextEn}\n\nPRIMARY TEXT (HI):\n${bp.primaryTextHi}\n\nURL:\n${bp.dynamicUtmUrl}\n\nAUDIENCE: ${bp.audience}\nPLACEMENTS: ${bp.placement}`)}
              >
                <Copy className="h-3.5 w-3.5" /> {copiedId === bp.id ? 'Copied Full Ad Pack!' : 'Copy Full Ad Pack'}
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-border/60 p-3 space-y-1">
                <p className="font-semibold text-gold flex items-center gap-1"><Flame className="h-3.5 w-3.5" /> English Primary Text</p>
                <p className="leading-relaxed text-muted-foreground">{bp.primaryTextEn}</p>
              </div>
              <div className="rounded-lg border border-border/60 p-3 space-y-1">
                <p className="font-semibold text-gold flex items-center gap-1"><Flame className="h-3.5 w-3.5" /> Hindi Primary Text</p>
                <p className="leading-relaxed text-muted-foreground">{bp.primaryTextHi}</p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg bg-muted/40 p-2.5"><span className="font-semibold">Ad Headline:</span> {bp.headline}</div>
              <div className="rounded-lg bg-muted/40 p-2.5"><span className="font-semibold">Target Audience:</span> {bp.audience}</div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold/30 bg-gold/5 p-2.5">
              <code className="truncate text-[11px] text-gold">{bp.dynamicUtmUrl}</code>
              <Button type="button" size="sm" variant="outline" onClick={() => copyText('url', bp.dynamicUtmUrl)}>
                <Copy className="h-3 w-3" /> {copiedId === 'url' ? 'Copied URL!' : 'Copy Tracked URL'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

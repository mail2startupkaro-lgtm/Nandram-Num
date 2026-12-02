'use client';
import * as React from 'react';
import {
  Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  Activity, CheckCircle2, Copy, ExternalLink, Facebook, IndianRupee, Megaphone,
  MousePointerClick, RefreshCw, Save, Send, Settings2, Sparkles, TrendingUp, Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { api } from '@/lib/client/api';
import { trackMeta } from '@/lib/client/analytics';
import type { MetaAdsReport } from '@/lib/analytics/meta-ads';
import { MetaAdsAutomationPanel } from '@/components/admin/meta-ads-automation';
import { cn } from '@/lib/utils';

const ist = (d: Date) => new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
const daysAgo = (n: number) => ist(new Date(Date.now() - n * 86_400_000));
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const num = (n: number) => n.toLocaleString('en-IN');

const PRESETS = () => {
  const t = ist(new Date());
  return [
    { id: 'today', label: 'Today', from: t, to: t },
    { id: 'yesterday', label: 'Yesterday', from: daysAgo(1), to: daysAgo(1) },
    { id: '7d', label: 'Last 7d', from: daysAgo(6), to: t },
    { id: '30d', label: 'Last 30d', from: daysAgo(29), to: t },
    { id: 'month', label: 'This month', from: `${t.slice(0, 7)}-01`, to: t },
    { id: '90d', label: 'Last 90d', from: daysAgo(89), to: t },
  ];
};

const UTM_TEMPLATE = '?utm_source={{site_source_name}}&utm_medium=paid_social&utm_campaign={{campaign.name}}&utm_term={{adset.name}}&utm_content={{ad.name}}';

const META_EVENT_MAP: Record<string, string> = {
  generate_lead: 'Lead',
  contact_submit: 'Lead / Contact',
  whatsapp_click: 'Contact',
  call_click: 'Contact',
  service_inquiry: 'ViewContent',
  sample_view: 'ViewContent',
  reading_generated: 'ViewContent',
  begin_checkout: 'InitiateCheckout',
  purchase: 'Purchase',
};

export function MetaAdsAdmin() {
  const [from, setFrom] = React.useState(() => daysAgo(29));
  const [to, setTo] = React.useState(() => ist(new Date()));
  const [report, setReport] = React.useState<MetaAdsReport | null>(null);
  const [busy, setBusy] = React.useState(true);
  const [testNote, setTestNote] = React.useState<string | null>(null);
  const [copiedUtm, setCopiedUtm] = React.useState(false);

  // Meta Pixel & Marketing API settings form state
  const [pixelId, setPixelId] = React.useState('1477514531261423');
  const [enabled, setEnabled] = React.useState(true);
  const [trackPageViews, setTrackPageViews] = React.useState(true);
  const [trackStandardEvents, setTrackStandardEvents] = React.useState(true);
  const [adAccountId, setAdAccountId] = React.useState('');
  const [accessToken, setAccessToken] = React.useState('');
  const [capiToken, setCapiToken] = React.useState('');
  const [manualSpendInr, setManualSpendInr] = React.useState(0);
  const [saveMsg, setSaveMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async (f = from, t = to) => {
    setBusy(true);
    try {
      const [rep, cfg] = await Promise.all([
        api<MetaAdsReport>(`/api/admin/meta-ads?from=${encodeURIComponent(f)}&to=${encodeURIComponent(t)}`),
        api<{ metaAds?: { pixelId: string; enabled: boolean; trackPageViews: boolean; trackStandardEvents: boolean; adAccountId: string; accessToken: string; capiToken: string; manualSpendInr: number } }>('/api/admin/settings'),
      ]);
      setReport(rep);
      if (cfg.metaAds) {
        setPixelId(cfg.metaAds.pixelId || '1477514531261423');
        setEnabled(cfg.metaAds.enabled);
        setTrackPageViews(cfg.metaAds.trackPageViews);
        setTrackStandardEvents(cfg.metaAds.trackStandardEvents);
        setAdAccountId(cfg.metaAds.adAccountId || '');
        setAccessToken(cfg.metaAds.accessToken || '');
        setCapiToken(cfg.metaAds.capiToken || '');
        setManualSpendInr(cfg.metaAds.manualSpendInr || 0);
      }
    } finally {
      setBusy(false);
    }
  }, [from, to]);

  React.useEffect(() => { load(); }, [load]);

  function sendTestPixel() {
    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      trackMeta('ViewContent', { content_name: 'admin_pixel_test', content_type: 'product' });
      setTestNote(`Test ViewContent event sent to Meta Pixel ${pixelId}. Check Meta Events Manager → Test Events.`);
    } else {
      setTestNote(`Meta Pixel (${pixelId}) loads on public pages (skipped on /admin for clean visitor stats). Open homepage or /business-numerology-report to verify in Meta Pixel Helper.`);
    }
    setTimeout(() => setTestNote(null), 9000);
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    try {
      await api('/api/admin/settings', {
        method: 'PUT',
        json: {
          key: 'metaAds',
          value: {
            pixelId: pixelId || '1477514531261423',
            enabled,
            trackPageViews,
            trackStandardEvents,
            adAccountId,
            accessToken,
            capiToken,
            manualSpendInr: Number(manualSpendInr) || 0,
          },
        },
      });
      setSaveMsg({ ok: true, text: 'Meta Ads & Pixel settings saved.' });
      await load();
    } catch {
      setSaveMsg({ ok: false, text: 'Failed to save Meta Ads settings.' });
    } finally {
      setSaving(false);
    }
  }

  const presets = PRESETS();
  const k = report?.kpis;
  const g = report?.graph;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gold/30 bg-gradient-to-r from-blue-950/35 via-background to-gold/10 p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Megaphone className="h-6 w-6 text-gold" />
            <h2 className="font-serif text-2xl font-bold">Meta Ads Analytics &amp; Pixel</h2>
            <Badge tone={enabled ? 'good' : 'warn'}>
              {enabled ? <><CheckCircle2 className="mr-1 inline h-3 w-3" /> Pixel {pixelId} Active</> : 'Pixel Paused'}
            </Badge>
            {g?.connected && <Badge tone="gold">Marketing API Live</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            Track Facebook &amp; Instagram ad campaigns (<code className="text-xs">fbclid</code>, UTM campaigns/adsets), Pixel conversion funnel, and ROAS.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={sendTestPixel}><Send className="h-4 w-4" /> Test Pixel</Button>
          <a
            href={`https://adsmanager.facebook.com/events_manager2/list/pixel/${pixelId}/overview`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium hover:border-gold/50"
          >
            Events Manager <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <Button size="sm" variant="gold" onClick={() => load()} disabled={busy}>
            <RefreshCw className={cn('h-4 w-4', busy && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      {testNote && <p className="rounded-lg border border-gold/40 bg-gold/10 px-4 py-2.5 text-xs text-gold">{testNote}</p>}

      {/* Date Range Filters */}
      <div className="glass flex flex-wrap items-center gap-2 rounded-xl p-3">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => { setFrom(p.from); setTo(p.to); }}
            className={cn(
              'rounded-full border px-3 py-1 text-xs transition',
              from === p.from && to === p.to ? 'border-gold bg-gold/20 font-semibold text-gold' : 'border-border hover:border-gold/50',
            )}
          >
            {p.label}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 text-xs">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-8 w-36 text-xs" />
          <span>to</span>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-8 w-36 text-xs" />
        </div>
      </div>

      {/* KPI Grid */}
      {k && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass rounded-xl p-4">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Users className="h-3.5 w-3.5 text-gold" /> Meta Ad Visitors</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{num(k.visitors)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{num(k.sessions)} sessions · {k.bounceRate}% bounce</p>
          </div>
          <div className="glass rounded-xl p-4">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><MousePointerClick className="h-3.5 w-3.5 text-gold" /> Meta Funnel Actions</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{num(k.leads + k.contacts)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{k.leads} Leads · {k.contacts} Contacts · {k.checkouts} Checkouts</p>
          </div>
          <div className="glass rounded-xl p-4">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><IndianRupee className="h-3.5 w-3.5 text-gold" /> Meta Attributed Revenue</p>
            <p className="mt-1 text-2xl font-bold text-gold tabular-nums">{inr(k.revenueInr)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {k.purchases} Meta orders ({k.conversionRate}% conv) · {report?.siteTotals.sitePaidOrders} total site paid
            </p>
          </div>
          <div className="glass rounded-xl p-4">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><TrendingUp className="h-3.5 w-3.5 text-gold" /> Meta Spend &amp; ROAS</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{k.roas !== null ? `${k.roas}x ROAS` : k.spendInr > 0 ? inr(k.spendInr) : 'Set Spend'}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {k.spendInr > 0
                ? `${inr(k.spendInr)} (${k.spendSource === 'meta_api' ? 'Meta API' : 'manual'})${k.cpaInr ? ` · CPA ${inr(k.cpaInr)}` : ''}`
                : 'Add API token or manual spend below'}
            </p>
          </div>
        </div>
      )}

      {/* Optional Meta Graph Marketing API Account Overview */}
      {g?.configured && (
        <div className="glass rounded-xl border border-blue-500/30 p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-semibold"><Facebook className="h-4 w-4 text-blue-400" /> Live Meta Ads Manager Metrics</h3>
            {g.error ? <Badge tone="bad">{g.error}</Badge> : <Badge tone="good">Synced ({g.account?.currency})</Badge>}
          </div>
          {g.account && (
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-6">
              <div className="rounded-lg bg-muted/40 p-2.5"><p className="text-muted-foreground">Ad Spend</p><p className="text-base font-bold text-gold">{inr(g.account.spend)}</p></div>
              <div className="rounded-lg bg-muted/40 p-2.5"><p className="text-muted-foreground">Impressions</p><p className="text-base font-bold">{num(g.account.impressions)}</p></div>
              <div className="rounded-lg bg-muted/40 p-2.5"><p className="text-muted-foreground">Reach</p><p className="text-base font-bold">{num(g.account.reach)}</p></div>
              <div className="rounded-lg bg-muted/40 p-2.5"><p className="text-muted-foreground">Clicks</p><p className="text-base font-bold">{num(g.account.clicks)}</p></div>
              <div className="rounded-lg bg-muted/40 p-2.5"><p className="text-muted-foreground">CTR</p><p className="text-base font-bold">{g.account.ctr.toFixed(2)}%</p></div>
              <div className="rounded-lg bg-muted/40 p-2.5"><p className="text-muted-foreground">CPM / CPC</p><p className="text-base font-bold">{inr(g.account.cpm)} / {inr(g.account.cpc)}</p></div>
            </div>
          )}
        </div>
      )}

      {/* Trend Chart */}
      {report && report.series.length > 0 && (
        <section className="glass rounded-xl p-5">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Activity className="h-4 w-4 text-gold" /> Meta Ads Daily Traffic &amp; Conversions</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} tickFormatter={(s: string) => s.slice(5)} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#16112b', borderColor: 'rgba(212,175,55,0.4)' }} />
                <Legend />
                <Area type="monotone" dataKey="visitors" name="Meta Visitors" stroke="#d4af37" fill="#d4af37" fillOpacity={0.2} />
                <Area type="monotone" dataKey="leads" name="Leads" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.2} />
                <Area type="monotone" dataKey="checkouts" name="Checkouts" stroke="#a855f7" fill="#a855f7" fillOpacity={0.2} />
                <Area type="monotone" dataKey="purchases" name="Purchases" stroke="#10b981" fill="#10b981" fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Campaign / Ad Set / Ad Attribution Table */}
      <section className="glass rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold">Campaign, Ad Set &amp; Creative Attribution</h3>
            <p className="text-xs text-muted-foreground">Populate automatically by pasting Meta Dynamic URL Parameters into your Ads Manager URL tracking field.</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => { navigator.clipboard?.writeText(UTM_TEMPLATE); setCopiedUtm(true); setTimeout(() => setCopiedUtm(false), 3000); }}
          >
            <Copy className="h-3.5 w-3.5" /> {copiedUtm ? 'Copied Meta UTM String!' : 'Copy Meta Dynamic UTM Tag'}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th className="py-2">Campaign</th><th>Ad Set</th><th>Ad Creative</th><th>Source</th>
                <th className="text-right">Visitors</th><th className="text-right">Leads</th>
                <th className="text-right">Checkouts</th><th className="text-right">Purchases</th><th className="text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {!report?.campaigns.length ? (
                <tr><td colSpan={9} className="py-6 text-center text-xs text-muted-foreground">No Meta Ads traffic recorded in this date range yet.</td></tr>
              ) : report.campaigns.map((c, idx) => (
                <tr key={idx} className="border-b border-border/40">
                  <td className="py-2 font-medium">{c.campaign}</td>
                  <td className="text-xs text-muted-foreground">{c.adset}</td>
                  <td className="text-xs text-muted-foreground">{c.adName}</td>
                  <td><Badge>{c.source}</Badge></td>
                  <td className="text-right tabular-nums">{c.visitors}</td>
                  <td className="text-right tabular-nums">{c.leads}</td>
                  <td className="text-right tabular-nums">{c.checkouts}</td>
                  <td className="text-right font-semibold tabular-nums text-emerald-400">{c.purchases}</td>
                  <td className="text-right font-semibold text-gold tabular-nums">{inr(c.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Platforms, Landing Pages & Pixel Events Grid */}
      {report && (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="glass rounded-xl p-4 space-y-2.5">
            <h3 className="font-semibold">Meta Placement / Source Split</h3>
            {report.platforms.length === 0 ? <p className="text-xs text-muted-foreground">—</p> : report.platforms.map((p) => (
              <div key={p.platform} className="flex items-center justify-between text-sm">
                <span>{p.platform}</span>
                <span className="font-semibold tabular-nums">{num(p.sessions)} sess ({num(p.visitors)} vis)</span>
              </div>
            ))}
            <hr className="border-border/40" />
            <h4 className="text-xs font-semibold text-muted-foreground">Device Split</h4>
            {report.devices.map((d) => (
              <div key={d.device} className="flex justify-between text-xs">
                <span className="capitalize">{d.device}</span>
                <span className="tabular-nums">{num(d.visitors)}</span>
              </div>
            ))}
          </section>

          <section className="glass rounded-xl p-4 space-y-2.5">
            <h3 className="font-semibold">Top Meta Landing Pages</h3>
            {report.landingPages.length === 0 ? <p className="text-xs text-muted-foreground">—</p> : report.landingPages.map((l) => (
              <div key={l.path} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-mono">{l.path}</span>
                <span className="shrink-0 tabular-nums">{l.sessions} sess · <strong className="text-gold">{l.conversions} conv</strong></span>
              </div>
            ))}
          </section>

          <section className="glass rounded-xl p-4 space-y-2.5">
            <h3 className="flex items-center gap-1.5 font-semibold"><Sparkles className="h-4 w-4 text-gold" /> Site-Wide Pixel Standard Events</h3>
            <p className="text-[11px] text-muted-foreground">All events synced to Pixel <code className="text-gold">{pixelId}</code> ({num(report.siteTotals.totalPageviews)} PageViews)</p>
            {report.pixelEvents.length === 0 ? <p className="text-xs text-muted-foreground">No conversion events recorded yet.</p> : report.pixelEvents.map((ev) => (
              <div key={ev.name} className="flex items-center justify-between text-xs">
                <span><strong>{META_EVENT_MAP[ev.name] ?? ev.name}</strong> <span className="text-muted-foreground">({ev.name})</span></span>
                <span className="font-semibold tabular-nums">{num(ev.total)}</span>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* Automation Suite: Rules Optimizer, Server CAPI & Ad Blueprints */}
      <MetaAdsAutomationPanel hasCapiToken={Boolean(report?.pixel.hasCapiToken || capiToken)} />

      {/* Pixel & Meta Marketing API Configuration */}
      <form onSubmit={saveSettings} className="glass rounded-xl border border-border/70 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Settings2 className="h-5 w-5 text-gold" />
          <h3 className="text-lg font-semibold">Meta Pixel &amp; Marketing API Settings</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Meta Pixel ID">
            <Input value={pixelId} onChange={(e) => setPixelId(e.target.value.replace(/\D/g, ''))} placeholder="1477514531261423" />
          </Field>
          <Field label="Manual Ad Spend ₹ (fallback if no API)" hint="Used to compute blended ROAS">
            <Input type="number" min={0} value={manualSpendInr} onChange={(e) => setManualSpendInr(Number(e.target.value))} />
          </Field>
          <Field label="Meta Ad Account ID (optional)" hint="e.g. act_1234567890">
            <Input value={adAccountId} onChange={(e) => setAdAccountId(e.target.value)} placeholder="act_1234567890" />
          </Field>
          <Field label="Marketing API Access Token (optional)" hint="For Spend & Auto-Pause/Scale rules">
            <Input type="password" value={accessToken} onChange={(e) => setAccessToken(e.target.value)} placeholder="EAAB…" />
          </Field>
          <Field label="Conversions API (CAPI) Token" hint="For server-side Purchase / Lead tracking">
            <Input type="password" value={capiToken} onChange={(e) => setCapiToken(e.target.value)} placeholder="EAAB…" />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Enable Meta Pixel</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={trackPageViews} onChange={(e) => setTrackPageViews(e.target.checked)} /> Auto-track PageView</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={trackStandardEvents} onChange={(e) => setTrackStandardEvents(e.target.checked)} /> Track ViewContent / Lead / Checkout / Purchase</label>
        </div>
        {saveMsg && <p className={cn('text-sm', saveMsg.ok ? 'text-success' : 'text-danger')}>{saveMsg.text}</p>}
        <Button type="submit" variant="gold" disabled={saving}><Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save Meta Ads Settings'}</Button>
      </form>
    </div>
  );
}

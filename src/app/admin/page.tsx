'use client';
import { STANDARD_USD } from '@/lib/billing/currency';
import * as React from 'react';
import {
  Activity, ArrowRight, Award, Baby, BadgePercent, BarChart3, BookOpen, Briefcase,
  Building2, CaseSensitive, Clock, Clover, Contact2, Copy, CreditCard, FileSignature,
  FileText, Globe2, Grid3x3, Handshake, Inbox, IndianRupee, Landmark, LayoutDashboard,
  ListChecks, Mail, Megaphone, MessageSquareQuote, Orbit, Palette, PenLine, Plus, Receipt,
  Save, ScrollText, Search, Send, Settings2, ShieldAlert, Smartphone, Sparkles, Star,
  Tag, Trash2, TrendingUp, UserCheck, Users, Wallet, Wand2, X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { TelegramAdmin } from '@/components/admin/telegram-admin';
import { ExecutiveReport } from '@/components/admin/executive-report';
import { ExpertsTab } from '@/components/admin/experts';
import { PaymentReport, SalesReport } from '@/components/admin/finance';
import { ProfitLossReport } from '@/components/admin/profit-loss';
import { ReportStudio } from '@/components/admin/report-studio';
import { SignatureStudio } from '@/components/admin/signature-studio';
import { BusinessStudio } from '@/components/admin/business-studio';
import { BusinessReportStudio } from '@/components/admin/business-report-studio';
import { ChartReportStudio } from '@/components/admin/chart-report-studio';
import { MessagesTab } from '@/components/admin/messages';
import { MemberCareAdmin } from '@/components/admin/member-care-admin';
import { ServicesAdmin, type Order } from '@/components/admin/services-admin';
import { ReportQueueAdmin } from '@/components/admin/report-queue-admin';
import { AnalyticsAdmin } from '@/components/admin/analytics-admin';
import { MetaAdsAdmin } from '@/components/admin/meta-ads-admin';
import { VisitorAnalytics } from '@/components/admin/visitor-analytics';
import { FunnelAdmin } from '@/components/admin/funnel-admin';
import { CrmAdmin } from '@/components/admin/crm';
import { TestimonialsAdmin } from '@/components/admin/testimonials-admin';
import { SiteHealth } from '@/components/admin/site-health';
// Finders pull in the angel-number content library – load only when the tab is opened.
const finderLoading = () => <div className="glass h-40 animate-pulse rounded-lg" aria-busy="true" />;
const AngelFinderTab = dynamic(() => import('@/components/admin/finders').then((m) => m.AngelFinderTab), { ssr: false, loading: finderLoading });
const NameCalculatorTab = dynamic(() => import('@/components/admin/name-calculator').then((m) => m.NameCalculatorTab), { ssr: false, loading: finderLoading });
const BabyNameStudio = dynamic(() => import('@/components/admin/baby-name-studio').then((m) => m.BabyNameStudio), { ssr: false, loading: finderLoading });
const MobileAdvancedStudio = dynamic(() => import('@/components/admin/mobile-advanced-studio').then((m) => m.MobileAdvancedStudio), { ssr: false, loading: finderLoading });
const CelebrityStudio = dynamic(() => import('@/components/admin/celebrity-studio').then((m) => m.CelebrityStudio), { ssr: false, loading: finderLoading });
const LuckyFinderTab = dynamic(() => import('@/components/admin/finders').then((m) => m.LuckyFinderTab), { ssr: false, loading: finderLoading });
const AffiliatesAdmin = dynamic(() => import('@/components/admin/affiliates-admin').then((m) => m.AffiliatesAdmin), { ssr: false, loading: finderLoading });
const EmailMarketingAdmin = dynamic(() => import('@/components/admin/email-marketing').then((m) => m.EmailMarketingAdmin), { ssr: false, loading: finderLoading });
import { useApp } from '@/components/layout/providers';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { Badge } from '@/components/ui/misc';
import { api, ApiError } from '@/lib/client/api';
import { cn } from '@/lib/utils';
import { formatMoney, planPrice } from '@/lib/billing/currency';

const inr = (p: number) => `₹${(p / 100).toLocaleString('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const THEMES = ['royal-gold-maroon', 'cosmic-blue', 'saffron-cream', 'minimal-white'];
const SECTIONS = ['intro', 'moolank', 'bhagyank', 'combination', 'loshu', 'missing', 'kua', 'forecast', 'lifePeriods', 'career', 'relationships', 'wellbeing', 'name', 'mobile', 'aadhaar', 'couple', 'remedies', 'closing'];

/**
 * Rearranged Admin architecture into 7 focused workspaces:
 * 1. Dashboard & Reports  2. Orders & Clients  3. Report Studios
 * 4. Analytics            5. Growth & Pricing  6. Bot, PDF & Setup
 * 7. Website Health
 * All existing URL hash tab IDs remain preserved for bookmarks and deep links.
 */
const ADMIN_SECTIONS = [
  { id: 'dashboard', label: 'Dashboard & Reports', desc: 'KPIs, Operations, Sales & GST', icon: LayoutDashboard, groups: [
    { label: 'Executive Suite', tabs: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'reports-hub', label: 'Service & Operations Report', icon: Activity },
    ] },
    { label: 'Financial Reports', tabs: [
      { id: 'sales', label: 'Sales report', icon: BarChart3 },
      { id: 'pnl', label: 'Income & Profit (P&L)', icon: Wallet },
      { id: 'payments', label: 'Payments & GST', icon: Receipt },
    ] },
  ] },
  { id: 'orders', label: 'Orders & Clients', desc: 'Fulfillment, Queue, Inbox & CRM', icon: Briefcase, groups: [
    { label: 'Fulfillment', tabs: [
      { id: 'services', label: 'Service orders & prices', icon: Briefcase },
      { id: 'queue', label: 'Automated report queue', icon: ListChecks },
    ] },
    { label: 'Client Relations', tabs: [
      { id: 'membercare', label: 'Acharya Nandram Q&A', icon: MessageSquareQuote },
      { id: 'messages', label: 'Messages', icon: Inbox },
      { id: 'crm', label: 'CRM & leads', icon: Contact2 },
    ] },
  ] },
  { id: 'studios', label: 'Report Studios', desc: 'EN/HI consultation generators', icon: FileSignature, groups: [
    { label: 'Client Report Studios', tabs: [
      { id: 'studio', label: 'Numerology report studio', icon: FileText },
      { id: 'signature', label: 'Signature analysis', icon: PenLine },
      { id: 'mobileadv', label: 'Advanced mobile + DOB', icon: Smartphone },
      { id: 'babyname', label: 'Baby name analysis', icon: Baby },
      { id: 'business', label: 'Business compatibility', icon: Building2 },
      { id: 'bizreport', label: 'Complete business report', icon: Landmark },
      { id: 'destiny', label: 'Destiny Matrix analysis', icon: Orbit },
      { id: 'psychomatrix', label: 'Pythagorean birth chart', icon: Grid3x3 },
    ] },
    { label: 'Quick Calculators & Content', tabs: [
      { id: 'namecalc', label: 'Name numerology', icon: CaseSensitive },
      { id: 'angel', label: 'Angel number finder', icon: Sparkles },
      { id: 'lucky', label: 'Lucky number finder', icon: Clover },
      { id: 'celebrity', label: 'Celebrity studio', icon: Star },
    ] },
  ] },
  { id: 'analytics-hub', label: 'Analytics', desc: 'Visitors, Meta Ads & GA4', icon: BarChart3, groups: [
    { label: 'Traffic & Ad Performance', tabs: [
      { id: 'visitors', label: 'Visitor analytics', icon: Globe2 },
      { id: 'meta-ads', label: 'Meta Ads analytics', icon: Megaphone },
    ] },
    { label: 'Tag & Tracking Setup', tabs: [
      { id: 'analytics', label: 'Google Analytics', icon: Activity },
    ] },
  ] },
  { id: 'growth', label: 'Growth & Pricing', desc: 'Users, Affiliates, Funnel & Plans', icon: TrendingUp, groups: [
    { label: 'Accounts & Team', tabs: [
      { id: 'users', label: 'Users', icon: Users },
      { id: 'experts', label: 'Experts', icon: UserCheck },
    ] },
    { label: 'Affiliate Program', tabs: [
      { id: 'affiliates', label: 'Affiliates & applications', icon: Handshake },
      { id: 'affcommissions', label: 'Commissions', icon: BadgePercent },
      { id: 'affpayouts', label: 'Payouts', icon: Wallet },
    ] },
    { label: 'Marketing & Pricing', tabs: [
      { id: 'funnel', label: 'Limited-time offer', icon: Award },
      { id: 'email-marketing', label: 'Email marketing & templates', icon: Mail },
      { id: 'testimonials', label: 'Testimonials', icon: MessageSquareQuote },
      { id: 'plans', label: 'Plan editor', icon: CreditCard },
      { id: 'coupons', label: 'Coupons', icon: Tag },
    ] },
  ] },
  { id: 'setup', label: 'Bot, PDF & Setup', desc: 'Telegram, Knowledge, Prompts & GST', icon: Settings2, groups: [
    { label: 'Automation & AI Writer', tabs: [
      { id: 'telegram', label: 'Telegram bot', icon: Send },
      { id: 'knowledge', label: 'Knowledge base', icon: BookOpen },
      { id: 'prompts', label: 'Writer prompts', icon: Wand2 },
      { id: 'themes', label: 'PDF themes', icon: Palette },
    ] },
    { label: 'Business Settings', tabs: [
      { id: 'seller', label: 'Invoice / GST settings', icon: ScrollText },
      { id: 'affsettings', label: 'Affiliate rules', icon: Settings2 },
    ] },
  ] },
  { id: 'health', label: 'Website Health', desc: 'Errors, DB, Chromium & checks', icon: ShieldAlert, groups: [
    { label: 'Diagnostics', tabs: [{ id: 'health', label: 'Errors & requirements', icon: ShieldAlert }] },
  ] },
] as const;

type SectionId = (typeof ADMIN_SECTIONS)[number]['id'];
type TabId = (typeof ADMIN_SECTIONS)[number]['groups'][number]['tabs'][number]['id'];
const sectionOf = (tab: TabId): SectionId => ADMIN_SECTIONS.find((s) => s.groups.some((g) => g.tabs.some((x) => x.id === tab)))!.id;
const firstTab = (sec: SectionId): TabId => ADMIN_SECTIONS.find((s) => s.id === sec)!.groups[0].tabs[0].id;
const isTab = (x: string): x is TabId => ADMIN_SECTIONS.some((s) => s.groups.some((g) => g.tabs.some((t) => t.id === x)));
const studioForService = (code: string): TabId =>
  code === 'SVC_BUSINESS_COMPAT' ? 'business'
    : code === 'SVC_BUSINESS_COMPLETE' ? 'bizreport'
      : code === 'SVC_DESTINY_MATRIX' ? 'destiny'
        : code === 'SVC_BIRTH_CHART' ? 'psychomatrix'
          : code === 'SVC_SIGNATURE' ? 'signature'
            : code === 'SVC_MOBILE_NUMBER' ? 'mobileadv'
              : code === 'SVC_BABY_NAME' ? 'babyname'
                : 'studio';

const ALL_TABS = ADMIN_SECTIONS.flatMap((s) =>
  s.groups.flatMap((g) => g.tabs.map((t) => ({ ...t, sectionLabel: s.label, groupLabel: g.label }))),
);

const ADMIN_ERRORS: Record<string, string> = {
  PLAN_CODE_EXISTS: 'A plan with this code already exists.', PLAN_IN_USE: 'This plan has orders or subscribers – deactivate it instead of deleting.', PLAN_NOT_FOUND: 'Plan not found.',
  FORBIDDEN: 'Admins only.',
};

function useMsg() {
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const wrap = async (fn: () => Promise<unknown>, ok = 'Saved') => { setMsg(null); try { await fn(); setMsg({ ok: true, text: ok }); } catch (e) { setMsg({ ok: false, text: e instanceof ApiError ? (ADMIN_ERRORS[e.body.error ?? ''] ?? e.message) : 'Something went wrong' }); } };
  const node = msg ? <p className={cn('text-sm', msg.ok ? 'text-success' : 'text-danger')} role="status">{msg.text}</p> : null;
  return { wrap, node };
}

export default function AdminPage() {
  const { me } = useApp();
  const [tab, setTabState] = React.useState<TabId>('overview');
  const [preloadedOrder, setPreloadedOrder] = React.useState<Order | null>(null);
  const [newMsgs, setNewMsgs] = React.useState(0);
  const [memberQs, setMemberQs] = React.useState(0);
  const [ordersToDo, setOrdersToDo] = React.useState(0);
  const [affToReview, setAffToReview] = React.useState(0);
  const [openErrors, setOpenErrors] = React.useState(0);
  const [jumpQuery, setJumpQuery] = React.useState('');

  const section = sectionOf(tab);
  // The open tab is kept in the address (#signature, #sales…) so a refresh or a bookmark returns to it.
  const setTab = React.useCallback((t: TabId) => {
    setTabState(t);
    setJumpQuery('');
    if (window.location.hash !== `#${t}`) window.history.replaceState(null, '', `#${t}`);
  }, []);

  React.useEffect(() => {
    const read = () => { const h = window.location.hash.slice(1); if (isTab(h)) setTabState(h); };
    read(); window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  React.useEffect(() => {
    if (me?.user?.role !== 'super_admin') return;
    api<{ counts: { new: number } }>('/api/admin/messages?status=new').then((r) => setNewMsgs(r.counts.new)).catch(() => {});
    api<{ counts: { pending: number } }>('/api/admin/member-care').then((r) => setMemberQs(r.counts.pending)).catch(() => {});
    api<{ orders: unknown[] }>('/api/admin/service-orders?status=paid').then((r) => setOrdersToDo(r.orders.length)).catch(() => {});
    api<{ totals: { affiliates: { pending: number } } }>('/api/admin/affiliates').then((r) => setAffToReview(r.totals.affiliates.pending)).catch(() => {});
    api<{ open: number }>('/api/admin/health?view=badge').then((r) => setOpenErrors(r.open)).catch(() => {});
  }, [me?.user?.role, tab]);

  React.useEffect(() => { if (me && (!me.user || me.user.role !== 'super_admin')) window.location.replace('/'); }, [me]);
  if (!me?.user || me.user.role !== 'super_admin') return null;

  const badge = (id: string) => (id === 'messages' ? newMsgs : id === 'membercare' ? memberQs : id === 'services' ? ordersToDo : id === 'affiliates' ? affToReview : id === 'health' ? openErrors : 0);
  const sectionBadge = (id: SectionId) => (id === 'orders' ? ordersToDo + newMsgs + memberQs : id === 'growth' ? affToReview : id === 'health' ? openErrors : 0);
  const Pill = ({ n }: { n: number }) => (n > 0 ? <span className="ml-auto rounded-full bg-gold px-1.5 text-[11px] font-bold text-[hsl(250_45%_10%)]">{n}</span> : null);
  const current = ADMIN_SECTIONS.find((s) => s.id === section)!;

  const q = jumpQuery.trim().toLowerCase();
  const jumpMatches = q ? ALL_TABS.filter((x) => `${x.label} ${x.sectionLabel} ${x.groupLabel} ${x.id}`.toLowerCase().includes(q)).slice(0, 8) : [];

  const openOrderInStudio = (ord: Order) => {
    setPreloadedOrder(ord);
    setTab(studioForService(ord.serviceCode));
  };

  return (
    <div className="container max-w-7xl py-6 sm:py-8">
      {/* Executive Header Bar */}
      <div className="glass mb-5 flex flex-col gap-4 rounded-xl border border-gold/30 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Acharya Control Center</p>
          <h1 className="mt-0.5 font-serif text-2xl font-bold sm:text-3xl">Admin Workspace</h1>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            <button type="button" onClick={() => setTab('services')} className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 transition', ordersToDo > 0 ? 'border-gold bg-gold/20 font-semibold text-gold' : 'border-border text-muted-foreground hover:border-gold/50')}>
              <Briefcase className="h-3 w-3" /> {ordersToDo} paid order{ordersToDo === 1 ? '' : 's'} waiting
            </button>
            <button type="button" onClick={() => setTab('membercare')} className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 transition', memberQs > 0 ? 'border-gold bg-gold/20 font-semibold text-gold' : 'border-border text-muted-foreground hover:border-gold/50')}>
              <MessageSquareQuote className="h-3 w-3" /> {memberQs} member Q&amp;A waiting
            </button>
            <button type="button" onClick={() => setTab('messages')} className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 transition', newMsgs > 0 ? 'border-gold bg-gold/20 font-semibold text-gold' : 'border-border text-muted-foreground hover:border-gold/50')}>
              <Inbox className="h-3 w-3" /> {newMsgs} unread message{newMsgs === 1 ? '' : 's'}
            </button>
            {affToReview > 0 && (
              <button type="button" onClick={() => setTab('affiliates')} className="inline-flex items-center gap-1 rounded-full border border-gold bg-gold/20 px-2.5 py-0.5 font-semibold text-gold">
                <Handshake className="h-3 w-3" /> {affToReview} affiliate review
              </button>
            )}
            <button type="button" onClick={() => setTab('health')} className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 transition', openErrors > 0 ? 'border-danger/60 bg-danger/15 font-semibold text-danger' : 'border-border text-muted-foreground hover:border-gold/50')}>
              <ShieldAlert className="h-3 w-3" /> {openErrors > 0 ? `${openErrors} open health error${openErrors === 1 ? '' : 's'}` : 'System healthy'}
            </button>
          </div>
        </div>

        {/* Quick Jump Command Search */}
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={jumpQuery}
            onChange={(e) => setJumpQuery(e.target.value)}
            placeholder="Quick jump (e.g. signature, telegram, gst)…"
            aria-label="Quick jump to admin tool"
            className="pl-9 pr-8"
          />
          {jumpQuery && (
            <button type="button" onClick={() => setJumpQuery('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
          {q && (
            <div className="absolute right-0 z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-gold/40 bg-background/95 shadow-2xl backdrop-blur">
              {jumpMatches.length > 0 ? jumpMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTab(m.id)}
                  className="flex w-full items-center gap-2.5 border-b border-border/40 px-3 py-2 text-left text-sm last:border-b-0 hover:bg-gold/15"
                >
                  <m.icon className="h-4 w-4 shrink-0 text-gold" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{m.label}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{m.sectionLabel} · {m.groupLabel}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              )) : <p className="p-3 text-xs text-muted-foreground">No matching admin section.</p>}
            </div>
          )}
        </div>
      </div>

      {/* Balanced 7-Workspace Switcher */}
      <nav aria-label="Admin sections" className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {ADMIN_SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setTab(firstTab(s.id))}
            aria-current={section === s.id ? 'page' : undefined}
            className={cn(
              'glass flex flex-col justify-between gap-2 rounded-xl border p-3.5 text-left transition',
              section === s.id ? 'border-gold bg-gold/15 shadow-lg shadow-gold/10' : 'border-transparent hover:border-gold/40',
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <s.icon className="h-5 w-5 shrink-0 text-gold" />
              <Pill n={sectionBadge(s.id)} />
            </div>
            <div>
              <span className="block text-sm font-semibold leading-tight">{s.label}</span>
              <span className="mt-0.5 hidden text-[11px] leading-snug text-muted-foreground sm:block">{s.desc}</span>
            </div>
          </button>
        ))}
      </nav>

      {/* Main Content Grid */}
      <div className={cn('grid gap-6', current.groups.length > 1 || current.groups[0].tabs.length > 1 ? 'lg:grid-cols-[240px_1fr]' : '')}>
        {(current.groups.length > 1 || current.groups[0].tabs.length > 1) && (
          <nav aria-label={`${current.label} menu`} className="glass flex gap-1 overflow-x-auto rounded-xl p-2 lg:sticky lg:top-20 lg:flex-col lg:self-start">
            {current.groups.map((g) => (
              <div key={g.label} className="flex gap-1 lg:mb-2 lg:flex-col">
                <p className="hidden px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground lg:block">{g.label}</p>
                {g.tabs.map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => setTab(x.id)}
                    aria-current={tab === x.id ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm transition',
                      tab === x.id ? 'border-l-2 border-gold bg-gold/20 font-semibold text-gold' : 'hover:bg-muted/70',
                    )}
                  >
                    <x.icon className="h-4 w-4 shrink-0 text-gold" />
                    <span className="truncate">{x.label}</span>
                    <Pill n={badge(x.id)} />
                  </button>
                ))}
              </div>
            ))}
          </nav>
        )}

        <div className="min-w-0">
          {tab === 'overview' && <><QuickLinks onOpen={setTab} ordersToDo={ordersToDo} newMsgs={newMsgs} /><PendingConsultations onOpenOrders={() => setTab('services')} onGenerateReport={openOrderInStudio} /><Overview onOpenReportHub={() => setTab('reports-hub')} /></>}
          {tab === 'reports-hub' && <ExecutiveReport onOpenTab={(t) => setTab(t)} />}
          {tab === 'visitors' && <VisitorAnalytics />}{tab === 'meta-ads' && <MetaAdsAdmin />}{tab === 'crm' && <CrmAdmin />}{tab === 'testimonials' && <TestimonialsAdmin />}{tab === 'analytics' && <AnalyticsAdmin />}{tab === 'membercare' && <MemberCareAdmin onCounts={setMemberQs} />}{tab === 'messages' && <MessagesTab onCounts={setNewMsgs} />}
          {tab === 'services' && <ServicesAdmin onGenerateReport={openOrderInStudio} />}{tab === 'queue' && <ReportQueueAdmin />}{tab === 'health' && <SiteHealth onOpen={(t) => setTab(t as TabId)} />}
          {tab === 'destiny' && <ChartReportStudio kind="destiny" preloadedOrder={preloadedOrder?.serviceCode === 'SVC_DESTINY_MATRIX' ? preloadedOrder : null} onClearPreloadedOrder={() => setPreloadedOrder(null)} />}
          {tab === 'psychomatrix' && <ChartReportStudio kind="psychomatrix" preloadedOrder={preloadedOrder?.serviceCode === 'SVC_BIRTH_CHART' ? preloadedOrder : null} onClearPreloadedOrder={() => setPreloadedOrder(null)} />}
          {tab === 'funnel' && <FunnelAdmin />}{tab === 'email-marketing' && <EmailMarketingAdmin />}{tab === 'studio' && <ReportStudio preloadedOrder={preloadedOrder} onClearPreloadedOrder={() => setPreloadedOrder(null)} />}
          {tab === 'signature' && <SignatureStudio preloadedOrder={preloadedOrder?.serviceCode === 'SVC_SIGNATURE' ? preloadedOrder : null} onClearPreloadedOrder={() => setPreloadedOrder(null)} />}
          {tab === 'business' && <BusinessStudio preloadedOrder={preloadedOrder?.serviceCode === 'SVC_BUSINESS_COMPAT' ? preloadedOrder : null} onClearPreloadedOrder={() => setPreloadedOrder(null)} />}
          {tab === 'bizreport' && <BusinessReportStudio preloadedOrder={preloadedOrder?.serviceCode === 'SVC_BUSINESS_COMPLETE' ? preloadedOrder : null} onClearPreloadedOrder={() => setPreloadedOrder(null)} />}
          {tab === 'angel' && <AngelFinderTab />}{tab === 'lucky' && <LuckyFinderTab />}{tab === 'namecalc' && <NameCalculatorTab />}
          {tab === 'mobileadv' && <MobileAdvancedStudio preloadedOrder={preloadedOrder?.serviceCode === 'SVC_MOBILE_NUMBER' ? preloadedOrder : null} onClearPreloadedOrder={() => setPreloadedOrder(null)} />}
          {tab === 'babyname' && <BabyNameStudio preloadedOrder={preloadedOrder?.serviceCode === 'SVC_BABY_NAME' ? preloadedOrder : null} onClearPreloadedOrder={() => setPreloadedOrder(null)} />}
          {tab === 'celebrity' && <CelebrityStudio />}{tab === 'sales' && <SalesReport />}{tab === 'pnl' && <ProfitLossReport />}{tab === 'users' && <UsersTab />}{tab === 'experts' && <ExpertsTab />}{tab === 'plans' && <PlansTab />}{tab === 'coupons' && <CouponsTab />}
          {tab === 'knowledge' && <KnowledgeTab />}{tab === 'themes' && <ThemesTab />}{tab === 'prompts' && <PromptsTab />}{tab === 'telegram' && <TelegramAdmin />}{tab === 'seller' && <SellerTab />}{tab === 'payments' && <PaymentReport />}
          {tab === 'affiliates' && <AffiliatesAdmin view="affiliates" />}{tab === 'affcommissions' && <AffiliatesAdmin view="commissions" />}{tab === 'affpayouts' && <AffiliatesAdmin view="payouts" />}{tab === 'affsettings' && <AffiliatesAdmin view="settings" />}
        </div>
      </div>
    </div>
  );
}

/** Live queue of paid consultations awaiting review or manual studio generation right on Overview. */
function PendingConsultations({ onOpenOrders, onGenerateReport }: { onOpenOrders: () => void; onGenerateReport: (ord: Order) => void }) {
  const [orders, setOrders] = React.useState<Order[] | null>(null);
  React.useEffect(() => {
    api<{ orders: Order[] }>('/api/admin/service-orders?status=paid')
      .then((r) => setOrders(r.orders))
      .catch(() => setOrders([]));
  }, []);
  if (!orders || orders.length === 0) return null;
  return (
    <section className="glass mb-6 rounded-xl border border-gold/40 bg-gold/5 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-gold">
            <Clock className="h-5 w-5" /> Paid Consultations Waiting ({orders.length})
          </h2>
          <p className="text-xs text-muted-foreground">Jump straight into a client&apos;s report generator or open Orders to approve &amp; deliver.</p>
        </div>
        <Button size="sm" variant="outline" onClick={onOpenOrders}>View all orders →</Button>
      </div>
      <div className="space-y-2">
        {orders.slice(0, 5).map((o) => {
          const client = o.details?.clientName || o.details?.currentName || o.payment?.billingName || 'Client';
          const paidAt = o.payment?.paidAt ? new Date(o.payment.paidAt).getTime() : new Date(o.createdAt).getTime();
          const minsElapsed = Math.max(0, Math.round((Date.now() - paidAt) / 60_000));
          const minsLeft = 180 - minsElapsed;
          return (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 bg-background/60 px-3.5 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="font-medium">
                  {client} <span className="ml-1 font-mono text-xs text-muted-foreground">· {o.serviceCode}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {minsLeft > 0 ? <span className="text-gold">Due in {Math.floor(minsLeft / 60)}h {minsLeft % 60}m</span> : <span className="font-semibold text-danger">Past 3h SLA ({Math.abs(minsLeft)}m)</span>}
                  {o.onHold ? ' · On hold' : ''}
                  {o.hasReportEn || o.hasReportHi ? ` · Stored: ${o.hasReportEn ? 'EN ' : ''}${o.hasReportHi ? 'HI' : ''}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="gold" onClick={() => onGenerateReport(o)}>
                  <Sparkles className="h-3.5 w-3.5" /> Generate Report
                </Button>
                <Button size="sm" variant="ghost" onClick={onOpenOrders}>Manage</Button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Dashboard shortcuts to the jobs the owner does most often. */
function QuickLinks({ onOpen, ordersToDo, newMsgs }: { onOpen: (t: TabId) => void; ordersToDo: number; newMsgs: number }) {
  const items: { id: TabId; label: string; note: string; icon: typeof FileText; n?: number }[] = [
    { id: 'services', label: 'Orders to deliver', note: ordersToDo ? `${ordersToDo} paid order${ordersToDo === 1 ? '' : 's'} waiting` : 'No paid orders waiting', icon: Briefcase, n: ordersToDo },
    { id: 'reports-hub', label: 'Operations report', note: 'Service SLA, Telegram & lead analytics', icon: Activity },
    { id: 'studio', label: 'Numerology studio', note: 'Complete, DOB, name, mobile, couple', icon: FileText },
    { id: 'signature', label: 'Signature analysis', note: 'Photo → EN & HI PDF', icon: PenLine },
    { id: 'mobileadv', label: 'Mobile + DOB report', note: 'Advanced mobile number PDF', icon: Smartphone },
    { id: 'babyname', label: 'Baby name analysis', note: 'Rank names by DOB → EN/HI PDF', icon: Baby },
    { id: 'telegram', label: 'Telegram bot', note: 'Client PDF delivery & Admin alerts', icon: Send },
    { id: 'messages', label: 'Messages', note: newMsgs ? `${newMsgs} unread` : 'Inbox clear', icon: Inbox, n: newMsgs },
    { id: 'meta-ads', label: 'Meta Ads analytics', note: 'Pixel, campaigns, funnel & ROAS', icon: Megaphone },
    { id: 'visitors', label: 'Visitor analytics', note: 'Live traffic, countries, sources & tools', icon: Globe2 },
    { id: 'sales', label: 'Sales & GST report', note: 'Revenue, GST returns, top customers', icon: BarChart3 },
  ];
  return (
    <div className="mb-6 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((x) => (
        <button key={x.id} type="button" onClick={() => onOpen(x.id)} className={cn('glass flex items-start gap-3 rounded-xl border p-3.5 text-left transition hover:-translate-y-0.5 hover:border-gold/60', x.n ? 'border-gold/60 bg-gold/5' : 'border-transparent')}>
          <span className="rounded-lg bg-gold/15 p-2 text-gold"><x.icon className="h-4 w-4 shrink-0" /></span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-sm font-semibold">{x.label}{x.n ? <Badge tone="gold">{x.n}</Badge> : null}</span>
            <span className="block truncate text-xs text-muted-foreground">{x.note}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

const Card = ({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) => (
  <section className={cn('glass rounded-xl p-5', className)}>{title && <h2 className="mb-4 text-xl font-semibold">{title}</h2>}{children}</section>
);

function Bars({ data }: { data: { label: string; value: number; display?: string }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="space-y-1.5">
      {data.map((d) => (
        <div key={d.label} className="grid grid-cols-[90px_1fr_80px] items-center gap-2 text-sm">
          <span className="truncate text-muted-foreground">{d.label}</span>
          <span className="h-3 rounded bg-muted"><span className="block h-3 rounded bg-gradient-to-r from-maroon to-gold" style={{ width: `${(d.value / max) * 100}%` }} /></span>
          <span className="text-right tabular-nums">{d.display ?? d.value}</span>
        </div>
      ))}
      {!data.length && <p className="text-sm text-muted-foreground">No data yet.</p>}
    </div>
  );
}

function Overview({ onOpenReportHub }: { onOpenReportHub: () => void }) {
  type O = { totals: Record<string, number>; byModule: { module: string; n: number }[]; byPlan: { plan: string; n: number; paise: number }[]; revenueByMonth: { month: string; paise: number }[]; reportsByDay: { day: string; n: number }[] };
  const [o, setO] = React.useState<O | null>(null);
  React.useEffect(() => { api<O>('/api/admin/overview').then(setO); }, []);
  if (!o) return <div className="h-40 animate-pulse rounded-xl bg-muted" />;
  const stats = [['Users', o.totals.users], ['Experts', o.totals.experts], ['Active Pro', o.totals.activePro], ['Client profiles', o.totals.profiles], ['Reports', o.totals.reports], ['Reports (30 days)', o.totals.reports30], ['Paid orders', o.totals.paid], ['Revenue', inr(o.totals.revenue)]];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-xl font-semibold">Business Snapshot</h2>
        <Button size="sm" variant="outline" onClick={onOpenReportHub} className="border-gold/50 text-gold hover:bg-gold/10">
          <Activity className="h-4 w-4" /> Open Service &amp; Operations Report →
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{stats.map(([k, v]) => <div key={k} className="glass rounded-xl border border-gold/20 p-4"><p className="text-xs uppercase tracking-wider text-muted-foreground">{k}</p><p className="mt-1 font-serif text-2xl font-bold text-gold">{v}</p></div>)}</div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Revenue by month"><Bars data={o.revenueByMonth.map((m) => ({ label: m.month, value: m.paise, display: inr(m.paise) }))} /></Card>
        <Card title="Popular report types"><Bars data={o.byModule.map((m) => ({ label: m.module, value: m.n }))} /></Card>
        <Card title="Sales by plan"><Bars data={o.byPlan.map((m) => ({ label: m.plan, value: m.paise, display: `${m.n} · ${inr(m.paise)}` }))} /></Card>
        <Card title="Reports – last 30 days"><Bars data={o.reportsByDay.slice(-10).map((m) => ({ label: m.day.slice(5), value: m.n }))} /></Card>
      </div>
    </div>
  );
}

function UsersTab() {
  type U = { id: string; email: string | null; phone: string | null; name: string | null; role: string; credits: number; disabledAt: string | null; proUntil: string | null; profiles: number; lastLoginAt: string | null };
  const [q, setQ] = React.useState('');
  const [rows, setRows] = React.useState<U[]>([]);
  const { wrap, node } = useMsg();
  const load = React.useCallback(() => api<{ users: U[] }>(`/api/admin/users?q=${encodeURIComponent(q)}`).then((r) => setRows(r.users)), [q]);
  React.useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h); }, [load]);
  const patch = (body: object) => wrap(async () => { await api('/api/admin/users', { method: 'PATCH', json: body }); await load(); });
  return (
    <Card title="Users">
      <Input placeholder="Search email, name or mobile…" value={q} onChange={(e) => setQ(e.target.value)} className="mb-4 max-w-sm" />
      {node}
      <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-sm">
        <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2">User</th><th>Role</th><th>Credits</th><th>Pro until</th><th>Clients</th><th>Actions</th></tr></thead>
        <tbody>{rows.map((u) => (
          <tr key={u.id} className={cn('border-b border-border/50', u.disabledAt && 'opacity-50')}>
            <td className="py-2"><b>{u.name ?? '—'}</b><br /><span className="text-xs text-muted-foreground">{u.email ?? u.phone}</span></td>
            <td><Select value={u.role} onChange={(e) => patch({ id: u.id, role: e.target.value })} className="h-8 w-32 text-xs"><option value="customer">customer</option><option value="expert">expert</option><option value="super_admin">super_admin</option></Select></td>
            <td className="tabular-nums">{u.credits}</td>
            <td className="text-xs">{u.proUntil && new Date(u.proUntil) > new Date() ? new Date(u.proUntil).toLocaleDateString('en-IN') : '—'}</td>
            <td>{u.profiles}</td>
            <td className="space-x-1 whitespace-nowrap">
              <Button size="sm" variant="ghost" onClick={() => patch({ id: u.id, addCredits: 1 })}>+1 credit</Button>
              <Button size="sm" variant="ghost" onClick={() => patch({ id: u.id, proDays: 30 })}>Pro 30d</Button>
              <Button size="sm" variant="ghost" className="text-danger" onClick={() => patch({ id: u.id, disabled: !u.disabledAt })}>{u.disabledAt ? 'Enable' : 'Disable'}</Button>
            </td>
          </tr>
        ))}</tbody>
      </table></div>
    </Card>
  );
}

const EMPTY_PLAN = { code: '', name: '', description: '', pricePaise: 49_900, intervalDays: null as number | null, credits: 1, active: true, sort: 10, features: { fullReports: false, whiteLabel: false, bulk: false, share: false, watermark: true, maxProfiles: 25 as number | null, mrpPaise: null as number | null, usdCents: null as number | null, usdMrpCents: null as number | null, questionLimit: null as number | null } };
type PlanRow = typeof EMPTY_PLAN & { usage?: { orders: number; paid: number; revenue: number; revenueUsd?: number; activeSubs: number } };
const FEATURE_LABELS: Record<string, string> = { fullReports: 'Full reports without credits', whiteLabel: 'White-label PDFs', bulk: 'Bulk import/export', share: 'Share links', watermark: 'Watermark on PDFs' };

function PlanForm({ p, onChange, isNew }: { p: PlanRow; onChange: (patch: Partial<PlanRow>) => void; isNew?: boolean }) {
  const taxable = Math.round(p.pricePaise / 1.18);
  const perMonth = p.intervalDays ? Math.round((p.pricePaise * 30) / p.intervalDays) : null;
  const realPrice = p.features.mrpPaise && p.features.mrpPaise > p.pricePaise ? p.features.mrpPaise : (p.pricePaise >= 100000 ? p.pricePaise * 2 : p.pricePaise * 2);
  const discountPaise = Math.max(0, realPrice - p.pricePaise);
  const discountPct = realPrice > 0 ? Math.round((discountPaise / realPrice) * 100) : 0;

  return (
    <div className="grid gap-3 md:grid-cols-6">
      <Field label="Code" hint={isNew ? 'A–Z, 0–9, _ (cannot change later)' : undefined}><Input value={p.code} disabled={!isNew} onChange={(e) => onChange({ code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') })} placeholder="GOLD_PACK" /></Field>
      <Field label="Name" className="md:col-span-2"><Input value={p.name} onChange={(e) => onChange({ name: e.target.value })} /></Field>
      <Field label="Offer Price ₹ (Selling, incl. GST)"><Input type="number" min={1} step="1" value={p.pricePaise / 100} onChange={(e) => onChange({ pricePaise: Math.round(Number(e.target.value) * 100) })} /></Field>
      <Field label="Real Price ₹ (MRP / Struck-through)" hint="Blank = auto 2×"><Input type="number" min={0} step="1" value={p.features.mrpPaise ? p.features.mrpPaise / 100 : ''} onChange={(e) => onChange({ features: { ...p.features, mrpPaise: e.target.value ? Math.round(Number(e.target.value) * 100) : null } })} placeholder="e.g. 999" /></Field>
      <Field label="Offer Price $ (outside India)" hint={STANDARD_USD[p.code] ? `Blank = standard $${STANDARD_USD[p.code][0] / 100}` : 'Blank = ₹ only'}><Input type="number" min={1} step="0.01" value={p.features.usdCents ? p.features.usdCents / 100 : ''} onChange={(e) => onChange({ features: { ...p.features, usdCents: e.target.value ? Math.round(Number(e.target.value) * 100) : null } })} placeholder={STANDARD_USD[p.code] ? String(STANDARD_USD[p.code][0] / 100) : 'e.g. 9.99'} /></Field>
      <Field label="Real Price $ (struck-through)" hint={STANDARD_USD[p.code] && !p.features.usdCents ? `Blank = standard $${STANDARD_USD[p.code][1] / 100}` : 'Blank = auto'}><Input type="number" min={0} step="0.01" value={p.features.usdMrpCents ? p.features.usdMrpCents / 100 : ''} onChange={(e) => onChange({ features: { ...p.features, usdMrpCents: e.target.value ? Math.round(Number(e.target.value) * 100) : null } })} placeholder="e.g. 19.99" /></Field>
      <Field label="Billing">
        <Select value={p.intervalDays === null ? 'once' : String(p.intervalDays)} onChange={(e) => onChange({ intervalDays: e.target.value === 'once' ? null : Number(e.target.value) })}>
          <option value="once">One-time</option><option value="30">Monthly (30 days)</option><option value="90">Quarterly (90 days)</option><option value="180">Half-yearly (180 days)</option><option value="365">Yearly (365 days)</option>
          {p.intervalDays !== null && ![30, 90, 180, 365].includes(p.intervalDays) && <option value={String(p.intervalDays)}>{p.intervalDays} days</option>}
        </Select>
      </Field>
      <Field label="Report credits"><Input type="number" min={0} value={p.credits} onChange={(e) => onChange({ credits: Math.max(0, Number(e.target.value)) })} /></Field>
      <Field label="Description (shown on pricing page)" className="md:col-span-4"><Input value={p.description} onChange={(e) => onChange({ description: e.target.value })} /></Field>
      <Field label="Max saved clients" hint="Blank = unlimited"><Input type="number" min={1} value={p.features.maxProfiles ?? ''} onChange={(e) => onChange({ features: { ...p.features, maxProfiles: e.target.value ? Number(e.target.value) : null } })} /></Field>
      <Field label="Display order"><Input type="number" min={0} value={p.sort} onChange={(e) => onChange({ sort: Number(e.target.value) })} /></Field>
      {p.code === 'MEMBER_ANNUAL' && (
        <Field label="Annual Q&A Limit" hint="Questions per year"><Input type="number" min={1} max={200} value={p.features.questionLimit ?? 12} onChange={(e) => onChange({ features: { ...p.features, questionLimit: e.target.value ? Number(e.target.value) : 12 } })} /></Field>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs md:col-span-6">
        {(['fullReports', 'whiteLabel', 'bulk', 'share', 'watermark'] as const).map((f) => <label key={f} className="flex items-center gap-1"><input type="checkbox" checked={p.features[f]} onChange={(e) => onChange({ features: { ...p.features, [f]: e.target.checked } })} />{FEATURE_LABELS[f]}</label>)}
        <label className="flex items-center gap-1 font-semibold"><input type="checkbox" checked={p.active} onChange={(e) => onChange({ active: e.target.checked })} />Active (shown on pricing page)</label>
      </div>
      <p className="text-xs text-muted-foreground md:col-span-6">
        1 · Real Price {inr(realPrice)} → 2 · Offer Price {inr(p.pricePaise)} ({discountPct}% OFF, Save {inr(discountPaise)}) · Taxable {inr(taxable)} + GST 18% {inr(p.pricePaise - taxable)}{perMonth ? ` · ≈ ${inr(perMonth)}/mo` : ''}{p.credits ? ` · ${inr(Math.round(p.pricePaise / p.credits))}/credit` : ''}
        {p.features.usdCents ? <> · <b>Outside India:</b> {formatMoney(planPrice(p, 'USD').real, 'USD')} → {formatMoney(p.features.usdCents, 'USD')} ({planPrice(p, 'USD').percent}% OFF)</> : <> · Outside India: shown in ₹ (no $ price set)</>}
      </p>
    </div>
  );
}

function PlansTab() {
  const [plans, setPlans] = React.useState<PlanRow[]>([]);
  const [draft, setDraft] = React.useState<PlanRow | null>(null);
  const { wrap, node } = useMsg();
  const load = () => api<{ plans: PlanRow[] }>('/api/admin/plans').then((r) => setPlans(r.plans));
  React.useEffect(() => { load(); }, []);
  const upd = (i: number, patch: Partial<PlanRow>) => setPlans(plans.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const body = ({ usage: _u, ...p }: PlanRow) => p;
  return (
    <Card title="Plans (prices include GST)">
      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="gold" onClick={() => setDraft({ ...EMPTY_PLAN, features: { ...EMPTY_PLAN.features } })}><Plus /> New plan</Button>
      </div>
      {node}
      {draft && (
        <div className="mb-6 rounded-md border border-gold/60 bg-gold/5 p-3">
          <p className="mb-3 font-semibold">New plan</p>
          <PlanForm p={draft} isNew onChange={(patch) => setDraft({ ...draft, ...patch })} />
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="gold" disabled={draft.code.length < 2 || draft.name.trim().length < 2} onClick={() => wrap(async () => { await api('/api/admin/plans', { method: 'POST', json: body(draft) }); setDraft(null); await load(); }, 'Plan created')}><Save /> Create plan</Button>
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
          </div>
        </div>
      )}
      <div className="space-y-4">{plans.map((p, i) => (
        <div key={p.code} className={cn('rounded-md border border-border p-3', !p.active && 'opacity-70')}>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-sm font-semibold">{p.code}</span>{p.active ? <Badge tone="good">active</Badge> : <Badge>hidden</Badge>}
            {p.usage && <span className="text-muted-foreground">{p.usage.paid} paid orders · {inr(p.usage.revenue)}{p.usage.revenueUsd ? ` + ${formatMoney(p.usage.revenueUsd, 'USD')}` : ''} revenue · {p.usage.activeSubs} active subscribers</span>}
          </div>
          <PlanForm p={p} onChange={(patch) => upd(i, patch)} />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={() => wrap(async () => { await api('/api/admin/plans', { method: 'PUT', json: body(p) }); await load(); })}><Save /> Save</Button>
            <Button size="sm" variant="outline" onClick={() => { setDraft({ ...body(p), code: `${p.code}_COPY`.slice(0, 30), name: `${p.name} (copy)`, active: false, features: { ...p.features } }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Copy /> Duplicate</Button>
            {p.usage && p.usage.orders + p.usage.activeSubs > 0
              ? <span className="self-center text-xs text-muted-foreground">Has orders – untick “Active” to retire it (kept for invoices).</span>
              : <Button size="sm" variant="ghost" className="text-danger" onClick={() => { if (window.confirm(`Delete plan ${p.code}? This cannot be undone.`)) wrap(async () => { await api(`/api/admin/plans?code=${encodeURIComponent(p.code)}`, { method: 'DELETE' }); await load(); }, 'Plan deleted'); }}><Trash2 /> Delete</Button>}
          </div>
        </div>
      ))}</div>
    </Card>
  );
}

function CouponsTab() {
  type C = { code: string; percentOff: number | null; amountOffPaise: number | null; maxUses: number | null; used: number; planCodes: string[] | null; expiresAt: string | null; active: boolean };
  const [rows, setRows] = React.useState<C[]>([]);
  const [f, setF] = React.useState({ code: '', kind: 'percent', value: 10, maxUses: '', expires: '', plans: '' });
  const { wrap, node } = useMsg();
  const load = () => api<{ coupons: C[] }>('/api/admin/coupons').then((r) => setRows(r.coupons));
  React.useEffect(() => { load(); }, []);
  return (
    <Card title="Coupons">
      <div className="mb-4 grid gap-3 md:grid-cols-6">
        <Field label="Code"><Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="DIWALI20" /></Field>
        <Field label="Type"><Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="percent">% off</option><option value="amount">₹ off</option></Select></Field>
        <Field label="Value"><Input type="number" value={f.value} onChange={(e) => setF({ ...f, value: Number(e.target.value) })} /></Field>
        <Field label="Max uses"><Input type="number" value={f.maxUses} onChange={(e) => setF({ ...f, maxUses: e.target.value })} /></Field>
        <Field label="Expires"><Input type="date" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} /></Field>
        <Field label="Plans (comma, blank = all)"><Input value={f.plans} onChange={(e) => setF({ ...f, plans: e.target.value.toUpperCase() })} /></Field>
      </div>
      <Button onClick={() => wrap(async () => {
        await api('/api/admin/coupons', { method: 'POST', json: {
          code: f.code, percentOff: f.kind === 'percent' ? f.value : null, amountOffPaise: f.kind === 'amount' ? Math.round(f.value * 100) : null,
          maxUses: f.maxUses ? Number(f.maxUses) : null, expiresAt: f.expires ? new Date(`${f.expires}T23:59:59+05:30`).toISOString() : null,
          planCodes: f.plans ? f.plans.split(',').map((s) => s.trim()).filter(Boolean) : null,
        } });
        await load();
      }, 'Coupon saved')}><Tag /> Save coupon</Button>
      <div className="mt-2">{node}</div>
      <table className="mt-4 w-full text-sm"><tbody>{rows.map((c) => (
        <tr key={c.code} className="border-b border-border/50">
          <td className="py-2 font-mono font-semibold">{c.code}</td><td>{c.percentOff ? `${c.percentOff}%` : inr(c.amountOffPaise ?? 0)}</td>
          <td>{c.used}{c.maxUses ? ` / ${c.maxUses}` : ''} used</td><td className="text-xs">{c.planCodes?.join(', ') ?? 'all plans'}</td>
          <td className="text-xs">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('en-IN') : 'no expiry'}</td>
          <td><Button size="sm" variant="ghost" onClick={() => wrap(async () => { await api('/api/admin/coupons', { method: 'PATCH', json: { code: c.code, active: !c.active } }); await load(); })}>{c.active ? <Badge tone="good">active</Badge> : <Badge>inactive</Badge>}</Button></td>
        </tr>
      ))}</tbody></table>
    </Card>
  );
}

function KnowledgeTab() {
  type E = { key: string; title: string; body: string; defaultBody: string; edited: boolean; custom: boolean; tags: string[] };
  const [lang, setLang] = React.useState('en');
  const [entries, setEntries] = React.useState<E[]>([]);
  const [q, setQ] = React.useState('');
  const [sel, setSel] = React.useState<E | null>(null);
  const { wrap, node } = useMsg();
  const load = React.useCallback(() => api<{ entries: E[] }>(`/api/admin/knowledge?lang=${lang}`).then((r) => setEntries(r.entries)), [lang]);
  React.useEffect(() => { load(); }, [load]);
  const shown = entries.filter((e) => !q || `${e.key} ${e.title} ${e.body}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Card title="Knowledge base – your interpretations">
      <p className="mb-3 text-sm text-muted-foreground">The report writer builds every section on these notes. Edits apply to new reports immediately (cached reports refresh automatically). Avoid digits in notes – numbers come from the calculations.</p>
      <div className="mb-3 flex flex-wrap gap-2"><Select value={lang} onChange={(e) => { setLang(e.target.value); setSel(null); }} className="w-36"><option value="en">English</option><option value="hi">Hindi</option><option value="hinglish">Hinglish</option></Select><Input placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Button variant="outline" onClick={() => setSel({ key: 'CUSTOM_', title: '', body: '', defaultBody: '', edited: false, custom: true, tags: [] })}>New entry</Button></div>
      <div className="grid gap-4 md:grid-cols-[260px_1fr]">
        <ul className="max-h-[520px] space-y-0.5 overflow-y-auto rounded-md border border-border p-1 text-sm">
          {shown.map((e) => <li key={e.key}><button onClick={() => setSel(e)} className={cn('flex w-full items-center justify-between rounded px-2 py-1 text-left', sel?.key === e.key ? 'bg-gold/20' : 'hover:bg-muted')}><span className="truncate font-mono text-xs">{e.key}</span>{e.edited && <Badge tone="gold">edited</Badge>}</button></li>)}
        </ul>
        {sel ? (
          <div className="space-y-3">
            <Field label="Key"><Input value={sel.key} disabled={!sel.custom || sel.edited} onChange={(e) => setSel({ ...sel, key: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') })} /></Field>
            <Field label="Title"><Input value={sel.title} onChange={(e) => setSel({ ...sel, title: e.target.value })} /></Field>
            <Field label="Interpretation"><textarea rows={8} className="w-full rounded-md border border-input bg-background/70 p-3 text-sm" value={sel.body} onChange={(e) => setSel({ ...sel, body: e.target.value })} /></Field>
            {sel.defaultBody && sel.body !== sel.defaultBody && <p className="text-xs text-muted-foreground"><b>Default:</b> {sel.defaultBody}</p>}
            <div className="flex gap-2">
              <Button onClick={() => wrap(async () => { await api('/api/admin/knowledge', { method: 'PUT', json: { key: sel.key, language: lang, title: sel.title, body: sel.body } }); await load(); })}><Save /> Save</Button>
              {sel.edited && <Button variant="ghost" onClick={() => wrap(async () => { await api(`/api/admin/knowledge?key=${sel.key}&lang=${lang}`, { method: 'DELETE' }); setSel(null); await load(); }, 'Reverted to default')}>Revert to default</Button>}
            </div>
            {node}
          </div>
        ) : <p className="text-sm text-muted-foreground">Select an entry to edit.</p>}
      </div>
    </Card>
  );
}

type Settings = { seller: Record<string, string>; themes: { defaultTheme: string; enabled: string[]; overrides: Record<string, { primary?: string; accent?: string; border?: string }> }; prompts: { extraStyleRules: string; sectionBriefs: Record<string, string> } };
function useSettings() {
  const [s, setS] = React.useState<Settings | null>(null);
  React.useEffect(() => { api<Settings>('/api/admin/settings').then(setS); }, []);
  return [s, setS] as const;
}

function ThemesTab() {
  const [s, setS] = useSettings();
  const { wrap, node } = useMsg();
  if (!s) return <div className="h-40 animate-pulse rounded-lg bg-muted" />;
  const th = s.themes;
  const setTh = (v: Partial<Settings['themes']>) => setS({ ...s, themes: { ...th, ...v } });
  return (
    <Card title="PDF themes">
      <div className="space-y-3">{THEMES.map((id) => (
        <div key={id} className="flex flex-wrap items-center gap-4 rounded-md border border-border p-3 text-sm">
          <label className="flex w-48 items-center gap-2"><input type="checkbox" checked={th.enabled.includes(id)} onChange={(e) => setTh({ enabled: e.target.checked ? [...th.enabled, id] : th.enabled.filter((x) => x !== id) })} />{id}</label>
          <label className="flex items-center gap-2"><input type="radio" name="def" checked={th.defaultTheme === id} onChange={() => setTh({ defaultTheme: id })} />default</label>
          {(['primary', 'accent', 'border'] as const).map((c) => (
            <label key={c} className="flex items-center gap-1 text-xs">{c}<input type="color" value={th.overrides[id]?.[c] ?? '#888888'} onChange={(e) => setTh({ overrides: { ...th.overrides, [id]: { ...(th.overrides[id] ?? {}), [c]: e.target.value } } })} /></label>
          ))}
          {th.overrides[id] && <Button size="sm" variant="ghost" onClick={() => { const o = { ...th.overrides }; delete o[id]; setTh({ overrides: o }); }}>reset colours</Button>}
        </div>
      ))}</div>
      <Button className="mt-4" onClick={() => wrap(() => api('/api/admin/settings', { method: 'PUT', json: { key: 'themes', value: th } }))}><Save /> Save themes</Button>
      <div className="mt-2">{node}</div>
    </Card>
  );
}

function PromptsTab() {
  const [s, setS] = useSettings();
  const { wrap, node } = useMsg();
  const [section, setSection] = React.useState('intro');
  if (!s) return <div className="h-40 animate-pulse rounded-lg bg-muted" />;
  const p = s.prompts;
  return (
    <Card title="Report writer – prompt templates">
      <Field label="House style rules (added to the writer's style guide)" hint="Example: Always begin remedies with a Ganesh vandana. Prefer 'upay' over 'remedy' in Hinglish.">
        <textarea rows={6} className="w-full rounded-md border border-input bg-background/70 p-3 text-sm" value={p.extraStyleRules} onChange={(e) => setS({ ...s, prompts: { ...p, extraStyleRules: e.target.value } })} />
      </Field>
      <div className="mt-4 grid gap-3 md:grid-cols-[200px_1fr]">
        <Select value={section} onChange={(e) => setSection(e.target.value)}>{SECTIONS.map((x) => <option key={x} value={x}>{x}{p.sectionBriefs[x] ? ' ✎' : ''}</option>)}</Select>
        <textarea rows={4} placeholder="Leave blank to use the built-in brief for this section." className="w-full rounded-md border border-input bg-background/70 p-3 text-sm" value={p.sectionBriefs[section] ?? ''}
          onChange={(e) => { const b = { ...p.sectionBriefs, [section]: e.target.value }; if (!e.target.value) delete b[section]; setS({ ...s, prompts: { ...p, sectionBriefs: b } }); }} />
      </div>
      <Button className="mt-4" onClick={() => wrap(() => api('/api/admin/settings', { method: 'PUT', json: { key: 'prompts', value: p } }))}><Save /> Save prompts</Button>
      <div className="mt-2">{node}</div>
    </Card>
  );
}

function SellerTab() {
  const [s, setS] = useSettings();
  const { wrap, node } = useMsg();
  if (!s) return <div className="h-40 animate-pulse rounded-lg bg-muted" />;
  const v = s.seller;
  const fields: [string, string][] = [['legalName', 'Legal business name'], ['gstin', 'GSTIN (optional)'], ['address', 'Registered address'], ['state', 'State'], ['stateCode', 'State code (2 digits)'], ['sac', 'SAC code (optional, confirm with your CA)'], ['email', 'Billing email'], ['phone', 'Phone'], ['invoicePrefix', 'Invoice prefix']];
  return (
    <Card title="Invoice settings (GSTIN optional)">
      <p className="mb-3 text-xs text-muted-foreground">Leave GSTIN blank if not GST-registered — client receipts &amp; invoices still generate cleanly without GSTIN.</p>
      <div className="grid gap-3 md:grid-cols-2">{fields.map(([k, label]) => <Field key={k} label={label}><Input value={v[k] ?? ''} onChange={(e) => setS({ ...s, seller: { ...v, [k]: e.target.value } })} placeholder={k === 'gstin' ? 'Optional – leave blank if not GST registered' : undefined} /></Field>)}</div>
      <Button className="mt-4" onClick={() => wrap(() => api('/api/admin/settings', { method: 'PUT', json: { key: 'seller', value: v } }))}><Save /> Save</Button>
      <div className="mt-2">{node}</div>
    </Card>
  );
}

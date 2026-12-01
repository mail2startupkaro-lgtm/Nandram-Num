'use client';
import * as React from 'react';
import { Bot, CheckCircle2, Eye, EyeOff, RefreshCw, Save, Send, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { api, ApiError } from '@/lib/client/api';
import type { TelegramSettings } from '@/lib/admin/settings';

const EMPTY_TG: TelegramSettings = {
  enabled: false,
  botToken: '',
  botUsername: '',
  adminChatId: '',
  webhookSecret: '',
  notifyClient: true,
  notifyAdmin: true,
};

/** Admin → Report setup → Telegram bot: configure automated PDF delivery to clients & admin. */
export function TelegramAdmin() {
  const [form, setForm] = React.useState<TelegramSettings>(EMPTY_TG);
  const [loading, setLoading] = React.useState(true);
  const [showToken, setShowToken] = React.useState(false);
  const [busy, setBusy] = React.useState<'save' | 'webhook' | 'test' | null>(null);
  const [status, setStatus] = React.useState<{ ok: boolean; text: string } | null>(null);

  React.useEffect(() => {
    api<{ telegram: TelegramSettings }>('/api/admin/settings')
      .then((res) => setForm({ ...EMPTY_TG, ...res.telegram }))
      .catch((e) => setStatus({ ok: false, text: e instanceof ApiError ? e.message : 'Failed to load Telegram settings' }))
      .finally(() => setLoading(false));
  }, []);

  const saveSettings = async (override?: TelegramSettings) => {
    const payload = override ?? form;
    await api('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ key: 'telegram', value: payload }),
    });
  };

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy('save');
    setStatus(null);
    try {
      await saveSettings();
      setStatus({ ok: true, text: 'Telegram settings saved.' });
    } catch (err) {
      setStatus({ ok: false, text: err instanceof ApiError ? err.message : 'Could not save settings.' });
    } finally {
      setBusy(null);
    }
  };

  const onSetupWebhook = async () => {
    setBusy('webhook');
    setStatus(null);
    try {
      await saveSettings({ ...form, enabled: true });
      const res = await api<{ ok: true; botUsername: string; webhookUrl: string }>('/api/admin/telegram', {
        method: 'POST',
        body: JSON.stringify({ action: 'setup_webhook', origin: window.location.origin }),
      });
      setForm((prev) => ({ ...prev, enabled: true, botUsername: res.botUsername }));
      setStatus({ ok: true, text: `Bot @${res.botUsername} verified and webhook registered at ${res.webhookUrl}` });
    } catch (err) {
      setStatus({ ok: false, text: err instanceof ApiError ? err.message : 'Webhook setup failed.' });
    } finally {
      setBusy(null);
    }
  };

  const onTestAdmin = async () => {
    setBusy('test');
    setStatus(null);
    try {
      await saveSettings();
      await api('/api/admin/telegram', {
        method: 'POST',
        body: JSON.stringify({ action: 'test_admin' }),
      });
      setStatus({ ok: true, text: 'Test message delivered to Admin Chat ID.' });
    } catch (err) {
      setStatus({ ok: false, text: err instanceof ApiError ? err.message : 'Failed to send test message.' });
    } finally {
      setBusy(null);
    }
  };

  const generateSecret = () => {
    const bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    const secret = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    setForm((prev) => ({ ...prev, webhookSecret: secret }));
  };

  if (loading) return <div className="glass h-48 animate-pulse rounded-lg" aria-busy="true" />;

  return (
    <form onSubmit={onSave} className="glass space-y-5 rounded-xl border border-gold/30 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-gold">
            <Bot className="h-5 w-5" /> Telegram Bot Delivery
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Automatically deliver EN &amp; HI numerology PDFs directly to connected clients on Telegram and forward every generated report copy to your Admin Telegram chat.
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
            className="h-4 w-4 accent-gold"
          />
          Enable Telegram Delivery
        </label>
      </div>

      <div className="rounded-lg border border-gold/25 bg-gold/5 p-3.5 text-xs text-muted-foreground space-y-1">
        <p className="font-semibold text-foreground">Quick Setup Guide:</p>
        <p>1. Open <strong>@BotFather</strong> in Telegram, run <code>/newbot</code>, and copy the Bot Token below.</p>
        <p>2. Click <strong>Detect Bot &amp; Register Webhook</strong> — this verifies the token, fills your Bot Username, and connects live updates.</p>
        <p>3. Open your new bot in Telegram and send <code>/id</code> — copy the numeric Chat ID it replies with into <strong>Admin Chat ID</strong>, then click <strong>Send Test Message to Admin</strong>.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Bot Token (from @BotFather)">
          <div className="flex gap-2">
            <Input
              type={showToken ? 'text' : 'password'}
              value={form.botToken}
              onChange={(e) => setForm((p) => ({ ...p, botToken: e.target.value }))}
              placeholder="1234567890:AAH..."
              autoComplete="off"
            />
            <Button type="button" variant="outline" onClick={() => setShowToken((v) => !v)} title={showToken ? 'Hide token' : 'Show token'}>
              {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>
        </Field>

        <Field label="Bot Username (without @)">
          <Input
            value={form.botUsername}
            onChange={(e) => setForm((p) => ({ ...p, botUsername: e.target.value.replace(/^@/, '') }))}
            placeholder="myNumerologistBot"
          />
        </Field>

        <Field label="Admin / Acharya Chat ID (send /id to your bot)">
          <Input
            value={form.adminChatId}
            onChange={(e) => setForm((p) => ({ ...p, adminChatId: e.target.value }))}
            placeholder="123456789"
          />
        </Field>

        <Field label="Webhook Secret (optional, recommended)">
          <div className="flex gap-2">
            <Input
              value={form.webhookSecret}
              onChange={(e) => setForm((p) => ({ ...p, webhookSecret: e.target.value }))}
              placeholder="Random hex secret"
            />
            <Button type="button" variant="outline" onClick={generateSecret} title="Generate random secret">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </Field>
      </div>

      <div className="grid gap-3 rounded-lg border border-border/60 bg-background/40 p-3.5 sm:grid-cols-2">
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={form.notifyClient}
            onChange={(e) => setForm((p) => ({ ...p, notifyClient: e.target.checked }))}
            className="mt-1 h-4 w-4 accent-gold"
          />
          <span>
            <strong className="block text-foreground">Deliver PDFs to Client</strong>
            <span className="text-xs text-muted-foreground">When a client links their Telegram account, send EN &amp; HI PDF files automatically on completion.</span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={form.notifyAdmin}
            onChange={(e) => setForm((p) => ({ ...p, notifyAdmin: e.target.checked }))}
            className="mt-1 h-4 w-4 accent-gold"
          />
          <span>
            <strong className="block text-foreground">Forward Copies to Admin Chat</strong>
            <span className="text-xs text-muted-foreground">Send every delivered report PDF &amp; order summary to Admin Chat ID as an instant backup &amp; alert.</span>
          </span>
        </label>
      </div>

      {status && (
        <p role="status" className={`flex items-center gap-2 rounded-md p-3 text-sm ${status.ok ? 'bg-success/15 text-success' : 'bg-danger/10 text-danger'}`}>
          {status.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{status.text}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button type="submit" variant="gold" disabled={!!busy}>
          <Save className="h-4 w-4" /> {busy === 'save' ? 'Saving…' : 'Save settings'}
        </Button>
        <Button type="button" variant="outline" disabled={!!busy || !form.botToken.trim()} onClick={onSetupWebhook}>
          <ShieldCheck className="h-4 w-4" /> {busy === 'webhook' ? 'Connecting…' : 'Detect Bot & Register Webhook'}
        </Button>
        <Button type="button" variant="outline" disabled={!!busy || !form.botToken.trim() || !form.adminChatId.trim()} onClick={onTestAdmin}>
          <Send className="h-4 w-4" /> {busy === 'test' ? 'Sending…' : 'Send Test Message to Admin'}
        </Button>
      </div>
    </form>
  );
}

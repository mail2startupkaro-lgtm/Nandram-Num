/**
 * Automated Server-Side Meta Conversions API (CAPI v21.0) & Automation Audit Tables.
 * Fires Purchase, InitiateCheckout, Lead & ViewContent directly from server to Meta Graph API
 * with SHA-256 normalized user_data + event_id deduplication. Never throws or blocks user flows.
 */
import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { getSetting } from '@/lib/admin/settings';
import { getDb, type Db } from '@/lib/db/client';
import type { Payment, User } from '@/lib/db/schema';

const g = globalThis as unknown as { __metaAutoTablesReady?: Promise<void> };

export function ensureMetaAutomationTables(db: Db = getDb()): Promise<void> {
  if (!g.__metaAutoTablesReady) {
    g.__metaAutoTablesReady = (async () => {
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS meta_capi_logs (
          id bigserial PRIMARY KEY,
          event_name varchar(40) NOT NULL,
          event_id varchar(80) NOT NULL,
          status varchar(20) NOT NULL,
          value numeric(12,2),
          currency varchar(6),
          order_id varchar(80),
          pixel_id varchar(32),
          error text,
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS meta_capi_logs_created_idx ON meta_capi_logs (created_at DESC)`);
      await db.execute(sql`
        CREATE TABLE IF NOT EXISTS meta_automation_logs (
          id bigserial PRIMARY KEY,
          mode varchar(16) NOT NULL,
          target_type varchar(20) NOT NULL,
          target_id varchar(64),
          target_name varchar(160) NOT NULL,
          action varchar(32) NOT NULL,
          reason text NOT NULL,
          applied boolean NOT NULL DEFAULT false,
          error text,
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `);
      await db.execute(sql`CREATE INDEX IF NOT EXISTS meta_auto_logs_created_idx ON meta_automation_logs (created_at DESC)`);
    })().catch((e) => {
      g.__metaAutoTablesReady = undefined;
      throw e;
    });
  }
  return g.__metaAutoTablesReady;
}

export const sha256Norm = (raw?: string | null): string | undefined => {
  const s = (raw ?? '').trim().toLowerCase();
  if (!s) return undefined;
  return createHash('sha256').update(s).digest('hex');
};

export const sha256Phone = (raw?: string | null): string | undefined => {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (digits.length < 7) return undefined;
  return createHash('sha256').update(digits).digest('hex');
};

export function readCookie(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) {
      const v = rest.join('=').trim();
      return v ? decodeURIComponent(v) : undefined;
    }
  }
  return undefined;
}

export type CapiEventName = 'Purchase' | 'InitiateCheckout' | 'Lead' | 'ViewContent' | 'Contact';

export interface SendCapiInput {
  eventName: CapiEventName;
  eventId: string;
  eventSourceUrl?: string;
  actionSource?: 'website' | 'system_generated';
  value?: number;
  currency?: string;
  contentIds?: string[];
  contentName?: string;
  orderId?: string;
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
  state?: string | null;
  country?: string | null;
  clientIp?: string | null;
  userAgent?: string | null;
  fbp?: string;
  fbc?: string;
  testEventCode?: string;
  /** Log even if CAPI token is missing (used by Admin Test CAPI). */
  forceLog?: boolean;
}

export interface SendCapiResult {
  ok: boolean;
  status: 'sent' | 'skipped' | 'error';
  eventsReceived?: number;
  error?: string;
}

export async function sendMetaCapiEvent(
  input: SendCapiInput,
  db: Db = getDb(),
  fetchImpl: typeof fetch = fetch,
): Promise<SendCapiResult> {
  const [metaAds, metaAuto] = await Promise.all([
    getSetting('metaAds', db),
    getSetting('metaAutomation', db).catch(() => null),
  ]);

  const pixelId = (metaAds.pixelId || '1477514531261423').replace(/\D/g, '');
  const token = metaAds.capiToken.trim();
  if (!metaAds.enabled || !pixelId || !token) {
    if (input.forceLog) {
      await ensureMetaAutomationTables(db).catch(() => {});
      await db.execute(sql`
        INSERT INTO meta_capi_logs (event_name, event_id, status, value, currency, order_id, pixel_id, error)
        VALUES (${input.eventName}, ${input.eventId}, 'skipped', ${input.value ?? null}, ${input.currency ?? null}, ${input.orderId ?? null}, ${pixelId}, ${!token ? 'CAPI access token not set' : 'Meta Pixel disabled'})
      `).catch(() => {});
    }
    return { ok: false, status: 'skipped', error: !token ? 'CAPI access token not configured' : 'Meta Pixel disabled' };
  }

  await ensureMetaAutomationTables(db).catch(() => {});

  const em = sha256Norm(input.email);
  const ph = sha256Phone(input.phone);
  const fn = sha256Norm(input.firstName?.split(/\s+/)[0]);
  const st = sha256Norm(input.state);
  const country = sha256Norm(input.country);

  const userData: Record<string, unknown> = {};
  if (em) userData.em = [em];
  if (ph) userData.ph = [ph];
  if (fn) userData.fn = [fn];
  if (st) userData.st = [st];
  if (country) userData.country = [country];
  if (input.clientIp) userData.client_ip_address = input.clientIp;
  if (input.userAgent) userData.client_user_agent = input.userAgent;
  if (input.fbp) userData.fbp = input.fbp;
  if (input.fbc) userData.fbc = input.fbc;

  const customData: Record<string, unknown> = {};
  if (typeof input.value === 'number' && Number.isFinite(input.value)) customData.value = Math.round(input.value * 100) / 100;
  if (input.currency) customData.currency = input.currency;
  if (input.contentIds?.length) {
    customData.content_ids = input.contentIds;
    customData.content_type = 'product';
  }
  if (input.contentName) customData.content_name = input.contentName;
  if (input.orderId) customData.order_id = input.orderId;

  const body: Record<string, unknown> = {
    data: [
      {
        event_name: input.eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: input.eventId,
        action_source: input.actionSource ?? 'website',
        ...(input.eventSourceUrl ? { event_source_url: input.eventSourceUrl } : {}),
        user_data: userData,
        ...(Object.keys(customData).length ? { custom_data: customData } : {}),
      },
    ],
  };

  const testCode = (input.testEventCode ?? metaAuto?.testEventCode ?? '').trim();
  if (testCode) body.test_event_code = testCode;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetchImpl(
      `https://graph.facebook.com/v21.0/${pixelId}/events?access_token=${encodeURIComponent(token)}`,
      { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal },
    );
    clearTimeout(timer);

    const parsed = (await res.json().catch(() => ({}))) as { events_received?: number; error?: { message?: string } };
    if (!res.ok || parsed.error) {
      const msg = parsed.error?.message || `HTTP ${res.status}`;
      await db.execute(sql`
        INSERT INTO meta_capi_logs (event_name, event_id, status, value, currency, order_id, pixel_id, error)
        VALUES (${input.eventName}, ${input.eventId}, 'error', ${input.value ?? null}, ${input.currency ?? null}, ${input.orderId ?? null}, ${pixelId}, ${msg.slice(0, 400)})
      `).catch(() => {});
      return { ok: false, status: 'error', error: msg };
    }

    await db.execute(sql`
      INSERT INTO meta_capi_logs (event_name, event_id, status, value, currency, order_id, pixel_id, error)
      VALUES (${input.eventName}, ${input.eventId}, 'sent', ${input.value ?? null}, ${input.currency ?? null}, ${input.orderId ?? null}, ${pixelId}, ${testCode ? `test:${testCode}` : null})
    `).catch(() => {});
    return { ok: true, status: 'sent', eventsReceived: parsed.events_received ?? 1 };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'CAPI network error';
    await db.execute(sql`
      INSERT INTO meta_capi_logs (event_name, event_id, status, value, currency, order_id, pixel_id, error)
      VALUES (${input.eventName}, ${input.eventId}, 'error', ${input.value ?? null}, ${input.currency ?? null}, ${input.orderId ?? null}, ${pixelId}, ${msg.slice(0, 400)})
    `).catch(() => {});
    return { ok: false, status: 'error', error: msg };
  }
}

/** Fires server-side Meta Purchase CAPI event cleanly when an order is marked paid. */
export async function trackPurchaseCapi(
  payment: Pick<Payment, 'planCode' | 'amountPaise' | 'currency' | 'gatewayOrderId' | 'billingName' | 'billingState'>,
  buyer: Pick<User, 'name' | 'email' | 'phone'> | null | undefined,
  db: Db = getDb(),
  fetchImpl: typeof fetch = fetch,
): Promise<SendCapiResult> {
  const cur = payment.currency === 'USD' ? 'USD' : 'INR';
  return sendMetaCapiEvent(
    {
      eventName: 'Purchase',
      eventId: `purchase_${payment.gatewayOrderId}`,
      orderId: payment.gatewayOrderId,
      value: Math.round(payment.amountPaise) / 100,
      currency: cur,
      contentIds: [payment.planCode],
      contentName: payment.planCode,
      email: buyer?.email,
      phone: buyer?.phone,
      firstName: payment.billingName || buyer?.name,
      state: payment.billingState,
      country: payment.billingState === 'Outside India' ? undefined : 'IN',
      actionSource: 'website',
    },
    db,
    fetchImpl,
  );
}

export async function listRecentCapiLogs(db: Db = getDb(), limit = 25) {
  await ensureMetaAutomationTables(db);
  const res = await db.execute(sql`
    SELECT id::int, event_name AS "eventName", event_id AS "eventId", status, value::float, currency, order_id AS "orderId", pixel_id AS "pixelId", error, created_at AS "createdAt"
    FROM meta_capi_logs ORDER BY created_at DESC LIMIT ${limit}
  `);
  return res.rows as {
    id: number;
    eventName: string;
    eventId: string;
    status: string;
    value: number | null;
    currency: string | null;
    orderId: string | null;
    pixelId: string | null;
    error: string | null;
    createdAt: string;
  }[];
}

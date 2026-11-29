/**
 * Own server (Oracle Cloud, VPS): many cloud VMs have no working IPv6 route, but Google / Supabase / payment APIs
 * publish IPv6 addresses first. Prefer IPv4 so outgoing calls (Gemini AI, email, SMS, Cashfree) do not fail with
 * "fetch failed (ENETUNREACH / ETIMEDOUT)".
 */
import dns from 'node:dns';
import net from 'node:net';
if (!process.env.VERCEL) {
  try { dns.setDefaultResultOrder('ipv4first'); } catch { /* older Node */ }
  try { (net as unknown as { setDefaultAutoSelectFamily?: (v: boolean) => void }).setDefaultAutoSelectFamily?.(true); } catch { /* older Node */ }
}

/**
 * Node.js server only: every 5 minutes, deliver purchased-service reports whose 3-hour mark has passed without the
 * numerologist's approval (English + Hindi, then SMS + email). Not used on Vercel (serverless) – there the cron
 * endpoint runs it. Turn it off with AUTO_DELIVERY_TIMER=off.
 */
const g = globalThis as typeof globalThis & { __mnDeliveryTimer?: ReturnType<typeof setInterval> };
if (!process.env.VERCEL && process.env.AUTO_DELIVERY_TIMER !== 'off' && process.env.DATABASE_URL && !g.__mnDeliveryTimer) {
  const tick = () => {
    import('@/lib/server/service-delivery-run')
      .then(({ runDueDeliveries }) => runDueDeliveries({ budgetMs: 280_000 }))
      .catch((e) => console.error('[delivery] timer:', e instanceof Error ? e.message : e));
  };
  g.__mnDeliveryTimer = setInterval(tick, 5 * 60_000);
  setTimeout(tick, 30_000); // first check shortly after start
}
export {};

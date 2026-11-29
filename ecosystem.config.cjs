/**
 * PM2 process file for the Oracle Cloud server.
 *   npm ci && npm run build && npm run db:migrate
 *   pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
 * The app reads its settings from .env.production (or .env.local) in this folder – see deploy/ORACLE-DEPLOY.md.
 */
module.exports = {
  apps: [
    {
      name: 'numerology',
      cwd: __dirname,
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000 -H 127.0.0.1',
      instances: 1, // keep 1: the report-delivery timer and the in-memory rate limits must run once
      exec_mode: 'fork',
      max_memory_restart: '1500M',
      env: {
        NODE_ENV: 'production',
        // Prefer IPv4 for outgoing calls (Gemini, Supabase, Cashfree) – Oracle VMs often have no IPv6 route.
        NODE_OPTIONS: '--dns-result-order=ipv4first --max-old-space-size=1536',
        AUTO_DELIVERY_TIMER: 'on',
      },
      time: true,
      out_file: './logs/out.log',
      error_file: './logs/error.log',
    },
  ],
};

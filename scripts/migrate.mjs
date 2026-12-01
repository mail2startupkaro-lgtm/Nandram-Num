/** Pure Node migration runner (no tsx needed on the production server). */
import path from 'node:path';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

const url = process.env.DATABASE_URL?.replace(/\r/g, '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
if (!url) {
  console.log('DATABASE_URL is not set – skipping migration.');
  process.exit(0);
}
const ssl = /sslmode=require|supabase\.co|neon\.tech/.test(url) ? { rejectUnauthorized: false } : undefined;
const pool = new pg.Pool({ connectionString: url, max: 2, connectionTimeoutMillis: 10_000, ssl });
try {
  await migrate(drizzle(pool), { migrationsFolder: path.join(process.cwd(), 'drizzle') });
  console.log('Migrations applied.');
} finally {
  await pool.end();
}

#!/usr/bin/env bash
# Runs ON the Oracle server (called by .github/workflows/deploy-oracle.yml). Swaps in the site that GitHub built
# and restarts the app – about 10–30 seconds. The server's own .env.production is kept untouched.
set -euo pipefail
APP_DIR="${APP_DIR:-/var/www/numerology-saas}"
cd "$APP_DIR"

rm -rf .deploy && mkdir -p .deploy
tar -xzf /tmp/release.tgz -C .deploy

# Packages are reinstalled only when package-lock.json changed (that is the slow part, so skip it when possible).
if [ ! -d node_modules ] || ! cmp -s .deploy/package-lock.json package-lock.json; then
  echo "== package-lock changed – installing packages"
  cp .deploy/package.json .deploy/package-lock.json .
  npm ci --omit=dev --no-audit --no-fund
else
  echo "== packages unchanged – skipping npm ci"
fi

cp .deploy/next.config.mjs .deploy/ecosystem.config.cjs .
rm -rf public drizzle && mv .deploy/public .deploy/drizzle .
if [ -f .deploy/scripts/migrate.mjs ]; then
  mkdir -p scripts && cp .deploy/scripts/migrate.mjs scripts/migrate.mjs
fi
rm -rf .next.old
[ -d .next ] && mv .next .next.old
mv .deploy/.next .next
mkdir -p logs

ENV_FILE=""
[ -f .env.production ] && ENV_FILE=".env.production"
[ -z "$ENV_FILE" ] && [ -f .env.local ] && ENV_FILE=".env.local"
if [ -n "$ENV_FILE" ] && [ -f scripts/migrate.mjs ]; then
  echo "== applying database migrations using $ENV_FILE"
  node --dns-result-order=ipv4first --env-file="$ENV_FILE" scripts/migrate.mjs
fi

if pm2 describe numerology >/dev/null 2>&1; then
  pm2 reload numerology --update-env
else
  pm2 start ecosystem.config.cjs
fi
pm2 save
rm -rf .deploy .next.old /tmp/release.tgz
echo "== deployed $(date)"

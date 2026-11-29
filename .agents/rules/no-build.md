---
trigger: always_on
description: Never run a production build to check changes
---


## Do NOT run a production build after every change
- Never run `npm run build`, `next build` or `npx next build` to check a change. It prerenders every page
  ("Generating static pages", hundreds of blog / service pages) and takes many minutes.
- Run `npm run build` ONLY when the user explicitly asks to build or deploy.

## How to check a change instead
1. Type check: `npx tsc --noEmit` (or `npm run typecheck`).
2. Tests, only for the area you changed: `npx vitest run tests/<file>.test.ts`.
3. To see the page: keep `npm run dev` running – it reloads changed files instantly. Do not stop and restart it.

## Publishing / deploying (IMPORTANT – this is what made updates take hours)
- Never SSH into the Oracle server, and never run `npm ci`, `npm run build`, `pm2` or `git pull` on it.
- Never wait for or watch a deployment.
- To publish: only `git add -A && git commit -m "<short note>" && git push origin main` (or tell the user to run PUBLISH.bat).
  GitHub Actions (.github/workflows/deploy-oracle.yml) builds the site and deploys it to Oracle automatically.
- Publish once at the end of a batch of changes, not after every small edit, and only when the user asks.

## Other
- Do not start a second dev server if one is already running on port 3000.
- Do not delete `.next`, `node_modules` or `package-lock.json` unless asked.

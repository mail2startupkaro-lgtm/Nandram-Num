# Running myNumerologist.com on Oracle Cloud (instead of Vercel)

Vercel did several things automatically. On your own Oracle server you must do them yourself. Each missing step
shows up as an error in **Admin → Website Health**.

| Vercel did this automatically | On Oracle you need |
|---|---|
| Environment variables (Settings → Environment Variables) | A `.env.production` file in the project folder (step 2) |
| HTTPS certificate | nginx + certbot (step 5) |
| Real visitor IP | nginx `X-Real-IP` header (in `deploy/nginx-mynumerologist.conf`) |
| Chromium for PDFs | Install Chromium on the server (step 3) |
| Cron at 02:30 for report delivery | Nothing – the built-in 5-minute timer runs under PM2 (`AUTO_DELIVERY_TIMER=on`) |
| Restart after a crash or reboot | PM2 (step 6) |

## 1. Server basics (Ubuntu 22.04 / 24.04)
```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx git fonts-noto fonts-noto-cjk fonts-noto-color-emoji
sudo npm i -g pm2
```
Open ports 80 and 443 in **two** places:
- In Oracle Console: VCN → Security List → Ingress rules, for TCP 80 and 443.
- On the VM itself, because Oracle images block them by default:
```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

## 2. Settings file – `.env.production` (most errors come from here)
Do **not** copy `.env.local` from your Windows computer as it is. It contains local-only values that break the live site:

| Setting | Value on your computer (wrong on the server) | Value on Oracle |
|---|---|---|
| `APP_URL` | `http://localhost:3000` | `https://www.mynumerologist.com` |
| `PDF_CHROMIUM_PATH` | `C:/Program Files/Google/Chrome/...` | delete the line, or `/snap/bin/chromium` |
| `AUTH_DEV_SHOW_OTP` | set | delete the line |
| `EMAIL_FROM` | appears twice | keep only `info@mynumerologist.com` |
| `LLM_MODEL` / `SIGNATURE_LLM_MODEL` / `BUSINESS_LLM_MODEL` | `gemini-2.5-flash` | `gemini-3.8-flash` (older models now fall back automatically) |

Everything else (`DATABASE_URL`, `ENCRYPTION_KEY` – it must be **exactly** the same, `GEMINI_API_KEY`, `CASHFREE_*`,
`HOSTINGER_*`, `FAST2SMS_API_KEY`, `CRON_SECRET`, `GOOGLE_*`, `SUPER_ADMIN_EMAILS`) should be copied from Vercel →
Settings → Environment Variables (Production).

If you edited the file on Windows, convert the line endings once: `sed -i 's/\r$//' .env.production`.

Google sign-in: in Google Cloud Console → OAuth client, add `https://www.mynumerologist.com/api/auth/google/callback`.
Cashfree: whitelist the domain, and set the webhook to `https://www.mynumerologist.com/api/billing/cashfree/webhook`.

## 3. PDF engine
- **x86 VM:** `wget https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb && sudo apt install -y ./google-chrome-stable_current_amd64.deb`
- **ARM / Ampere VM (free tier):** `sudo snap install chromium`. Then `/snap/bin/chromium` is found automatically.

The app finds `/usr/bin/google-chrome`, `/usr/bin/chromium`, `/usr/bin/chromium-browser` and `/snap/bin/chromium` on its own.

## 4. Build
```bash
cd ~/numerology-saas
npm ci
npm run build          # needs about 4 GB of RAM; on a 1 GB VM add swap first
npm run db:migrate
```

## 5. nginx + HTTPS
```bash
sudo cp deploy/nginx-mynumerologist.conf /etc/nginx/sites-available/mynumerologist
sudo ln -s /etc/nginx/sites-available/mynumerologist /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d mynumerologist.com -d www.mynumerologist.com
```
The website sends HSTS and `upgrade-insecure-requests`. Without HTTPS, pages load without styles and sign-in fails.

## 6. Start and keep running
```bash
mkdir -p logs
pm2 start ecosystem.config.cjs
pm2 save && pm2 startup     # run the command it prints
pm2 logs numerology         # live server log
```
After every update: `git pull && npm ci && npm run build && npm run db:migrate && pm2 restart numerology`.

## 7. Check
Open Admin → Website Health. Then press **Test AI engine**, **Test PDF engine**, **Send test email** and **Send test SMS**.
When something fails, the message now gives the real reason, for example:
- "API key not valid" means the key in `.env.production` is wrong.
- "ENETUNREACH" means the server cannot reach Google. Check the VCN egress rules.

Then press **Resolve all** to clear the old errors left from the move.

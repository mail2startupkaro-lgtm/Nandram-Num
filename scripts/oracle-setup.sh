#!/usr/bin/env bash
# One-time setup script for Oracle Cloud Ubuntu (ARM64 or x64) for myNumerologist.com
set -euo pipefail

APP_DIR="/var/www/numerology-saas"
REPO_URL="https://github.com/mail2startupkaro-lgtm/Nandram-Num.git"

echo "=== 1. System packages, Node 20, Nginx, Certbot & Chromium ==="
sudo apt-get update -y
sudo apt-get install -y curl git nginx certbot python3-certbot-nginx chromium-browser fonts-noto-core

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi

sudo npm install -g pm2

echo "=== 2. Open Oracle Ubuntu firewall (ports 80 & 443) ==="
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT || true
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT || true
sudo apt-get install -y netfilter-persistent || true
sudo netfilter-persistent save || true

echo "=== 3. Clone repository ==="
sudo mkdir -p /var/www
sudo chown -R "$USER":"$USER" /var/www
if [ ! -d "$APP_DIR/.git" ]; then
  git clone "$REPO_URL" "$APP_DIR"
else
  git -C "$APP_DIR" pull origin main
fi

cd "$APP_DIR"

if [ ! -f .env.local ]; then
  echo ""
  echo ">>> IMPORTANT: Copy your .env.local into $APP_DIR/.env.local before building!"
  echo ">>> Then run:"
  echo "    cd $APP_DIR && npm ci && npm run build"
  echo "    pm2 start npm --name numerology -- start && pm2 save && pm2 startup"
  exit 0
fi

echo "=== 4. Install dependencies & build ==="
npm ci
npm run build

echo "=== 5. Start with PM2 ==="
pm2 delete numerology || true
pm2 start npm --name numerology -- start
pm2 save

echo "=== 6. Configure Nginx reverse proxy ==="
sudo tee /etc/nginx/sites-available/mynumerologist >/dev/null <<'EOF'
server {
    listen 80;
    server_name mynumerologist.com www.mynumerologist.com;
    client_max_body_size 25M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
    }
}
EOF

sudo ln -sf /etc/nginx/sites-available/mynumerologist /etc/nginx/sites-enabled/mynumerologist
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

echo ""
echo "=== DONE! Next steps: ==="
echo "1. Point mynumerologist.com & www.mynumerologist.com A records to this server's Public IP."
echo "2. Run: sudo certbot --nginx -d mynumerologist.com -d www.mynumerologist.com"
echo "3. Run: pm2 startup (and run the printed sudo command so it auto-starts on reboot)"

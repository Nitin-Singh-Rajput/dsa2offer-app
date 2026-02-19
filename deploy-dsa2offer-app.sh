#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/root/dsa-2-offer-app"
WEB_DIR="/var/www/dsa2offer-app"
BRANCH="main"   # change if needed

cd "$APP_DIR"

if [ -d ".git" ]; then
  git fetch --all --prune
  git checkout "$BRANCH"
  git pull origin "$BRANCH"
fi

npm install
npm run build

sudo mkdir -p "$WEB_DIR"
sudo rsync -av --delete "$APP_DIR/dist/" "$WEB_DIR/"

sudo nginx -t
sudo systemctl reload nginx

echo "✅ Deployed: https://app.dsa2offer.com"

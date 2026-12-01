#!/usr/bin/env bash
set -euo pipefail

WEBHOOK_URL="https://tv-suggestions-miniapp.vercel.app/api/bot/webhook"

read -rsp "Telegram bot token: " BOT_TOKEN
echo
read -rsp "TELEGRAM_WEBHOOK_SECRET: " WEBHOOK_SECRET
echo

if [[ -z "$BOT_TOKEN" || -z "$WEBHOOK_SECRET" ]]; then
  echo "Both values are required." >&2
  exit 1
fi

API="https://api.telegram.org/bot${BOT_TOKEN}"

echo "Registering webhook..."
curl --fail-with-body -sS -X POST "$API/setWebhook" \
  --data-urlencode "url=$WEBHOOK_URL" \
  --data-urlencode "secret_token=$WEBHOOK_SECRET" \
  --data-urlencode 'allowed_updates=["message","inline_query"]'
echo

echo "Installing bot commands..."
curl --fail-with-body -sS -X POST "$API/setMyCommands" \
  --data-urlencode 'commands=[{"command":"start","description":"Open movie and TV discovery"},{"command":"discover","description":"Open the Mini App"},{"command":"search","description":"Search for a movie or series"},{"command":"help","description":"How to use the bot"}]'
echo

echo "Setting the Discover menu button..."
curl --fail-with-body -sS -X POST "$API/setChatMenuButton" \
  --data-urlencode 'menu_button={"type":"web_app","text":"Discover","web_app":{"url":"https://tv-suggestions-miniapp.vercel.app"}}'
echo

echo "Checking webhook status..."
curl --fail-with-body -sS "$API/getWebhookInfo"
echo

unset BOT_TOKEN WEBHOOK_SECRET API

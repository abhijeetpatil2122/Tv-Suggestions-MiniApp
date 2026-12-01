# Tv Suggestions Mini App

Telegram Mini App for discovering movies and TV shows, with mood-based suggestions, filters, search and a local watchlist.

## Stack
- React + TypeScript + Vite
- TMDB API through a Vercel server-side proxy
- Telegram WebApp SDK
- CSS with Telegram theme variables and mobile safe areas
- Lucide icons\n- Lottie SVG animation renderer with gzip-decompressed Telegram .tgs support

## Local development
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Required TMDB setup
1. Create or use a TMDB account and generate an API Read Access Token in TMDB account settings.
2. In Vercel project settings, add `TMDB_API_READ_ACCESS_TOKEN` for Production, Preview and Development.
3. Redeploy after adding the variable.

Do not prefix the token with `VITE_`; it must remain server-side. The API proxy is implemented in `api/tmdb/[...path].ts`.

Without the token, the app remains interactive in demo mode and shows sample titles.

## API routes
- `/api/health` — health and token-configured status
- `/api/tmdb/trending?type=all|movie|tv`
- `/api/tmdb/search?query=...`
- `/api/tmdb/discover?type=movie|tv&with_genres=...`
- `/api/tmdb/genres?type=movie|tv`
- `/api/tmdb/title/movie/:id`
- `/api/tmdb/similar/movie/:id`
- `/api/tmdb/recommendations/movie/:id`

The proxy validates supported route types and query values, uses TMDB's Bearer authorization, and applies server-side caching.

## Telegram bot and webhook

The bot runs as Vercel Functions in this same project. Set these Vercel environment variables for **Production**:

- `TELEGRAM_BOT_TOKEN` — token from @BotFather (keep it server-side).
- `TELEGRAM_BOT_USERNAME` — bot username without the @ sign (currently `TvSuggBot`).
- `TELEGRAM_WEBHOOK_SECRET` — a random 32+ character secret using only letters, numbers, underscores or hyphens. Telegram sends it in the `X-Telegram-Bot-Api-Secret-Token` header.
- `WEBAPP_URL` — `https://tv-suggestions-miniapp.vercel.app`.
- `WEBHOOK_BASE_URL` — same production URL (optional; defaults to `WEBAPP_URL`).
- `TMDB_API_READ_ACCESS_TOKEN` — already required by the Mini App and also used for inline search and share cards.

`WEBHOOK_SETUP_SECRET` is no longer required for initial setup. The recommended setup uses Telegram's Bot API directly from Termux, so the protected Vercel setup endpoint is not involved. Keep all secrets private and never commit them.

### BotFather setup

1. Open @BotFather and select @TvSuggBot.
2. Run `/setinline` and use the placeholder: `Search movies and TV shows...`.
3. The setup script installs these bot commands automatically:
   - `start` — Open movie and TV discovery
   - `discover` — Open the Mini App
   - `search` — Search for a movie or series
   - `help` — How to use the bot
4. The setup script configures the Discover menu button.

### Register and verify the webhook (recommended)

The webhook is registered directly with Telegram. From Termux, run:

```bash
bash scripts/register-webhook.sh
```

Enter the bot token from @BotFather and the exact `TELEGRAM_WEBHOOK_SECRET` value configured in Vercel Production when prompted. The script calls Telegram's `setWebhook`, `setMyCommands`, `setChatMenuButton`, and `getWebhookInfo` methods. It does not send either secret to this repository or expose them in command-line arguments.

The production webhook URL is:

```
https://tv-suggestions-miniapp.vercel.app/api/bot/webhook
```

The expected `getWebhookInfo` response has that URL, `allowed_updates` containing `message` and `inline_query`, and no `last_error_message`.

You can also verify it manually from Termux:

```bash
read -rsp "Telegram bot token: " BOT_TOKEN
echo
curl -sS "https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo"
unset BOT_TOKEN
```

### Bot routes

- `POST /api/bot/webhook` — Telegram updates; verifies Telegram's secret-token header.
- `POST /api/bot/set-webhook` — legacy protected setup endpoint; direct Telegram setup is recommended.
- `GET /api/bot/status` — legacy protected webhook diagnostics.
- `POST /api/bot/prepare-share` — validates Telegram Mini App `initData`, loads the authoritative TMDB title, and creates a native prepared inline share.

The bot handles `/start`, `/discover`, `/search`, and `/help`, plus inline queries such as `@TvSuggBot dune`. The detail-sheet Share action uses Bot API `savePreparedInlineMessage` and Telegram WebApp `shareMessage()`; when prepared sharing is unavailable, it falls back to Telegram inline search. Outside Telegram, the browser's native share sheet remains available.

Prepared share requests are authenticated against Telegram's signed `initData`; do not trust `initDataUnsafe` for server authorization.

## Features
- Trending feed and multi-type title search
- Movie/TV discovery filters (genre, year, language, rating, sort)
- Mood-based discovery
- Title details, related recommendations and TMDB links
- Local persistent watchlist
- Random title picker\n- Reusable `TgsAnimation` component for Telegram .tgs stickers (pass a hosted `.tgs` URL)
- Responsive UI, safe-area spacing, motion-reduced support

## TMDB attribution
This product uses the TMDB API but is not endorsed or certified by TMDB.

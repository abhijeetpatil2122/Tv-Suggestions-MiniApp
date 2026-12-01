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
- `TELEGRAM_BOT_USERNAME` — bot username without the @ sign.
- `TELEGRAM_WEBHOOK_SECRET` — a random 32+ character secret using only letters, numbers, underscores or hyphens. Telegram sends it in the `X-Telegram-Bot-Api-Secret-Token` header.
- `WEBHOOK_SETUP_SECRET` — a separate random secret used to protect the setup/status endpoints.
- `WEBAPP_URL` — `https://tv-suggestions-miniapp.vercel.app`.
- `WEBHOOK_BASE_URL` — same production URL (optional; defaults to `WEBAPP_URL`).
- `TMDB_API_READ_ACCESS_TOKEN` — already required by the Mini App and also used for inline search and share cards.

Generate secrets in Termux with `openssl rand -hex 32`. Never use the bot token as either webhook secret. Add the variables in Vercel → Project → Settings → Environment Variables, select Production, then redeploy.

### BotFather setup

1. Open @BotFather and select this bot.
2. Run `/setinline` and use the placeholder: `Search movies and TV shows...`.
3. Run `/setcommands` (the setup endpoint also installs these commands automatically):
   - `start` — Open movie and TV discovery
   - `discover` — Open the Mini App
   - `search` — Search for a movie or series
   - `help` — How to use the bot
4. The Mini App menu button is set to **Discover** by the setup endpoint. You can also configure it manually with @BotFather → Bot Settings → Menu Button if needed.

### Register and verify the webhook

After deploying with the environment variables set, call the protected setup endpoint once. Replace `YOUR_SETUP_SECRET` with the value stored in `WEBHOOK_SETUP_SECRET`:

```bash
curl -X POST https://tv-suggestions-miniapp.vercel.app/api/bot/set-webhook \\
  -H "X-Setup-Secret: YOUR_SETUP_SECRET"
```

The endpoint registers `/api/bot/webhook`, sets the Telegram secret-token header, installs bot commands and configures the Discover menu button. It returns the bot username and webhook URL on success.

Check the connection:

```bash
curl https://tv-suggestions-miniapp.vercel.app/api/bot/status \\
  -H "X-Setup-Secret: YOUR_SETUP_SECRET"
```

The status response includes the registered URL, pending update count and Telegram's last webhook error, if any. Keep the setup secret private.

### Bot routes

- `POST /api/bot/webhook` — Telegram updates; verifies Telegram's secret-token header.
- `POST /api/bot/set-webhook` — protected one-time webhook, command and menu-button setup.
- `GET /api/bot/status` — protected webhook diagnostics.
- `POST /api/bot/prepare-share` — validates Telegram Mini App `initData`, loads the authoritative TMDB title, and creates a native prepared inline share.

The bot handles `/start`, `/discover`, `/search`, and `/help`, plus inline queries such as `@YourBot dune`. The detail-sheet Share action uses Bot API `savePreparedInlineMessage` and Telegram WebApp `shareMessage()`; when prepared sharing is unavailable, it falls back to Telegram inline search. Outside Telegram, the browser's native share sheet remains available.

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

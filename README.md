# Tv Suggestions Mini App

Telegram Mini App for discovering movies and TV shows, with mood-based suggestions, filters, search and a Telegram CloudStorage-backed watchlist.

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

The bot runs as Vercel Functions in this project. Configure these Vercel Production environment variables:

- `TELEGRAM_BOT_TOKEN` — token from @BotFather (server-side only).
- `TELEGRAM_BOT_USERNAME` — username without @ (currently `TvSuggBot`).
- `TELEGRAM_WEBHOOK_SECRET` — secret token used to authenticate Telegram webhook requests.
- `WEBAPP_URL` — `https://tv-suggestions-miniapp.vercel.app`.
- `TMDB_API_READ_ACCESS_TOKEN` — used by the app, bot inline search and share previews.

### BotFather configuration

Use @BotFather; configuration is not performed by application code:

1. `/setcommands` — configure `start`, `discover`, `search`, and `help`.
2. `/setinline` — enable inline search with placeholder `Search movies and TV shows...`.
3. `/setmenubutton` — set the Mini App URL to `https://tv-suggestions-miniapp.vercel.app`.

### Webhook

Register the webhook directly with Telegram's Bot API. The endpoint is:

```
https://tv-suggestions-miniapp.vercel.app/api/bot/webhook
```

Use Telegram's `setWebhook` with `allowed_updates=["message","inline_query"]` and `secret_token` set to the exact `TELEGRAM_WEBHOOK_SECRET` configured in Vercel. Verify with `getWebhookInfo`. No setup endpoint or setup script is required.

### Runtime routes

- `POST /api/bot/webhook` — processes private bot commands and inline queries; validates Telegram's secret-token header.
- `POST /api/bot/prepare-share` — validates signed Mini App `initData`, fetches the selected TMDB title, and creates a native Telegram prepared share.

Supported commands: `/start`, `/discover`, `/search`, and `/help`. Inline search examples: `@TvSuggBot dune`.

The detail-sheet Share action uses Bot API `savePreparedInlineMessage` and Telegram WebApp `shareMessage()`. If native prepared sharing is unavailable, the app falls back to inline search. Outside Telegram, it uses the browser's native share sheet or copies the TMDB link.

Prepared share requests are authenticated against Telegram's signed `initData`. The HMAC check string includes every received field except `hash`; do not trust `initDataUnsafe` for server authorization.

## Features
- Trending feed and multi-type title search
- Movie/TV discovery filters (genre, year, language, rating, sort)
- Mood-based discovery
- Title details, related recommendations and TMDB links
- Saved titles stored in Telegram CloudStorage (with localStorage fallback outside Telegram)
- Random title picker\n- Reusable `TgsAnimation` component for Telegram .tgs stickers (pass a hosted `.tgs` URL)
- Responsive UI, safe-area spacing, motion-reduced support

## TMDB attribution
This product uses the TMDB API but is not endorsed or certified by TMDB.

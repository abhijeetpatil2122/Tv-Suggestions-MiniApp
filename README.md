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

## Telegram
The app loads Telegram's official WebApp SDK and calls `ready()`, `expand()`, and fullscreen when supported. Theme colors use Telegram theme CSS variables. Bot webhook, prepared inline sharing and BotFather setup are intentionally planned for a later phase.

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

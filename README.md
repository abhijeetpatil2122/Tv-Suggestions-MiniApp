# Tv Suggestions Mini App

Telegram Mini App for discovering movies and TV shows.

## Stack
- React + TypeScript
- Vite
- CSS using Telegram WebApp theme variables
- Lucide icons

## Development
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Telegram
The app loads Telegram's official WebApp SDK, calls `ready()` and `expand()`, and requests fullscreen when supported. Layout uses safe-area insets and Telegram theme variables.

## Environment
Copy `.env.example` to `.env.local`. TMDB access token is reserved for server-side integration and must never be exposed as a `VITE_*` variable.

## Status
Initial UI scaffold. Current title data is sample content; TMDB search and personalized recommendations are planned next.

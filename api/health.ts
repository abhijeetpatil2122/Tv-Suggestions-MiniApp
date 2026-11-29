export default function handler(_req: { method?: string }, res: { status(code: number): any; json(data: unknown): void }) {
  res.status(200).json({ ok: true, service: "tv-suggestions-miniapp", tmdbConfigured: Boolean(process.env.TMDB_API_READ_ACCESS_TOKEN || process.env.TMDB_ACCESS_TOKEN) });
}

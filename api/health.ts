export default function handler(_req: { method?: string }, res: { status(code: number): any; json(data: unknown): void }) {
  const hasReadToken = Boolean(process.env.TMDB_API_READ_ACCESS_TOKEN || process.env.TMDB_ACCESS_TOKEN);
  const hasApiKey = Boolean(process.env.TMDB_API_KEY || process.env.TMDB_V3_API_KEY);
  res.status(200).json({ ok: true, service: "tv-suggestions-miniapp", tmdbConfigured: hasReadToken || hasApiKey, tmdbAuthMode: hasReadToken ? "read-access-token" : hasApiKey ? "api-key" : "missing" });
}

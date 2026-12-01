type VercelRequest = { method?: string; url?: string; query: Record<string, string | string[] | undefined> };
type VercelResponse = { status(code: number): VercelResponse; json(data: unknown): void; setHeader(name: string, value: string): void };
const BASE = "https://api.themoviedb.org/3";
const allowedTypes = new Set(["movie", "tv"]);
const clean = (value: unknown, max = 120) => String(value ?? "").trim().slice(0, max);
const num = (value: unknown, min: number, max: number) => { const n = Number(value); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined; };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=900");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const readToken = process.env.TMDB_API_READ_ACCESS_TOKEN || process.env.TMDB_ACCESS_TOKEN;
  const apiKey = process.env.TMDB_API_KEY || process.env.TMDB_V3_API_KEY;
  if (!readToken && !apiKey) return res.status(503).json({ error: "TMDB is not configured. Add TMDB_API_READ_ACCESS_TOKEN (v4 Read Access Token) or TMDB_API_KEY (v3 API Key) in Vercel." });

  const pathname = new URL(req.url || "/", "https://app.local").pathname.replace(/^\/api\/tmdb\/?/, "").split("/").filter(Boolean);
  const action = pathname[0] || "";
  const query = req.query || {};
  const params = new URLSearchParams();
  params.set("language", clean(query.language, 10) || "en-US");
  params.set("page", String(num(query.page, 1, 500) || 1));
  let endpoint = "";

  if (action === "trending") {
    const type = clean(query.type, 10) || "all";
    endpoint = `/trending/${["movie", "tv", "all"].includes(type) ? type : "all"}/week`;
  } else if (action === "search") {
    const type = clean(query.type, 10) || "multi";
    if (!["movie", "tv", "multi"].includes(type)) return res.status(400).json({ error: "Invalid media type" });
    const q = clean(query.query, 160);
    if (!q) return res.status(400).json({ error: "Search query is required" });
    endpoint = `/search/${type}`; params.set("query", q); params.set("include_adult", "false");
  } else if (action === "discover") {
    const type = clean(query.type, 10) || "movie";
    if (!allowedTypes.has(type)) return res.status(400).json({ error: "Invalid media type" });
    endpoint = `/discover/${type}`;
    for (const key of ["with_genres", "with_original_language", "sort_by", "primary_release_year", "first_air_date_year", "with_watch_monetization_types"]) {
      const value = clean(query[key], 80); if (value) params.set(key, value);
    }
    const minRating = num(query.vote_average_gte, 0, 10); if (minRating !== undefined) params.set("vote_average.gte", String(minRating));
    const minVotes = num(query.vote_count_gte, 0, 100000); if (minVotes !== undefined) params.set("vote_count.gte", String(minVotes));
    const runtime = num(query.with_runtime_lte, 1, 400); if (runtime !== undefined) params.set("with_runtime.lte", String(runtime));
    params.set("include_adult", "false"); params.set("include_video", "false");
  } else if (action === "genres") {
    const type = clean(query.type, 10) || "movie";
    if (!allowedTypes.has(type)) return res.status(400).json({ error: "Invalid media type" });
    endpoint = `/genre/${type}/list`;
  } else if (action === "title" && pathname.length >= 3) {
    const type = clean(pathname[1], 10); const id = num(pathname[2], 1, 999999999);
    if (!allowedTypes.has(type) || !id) return res.status(400).json({ error: "Invalid title" });
    endpoint = `/${type}/${id}`;
    params.set("append_to_response", type === "tv" ? "credits,aggregate_credits,videos" : "credits,videos");
    // Include English and language-neutral trailers even when the title language differs.
    params.set("include_video_language", "en,null");
  } else if (action === "similar" && pathname.length >= 3) {
    const type = clean(pathname[1], 10); const id = num(pathname[2], 1, 999999999);
    if (!allowedTypes.has(type) || !id) return res.status(400).json({ error: "Invalid title" });
    endpoint = `/${type}/${id}/similar`;
  } else if (action === "recommendations" && pathname.length >= 3) {
    const type = clean(pathname[1], 10); const id = num(pathname[2], 1, 999999999);
    if (!allowedTypes.has(type) || !id) return res.status(400).json({ error: "Invalid title" });
    endpoint = `/${type}/${id}/recommendations`;
  } else {
    return res.status(404).json({ error: "Unknown TMDB route" });
  }

  try {
    const requestUrl = new URL(`${BASE}${endpoint}`);
    params.forEach((value, key) => requestUrl.searchParams.set(key, value));
    let response: Response;
    if (readToken) {
      response = await fetch(requestUrl, { headers: { Authorization: `Bearer ${readToken}`, Accept: "application/json" } });
      // Some setups paste the v3 API key into the v4-token variable. Retry that value as a v3 key.
      if (response.status === 401 && !apiKey) {
        const fallbackUrl = new URL(requestUrl);
        fallbackUrl.searchParams.set("api_key", readToken);
        response = await fetch(fallbackUrl, { headers: { Accept: "application/json" } });
      }
    } else {
      requestUrl.searchParams.set("api_key", apiKey!);
      response = await fetch(requestUrl, { headers: { Accept: "application/json" } });
    }
    const data = await response.json();
    if (!response.ok) return res.status(response.status >= 500 ? 502 : response.status).json({ error: data?.status_message || "TMDB request failed", tmdbStatusCode: data?.status_code, httpStatus: response.status });

    // Keep detail data resilient: some TMDB responses omit appended resources.
    // Fetch only missing resources, then merge them into the normal detail shape.
    if (action === "title") {
      const type = clean(pathname[1], 10);
      const id = num(pathname[2], 1, 999999999);
      if (type && id) {
        const missing: string[] = [];
        if (!data?.credits?.cast?.length && !data?.aggregate_credits?.cast?.length) missing.push("credits");
        if (!data?.videos?.results?.length) missing.push("videos");
        if (missing.length) {
          const extra = await Promise.all(missing.map(async resource => {
            try {
              const extraUrl = new URL(`${BASE}/${type}/${id}/${resource}`);
              extraUrl.searchParams.set("language", "en-US");
              if (resource === "videos") extraUrl.searchParams.set("include_video_language", "en,null");
              const extraResponse = await fetch(extraUrl, readToken
                ? { headers: { Authorization: `Bearer ${readToken}`, Accept: "application/json" } }
                : { headers: { Accept: "application/json" } });
              if (!extraResponse.ok) return null;
              return { resource, value: await extraResponse.json() };
            } catch { return null; }
          }));
          for (const item of extra) {
            if (item?.resource === "credits") data.credits = item.value;
            if (item?.resource === "videos") data.videos = item.value;
          }
        }
      }
    }
    return res.status(200).json(data);
  } catch {
    return res.status(502).json({ error: "Unable to reach TMDB right now" });
  }
}

export type MediaType = "movie" | "tv";
export type TmdbTitle = {
  id: number; media_type?: MediaType | "person"; title?: string; name?: string; original_title?: string; original_name?: string;
  overview?: string; poster_path?: string | null; backdrop_path?: string | null; vote_average?: number;
  vote_count?: number; release_date?: string; first_air_date?: string; genre_ids?: number[]; genres?: { id: number; name: string }[];
  popularity?: number; original_language?: string; runtime?: number; episode_run_time?: number[]; number_of_seasons?: number; number_of_episodes?: number;
  tagline?: string; status?: string; seasons?: { id: number; season_number: number; name?: string }[];
  created_by?: { id: number; name: string }[]; networks?: { id: number; name: string; logo_path?: string | null }[];
  credits?: { cast?: { id: number; name: string; character?: string; profile_path?: string | null }[]; crew?: { id: number; name: string; job?: string }[] };
  aggregate_credits?: { cast?: { id: number; name: string; profile_path?: string | null; roles?: { character?: string }[] }[] };
  videos?: { results?: { id: string; key: string; name: string; site: string; type: string; official?: boolean }[] };
  production_countries?: { iso_3166_1: string; name: string }[];
};
export type TmdbList = { page: number; results: TmdbTitle[]; total_pages: number; total_results: number };
export type Genre = { id: number; name: string };

const cache = new Map<string, { at: number; data: unknown }>();
async function request<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value !== undefined && value !== "") search.set(key, String(value)); });
  const url = `/api/tmdb/${path}?${search.toString()}`;
  const cached = cache.get(url);
  if (cached && Date.now() - cached.at < 90_000) return cached.data as T;
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error || "Could not load titles");
  cache.set(url, { at: Date.now(), data });
  if (cache.size > 90) cache.delete(cache.keys().next().value!);
  return data as T;
}
export const tmdb = {
  trending: (type: "all" | MediaType = "all", page = 1) => request<TmdbList>("trending", { type, page }),
  search: (query: string, type: "multi" | MediaType = "multi", page = 1) => request<TmdbList>("search", { query, type, page }),
  discover: (type: MediaType, params: Record<string, string | number | undefined> = {}) => request<TmdbList>("discover", { type, ...params }),
  genres: (type: MediaType) => request<{ genres: Genre[] }>("genres", { type }),
  detail: (type: MediaType, id: number) => request<TmdbTitle>(`title/${type}/${id}`),
  similar: (type: MediaType, id: number) => request<TmdbList>(`similar/${type}/${id}`),
  recommendations: (type: MediaType, id: number) => request<TmdbList>(`recommendations/${type}/${id}`),
};
export const posterUrl = (path?: string | null, size = "w500") => path ? `https://image.tmdb.org/t/p/${size}${path}` : "";
export const titleName = (item: TmdbTitle) => item.title || item.name || item.original_title || item.original_name || "Untitled";
export const titleYear = (item: TmdbTitle) => (item.release_date || item.first_air_date || "").slice(0, 4);
export const titleType = (item: TmdbTitle): MediaType => item.media_type === "tv" || (!item.media_type && !item.title) ? "tv" : "movie";
export const genreNames = (item: TmdbTitle, genres: Genre[]) => item.genres?.length ? item.genres.map(g => g.name).slice(0, 3) : (item.genre_ids || []).map(id => genres.find(g => g.id === id)?.name).filter(Boolean).slice(0, 3);

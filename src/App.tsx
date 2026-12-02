import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUp, Bookmark, BookmarkCheck, BookmarkX, Check, Copy, ChevronRight, Code2, Database, Tag, Film, Heart, House, LoaderCircle, MessageCircle, Search, Shuffle, SlidersHorizontal, ListFilter, Send, Play, Sparkles, Star, Tv, UserRound, X } from "lucide-react";
import { demoTitles } from "./lib/demo";
import { genreNames, posterUrl, titleName, titleType, titleYear, tmdb, type Genre, type MediaType, type TmdbTitle } from "./lib/tmdb";

type Page = "home" | "discover" | "mood" | "saved" | "settings";
type Mood = { label: string; emoji: string; genres: number[]; description: string };
const moods: Mood[] = [
  { label: "Mind-bending", emoji: "🌀", genres: [878,9648,53], description: "Twists, mysteries and stories that stay with you" },
  { label: "Feel-good", emoji: "☀️", genres: [35,10751,16], description: "Warm stories to lift your mood" },
  { label: "Epic adventure", emoji: "🌌", genres: [12,14,28], description: "Big worlds, bold journeys and action" },
  { label: "Dark & intense", emoji: "🌑", genres: [80,18,53], description: "Tense, gritty and gripping" },
  { label: "Romantic", emoji: "💗", genres: [10749,18,35], description: "Love stories, from sweet to complicated" },
  { label: "Easy watch", emoji: "🍿", genres: [35,16,10751], description: "Comfortable, light and entertaining" },
];
const movieGenres: Genre[] = [{id:28,name:"Action"},{id:12,name:"Adventure"},{id:16,name:"Animation"},{id:35,name:"Comedy"},{id:80,name:"Crime"},{id:99,name:"Documentary"},{id:18,name:"Drama"},{id:14,name:"Fantasy"},{id:27,name:"Horror"},{id:9648,name:"Mystery"},{id:10749,name:"Romance"},{id:878,name:"Sci-Fi"},{id:53,name:"Thriller"}];
const tvGenres: Genre[] = [{id:10759,name:"Action & Adventure"},{id:16,name:"Animation"},{id:35,name:"Comedy"},{id:80,name:"Crime"},{id:99,name:"Documentary"},{id:18,name:"Drama"},{id:10751,name:"Family"},{id:9648,name:"Mystery"},{id:10765,name:"Sci-Fi & Fantasy"},{id:10764,name:"Reality"}];
const languages = [{id:"en",name:"English"},{id:"hi",name:"Hindi"},{id:"ja",name:"Japanese"},{id:"ko",name:"Korean"},{id:"fr",name:"French"},{id:"es",name:"Spanish"},{id:"ta",name:"Tamil"},{id:"te",name:"Telugu"}];
const defaultSaved: TmdbTitle[] = [];
const readSaved = (): TmdbTitle[] => { try { const parsed = JSON.parse(localStorage.getItem("paradox-saved") || "[]"); return Array.isArray(parsed) ? parsed.filter((item): item is TmdbTitle => item && typeof item.id === "number" && (typeof item.title === "string" || typeof item.name === "string")) : defaultSaved; } catch { return defaultSaved; } };
const SAVED_CLOUD_PREFIX = "paradox_saved_";

function isValidSavedTitle(value: unknown): value is TmdbTitle {
  if (!value || typeof value !== "object") return false;
  const item = value as TmdbTitle;
  return typeof item.id === "number" && (typeof item.title === "string" || typeof item.name === "string");
}

function savedCloudKey(item: TmdbTitle) {
  return `${SAVED_CLOUD_PREFIX}${titleType(item)}_${item.id}`;
}

function compactSavedTitle(item: TmdbTitle): TmdbTitle {
  return {
    id: item.id,
    media_type: titleType(item),
    title: item.title,
    name: item.name,
    original_title: item.original_title,
    original_name: item.original_name,
    overview: item.overview,
    poster_path: item.poster_path,
    backdrop_path: item.backdrop_path,
    vote_average: item.vote_average,
    vote_count: item.vote_count,
    release_date: item.release_date,
    first_air_date: item.first_air_date,
    genre_ids: item.genre_ids,
    genres: item.genres,
    original_language: item.original_language,
  };
}

function cloudStorageCall<T>(invoke: (callback: (error: string | null, value?: T) => void) => unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    try {
      invoke((error, value) => {
        if (error) reject(new Error(error));
        else resolve(value as T);
      });
    } catch (error) {
      reject(error);
    }
  });
}

async function readCloudSaved(storage: any): Promise<TmdbTitle[]> {
  const keys = await cloudStorageCall<string[]>(callback => storage.getKeys(callback));
  const savedKeys = (keys || []).filter(key => key.startsWith(SAVED_CLOUD_PREFIX));
  const titles = await Promise.all(savedKeys.map(async key => {
    try {
      const raw = await cloudStorageCall<string>(callback => storage.getItem(key, callback));
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isValidSavedTitle(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }));
  return titles.filter((item): item is TmdbTitle => item !== null);
}

const tgsAnimationCache = new Map<string, Promise<any>>();

function getTgsAnimationData(src: string) {
  let cached = tgsAnimationCache.get(src);
  if (!cached) {
    cached = fetch(src).then(async response => {
      if (!response.ok) throw new Error(`Unable to load animation (${response.status})`);
      const buffer = await response.arrayBuffer();
      const pakoModule = await import("pako");
      const pako = pakoModule.default || pakoModule;
      return JSON.parse(new TextDecoder().decode(pako.ungzip(new Uint8Array(buffer))));
    });
    tgsAnimationCache.set(src, cached);
    cached.catch(() => { if (tgsAnimationCache.get(src) === cached) tgsAnimationCache.delete(src); });
  }
  return cached;
}

function TgsAnimation({ src, label, className, autoplay = true }: { src: string; label: string; className?: string; autoplay?: boolean }) {
  const container = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let animation: { destroy: () => void; setSubframe?: (useSubFrames: boolean) => void; setSpeed?: (speed: number) => void } | null = null;
    let cancelled = false;
    Promise.all([import("lottie-web"), getTgsAnimationData(src)])
      .then(([lottieModule, animationData]) => {
        if (cancelled || !container.current) return;
        const lottie = lottieModule.default || lottieModule;
        animation = lottie.loadAnimation({
          container: container.current,
          renderer: "svg",
          loop: true,
          autoplay,
          animationData,
          rendererSettings: { preserveAspectRatio: "xMidYMid meet", progressiveLoad: true },
        });
        animation.setSubframe?.(false);
        animation.setSpeed?.(0.82);
      })
      .catch(error => {
        if (!cancelled && error?.name !== "AbortError") console.error("TGS animation failed:", error);
      });
    return () => {
      cancelled = true;
      animation?.destroy();
      if (container.current) container.current.replaceChildren();
    };
  }, [src, autoplay]);
  return <div ref={container} className={className || "tgs-animation"} role="img" aria-label={label} />;
}
function App() {
  const [page, setPage] = useState<Page>("home");
  const [pageMotion, setPageMotion] = useState<"forward" | "backward">("forward");
  const [activeTab, setActiveTab] = useState<Page>("home");
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const settingsReturnPage = useRef<Page>("home");
  const pageRef = useRef<Page>("home");
  pageRef.current = page;
  const [filtersClosing, setFiltersClosing] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [media, setMedia] = useState<"all" | MediaType>("all");
  const [discoverMedia, setDiscoverMedia] = useState<"all" | MediaType>("all");
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<number | "all">("all");
  const [year, setYear] = useState("");
  const [language, setLanguage] = useState("");
  const [rating, setRating] = useState("0");
  const [sort, setSort] = useState("popularity.desc");
  const [discoverGenre, setDiscoverGenre] = useState<number | "all">("all");
  const [discoverYear, setDiscoverYear] = useState("");
  const [discoverLanguage, setDiscoverLanguage] = useState("");
  const [discoverRating, setDiscoverRating] = useState("0");
  const [discoverSort, setDiscoverSort] = useState("popularity.desc");
  const [mood, setMood] = useState<Mood | null>(null);
  const [saved, setSaved] = useState<TmdbTitle[]>(() => (window as any).Telegram?.WebApp?.CloudStorage ? [] : readSaved());
  const [savedLoaded, setSavedLoaded] = useState(false);
  const savedRef = useRef(saved);
  savedRef.current = saved;
  const isSaved = (item: TmdbTitle) => saved.some(savedItem => savedItem.id === item.id && titleType(savedItem) === titleType(item));
  const [results, setResults] = useState<TmdbTitle[]>(demoTitles);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tmdbReady, setTmdbReady] = useState<boolean | null>(null);
  const [selected, setSelected] = useState<TmdbTitle | null>(null);
  const [sharingTitleId, setSharingTitleId] = useState<number | null>(null);
  const [sheetClosing, setSheetClosing] = useState(false);
  const [detail, setDetail] = useState<TmdbTitle | null>(null);
  const [related, setRelated] = useState<TmdbTitle[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [toast, setToast] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<number | null>(null);
  const toastExitTimer = useRef<number | null>(null);
  const [pageAnimations, setPageAnimations] = useState(() => localStorage.getItem("paradox-page-animations") !== "false");
  const [hapticsEnabled, setHapticsEnabled] = useState(() => localStorage.getItem("paradox-haptics") !== "false");
  const [userIdCopied, setUserIdCopied] = useState(false);
  const userIdCopyTimer = useRef<number | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadMoreSentinel = useRef<HTMLDivElement | null>(null);
  const loadingMoreRef = useRef(false);

  const telegramWebApp = window.Telegram?.WebApp as any;
  const telegramUser = telegramWebApp?.initDataUnsafe?.user;
  useEffect(() => {
    const startParam = String(telegramWebApp?.initDataUnsafe?.start_param || new URLSearchParams(window.location.search).get("tgWebAppStartParam") || "").toLowerCase();
    if (startParam === "discover") {
      setPage("discover");
      setActiveTab("discover");
      pageRef.current = "discover";
    }
  }, []);
  const closeFilterSheet = useCallback(() => {
    if (!filtersOpen || filtersClosing) return;
    setFiltersClosing(true);
    window.setTimeout(() => { setFiltersOpen(false); setFiltersClosing(false); }, 420);
  }, [filtersOpen, filtersClosing]);

  const closeSheet = useCallback(() => {
    if (!selected || sheetClosing) return;
    setSheetClosing(true);
    window.setTimeout(() => { setSelected(null); setSheetClosing(false); }, 440);
  }, [selected, sheetClosing]);

  const activeMedia = page === "discover" ? discoverMedia : media;
  const genres = activeMedia === "tv" ? tvGenres : movieGenres;
  const visibleResults = useMemo(() => {
    if (searchOpen && !query.trim()) return [];
    const resultMedia = searchOpen ? page === "discover" ? discoverMedia : media : page === "discover" ? discoverMedia : page === "saved" ? "all" : media;
    const resultGenre = searchOpen || page === "saved" ? "all" : page === "discover" ? discoverGenre : genre;
    const resultYear = searchOpen || page === "saved" ? "" : page === "discover" ? discoverYear : year;
    const resultLanguage = searchOpen || page === "saved" ? "" : page === "discover" ? discoverLanguage : language;
    const resultRating = searchOpen || page === "saved" ? "0" : page === "discover" ? discoverRating : rating;
    const unique = new Map<number, TmdbTitle>();
    results.forEach(item => unique.set(item.id, item));
    return [...unique.values()].filter(item => item.media_type !== "person").filter(item => resultMedia === "all" || titleType(item) === resultMedia)
      .filter(item => resultGenre === "all" || (item.genre_ids || item.genres?.map(g=>g.id) || []).includes(resultGenre))
      .filter(item => !resultYear || titleYear(item) === resultYear)
      .filter(item => !resultLanguage || item.original_language === resultLanguage)
      .filter(item => Number(item.vote_average || 0) >= Number(resultRating));
  }, [results, page, searchOpen, query, media, genre, year, language, rating, discoverMedia, discoverGenre, discoverYear, discoverLanguage, discoverRating]);

  const notify = useCallback((message: string) => {
    setToast(message);
    setToastVisible(true);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    if (toastExitTimer.current !== null) window.clearTimeout(toastExitTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToastVisible(false);
      toastTimer.current = null;
      toastExitTimer.current = window.setTimeout(() => { setToast(""); toastExitTimer.current = null; }, 260);
    }, 2200);
  }, []);
  useEffect(() => {
    let cancelled = false;
    const storage = telegramWebApp?.CloudStorage;
    if (!storage?.getKeys || !storage?.getItem) {
      savedRef.current = readSaved();
      setSaved(savedRef.current);
      setSavedLoaded(true);
      return;
    }
    void readCloudSaved(storage)
      .then(items => {
        if (cancelled) return;
        savedRef.current = items;
        setSaved(items);
      })
      .catch(error => {
        console.error("[miniapp:watchlist] Unable to load Telegram CloudStorage:", error);
        if (!cancelled) {
          savedRef.current = [];
          setSaved([]);
        }
      })
      .finally(() => {
        if (!cancelled) setSavedLoaded(true);
      });
    return () => { cancelled = true; };
  }, []);
  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    if (toastExitTimer.current !== null) window.clearTimeout(toastExitTimer.current);
  }, []);

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (!webApp?.onEvent || !webApp.offEvent) return;
    const onShared = () => notify("Title shared");
    const onShareFailed = (event?: any) => {
      const reason = String(event?.error || "UNKNOWN_ERROR");
      if (reason === "USER_DECLINED") return;
      console.error("[miniapp:share] Telegram share failed:", reason);
      if (reason === "UNSUPPORTED") notify("Your Telegram app does not support native sharing. Update Telegram or use inline search.");
      else if (reason === "MESSAGE_EXPIRED") notify("Share preview expired. Please tap Share again.");
      else notify(`Telegram couldn't share this title (${reason}).`);
    };
    webApp.onEvent("shareMessageSent", onShared);
    webApp.onEvent("shareMessageFailed", onShareFailed);
    return () => {
      webApp.offEvent?.("shareMessageSent", onShared);
      webApp.offEvent?.("shareMessageFailed", onShareFailed);
    };
  }, [notify]);

  const load = useCallback(async (nextPage = 1, mode: Page | "search" = page, append = false) => {
    if (append) {
      if (loadingMoreRef.current) return;
      loadingMoreRef.current = true;
      setLoadingMore(true);
    } else setLoading(true);
    setError("");
    try {
      let data;
      if (mode === "search" && query.trim()) {
        const searchMedia = page === "discover" ? discoverMedia : media;
        data = await tmdb.search(query.trim(), searchMedia === "all" ? "multi" : searchMedia, nextPage);
      } else if (mode === "saved") { setResults(savedRef.current); setTotalPages(1); setPageNum(1); setLoading(false); return;
      } else if (mode === "discover" || mode === "mood") {
        const selectedMedia = mode === "discover" ? discoverMedia : media;
        const selectedGenre = mode === "discover" ? discoverGenre : genre;
        const selectedYear = mode === "discover" ? discoverYear : year;
        const selectedLanguage = mode === "discover" ? discoverLanguage : language;
        const selectedRating = mode === "discover" ? discoverRating : rating;
        const selectedSort = mode === "discover" ? discoverSort : sort;
        const type: MediaType = selectedMedia === "tv" ? "tv" : "movie";
        const chosen = mood?.genres.join("|");
        data = await tmdb.discover(type, {
          page: nextPage, sort_by: type === "tv" ? selectedSort.replace("primary_release_date", "first_air_date") : selectedSort, with_genres: mood && mode === "mood" ? chosen : selectedGenre === "all" ? undefined : selectedGenre,
          primary_release_year: type === "movie" ? selectedYear || undefined : undefined,
          first_air_date_year: type === "tv" ? selectedYear || undefined : undefined,
          with_original_language: selectedLanguage || undefined, vote_average_gte: selectedRating !== "0" ? selectedRating : undefined,
          vote_count_gte: selectedRating !== "0" ? 35 : 10,
        });
      } else {
        data = await tmdb.trending(media, nextPage);
      }
      setResults(current => {
        if (!append) return data.results || [];
        const merged = new Map<number, TmdbTitle>();
        current.forEach(item => merged.set(item.id, item));
        (data.results || []).forEach(item => merged.set(item.id, item));
        return [...merged.values()];
      });
      setTotalPages(Math.min(data.total_pages || 1, 500)); setPageNum(nextPage);
      setTmdbReady(true);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unable to load recommendations";
      setError(message);
      setTmdbReady(message.includes("TMDB is not configured") ? false : tmdbReady);
      const fallbackMedia = mode === "discover" || (mode === "search" && page === "discover") ? discoverMedia : media;
      const local = demoTitles.filter(item => fallbackMedia === "all" || titleType(item) === fallbackMedia).filter(item => mode !== "search" || titleName(item).toLowerCase().includes(query.toLowerCase()) || (item.overview || "").toLowerCase().includes(query.toLowerCase())).filter(item => !mood || (item.genre_ids || []).some(id => mood.genres.includes(id)));
      if (!append) setResults(local);
      setTotalPages(append ? totalPages : 1); if (!append) setPageNum(1);
    } finally { setLoading(false); setLoadingMore(false); loadingMoreRef.current = false; }
  }, [page, query, media, mood, sort, genre, year, language, rating, discoverMedia, discoverGenre, discoverYear, discoverLanguage, discoverRating, discoverSort, tmdbReady, totalPages]);

  useEffect(() => {
    if (page === "settings") { setLoading(false); return; }
    if (searchOpen && !query.trim()) { setResults([]); setLoading(false); setTotalPages(1); setPageNum(1); return; }
    if (!searchOpen && page === "saved") { setResults(savedRef.current); setLoading(false); setTotalPages(1); setPageNum(1); return; }
    const mode: Page | "search" = searchOpen ? "search" : page;
    const timer = window.setTimeout(() => { void load(1, mode); }, searchOpen ? 350 : 0);
    return () => window.clearTimeout(timer);
  }, [page, searchOpen, query, media, mood, genre, year, language, rating, sort, load]);

  useEffect(() => {
    if (page === "saved") {
      setResults(saved);
      setLoading(false);
      setTotalPages(1);
      setPageNum(1);
    }
  }, [saved, page]);

  useEffect(() => {
    const node = loadMoreSentinel.current;
    if (!node || loading || loadingMore || page === "settings" || (!searchOpen && page === "saved") || pageNum >= totalPages) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void load(pageNum + 1, searchOpen ? "search" : page, true);
    }, { rootMargin: "420px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [page, searchOpen, pageNum, totalPages, loading, loadingMore, load]);
  useEffect(() => {
    if (!selected) { setDetail(null); setRelated([]); setDescriptionExpanded(false); return; }
    setDescriptionExpanded(false);
    const type = titleType(selected); setDetail(selected); setDetailLoading(true);
    Promise.all([tmdb.detail(type, selected.id).catch(() => selected), tmdb.recommendations(type, selected.id).catch(() => tmdb.similar(type, selected.id).catch(() => ({results:[]})))])
      .then(([full, more]) => { setDetail(full); setRelated((more as {results?:TmdbTitle[]}).results?.slice(0,8) || []); })
      .finally(() => setDetailLoading(false));
  }, [selected]);

  useEffect(() => { localStorage.setItem("paradox-page-animations", String(pageAnimations)); }, [pageAnimations]);
  useEffect(() => { localStorage.setItem("paradox-haptics", String(hapticsEnabled)); }, [hapticsEnabled]);
  const triggerHaptic = () => { if (hapticsEnabled) (window.Telegram?.WebApp as any)?.HapticFeedback?.impactOccurred?.("light"); };
  const copyTelegramUserId = async () => {
    if (!telegramUser?.id) return;
    try {
      await navigator.clipboard.writeText(String(telegramUser.id));
      setUserIdCopied(true);
      if (userIdCopyTimer.current !== null) window.clearTimeout(userIdCopyTimer.current);
      userIdCopyTimer.current = window.setTimeout(() => { setUserIdCopied(false); userIdCopyTimer.current = null; }, 1300);
    } catch { /* Clipboard access may be unavailable in preview or an insecure context. */ }
  };
  const toggleSaved = async (item: TmdbTitle) => {
    const current = savedRef.current;
    const wasSaved = current.some(savedItem => savedItem.id === item.id && titleType(savedItem) === titleType(item));
    const next = wasSaved
      ? current.filter(savedItem => !(savedItem.id === item.id && titleType(savedItem) === titleType(item)))
      : [...current, compactSavedTitle(item)];
    savedRef.current = next;
    setSaved(next);

    try {
      const storage = telegramWebApp?.CloudStorage;
      if (storage?.setItem && storage?.removeItem) {
        const key = savedCloudKey(item);
        if (wasSaved) {
          await cloudStorageCall<boolean>(callback => storage.removeItem(key, callback));
        } else {
          const value = JSON.stringify(compactSavedTitle(item));
          if (value.length > 4096) throw new Error("Saved title exceeds Telegram CloudStorage's value limit.");
          const stored = await cloudStorageCall<boolean>(callback => storage.setItem(key, value, callback));
          if (!stored) throw new Error("Telegram CloudStorage did not confirm the save.");
        }
      } else {
        localStorage.setItem("paradox-saved", JSON.stringify(next));
      }
      triggerHaptic();
      notify(wasSaved ? "Removed from watchlist" : "Added to watchlist");
    } catch (error) {
      console.error("[miniapp:watchlist] CloudStorage update failed:", error);
      notify("Couldn't update watchlist");
      if (telegramWebApp?.CloudStorage?.getKeys && telegramWebApp?.CloudStorage?.getItem) {
        try {
          const latest = await readCloudSaved(telegramWebApp.CloudStorage);
          savedRef.current = latest;
          setSaved(latest);
        } catch { /* Keep the current in-memory list if Telegram storage is temporarily unavailable. */ }
      } else {
        savedRef.current = current;
        setSaved(current);
      }
    }
  };
  useEffect(() => {
    if (page === "settings") window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [page]);

  const openPage = (next: Page) => {
    setSearchOpen(false);
    setQuery("");
    const currentPage = pageRef.current;
    const mainPages: Page[] = ["home", "discover", "saved"];
    const currentIndex = mainPages.indexOf(currentPage) >= 0 ? mainPages.indexOf(currentPage) : mainPages.indexOf(activeTab);
    const nextIndex = mainPages.indexOf(next);
    if (currentIndex >= 0 && nextIndex >= 0 && currentIndex !== nextIndex) setPageMotion(nextIndex > currentIndex ? "forward" : "backward");
    else if (next === "settings" && currentPage !== "settings") setPageMotion("forward");
    else if (currentPage === "settings" && next !== "settings") setPageMotion("backward");
    if (next === "settings" && currentPage !== "settings") settingsReturnPage.current = currentPage;
    if (next === "home" || next === "discover" || next === "saved") setActiveTab(next);
    pageRef.current = next;
    setPage(next);
    if (next !== "discover") setFiltersOpen(false);
    if (next !== "mood") setMood(null);
  };

  useEffect(() => {
    const updateScrollState = () => setShowScrollTop(window.scrollY > 260);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  const pickRandom = () => { if (visibleResults.length) setSelected(visibleResults[Math.floor(Math.random() * visibleResults.length)]); else notify("Try loading some titles first"); };
  const shareTitle = async (item: TmdbTitle) => {
    if (sharingTitleId !== null) return;
    setSharingTitleId(item.id);
    try {
      const webApp = window.Telegram?.WebApp;
      if (webApp) {
        if (webApp.initData && webApp.shareMessage) {
          try {
            const response = await fetch("/api/bot/prepare-share", {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-Telegram-Init-Data": webApp.initData },
              body: JSON.stringify({ type: titleType(item), id: item.id }),
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data?.id) {
              throw new Error(data?.error || `Share preparation failed (${response.status})`);
            }
            webApp.shareMessage(data.id);
            return;
          } catch (error) {
            const reason = error instanceof Error ? error.message : "Unknown share error";
            console.error("[miniapp:share] prepared share failed:", reason);
            notify(reason);
            return;
          }
        }
        notify("Please open this app from @TvSuggBot in Telegram to share titles.");
        return;
      }
      const url = `https://www.themoviedb.org/${titleType(item)}/${item.id}`;
      try {
        if (navigator.share) await navigator.share({ title: titleName(item), text: `Check out ${titleName(item)}`, url });
        else { await navigator.clipboard.writeText(url); notify("Title link copied"); }
      } catch (error) {
        if (error instanceof Error && error.name !== "AbortError") notify("Unable to share this title.");
      }
    } finally {
      setSharingTitleId(current => current === item.id ? null : current);
    }
  };
  const resetFilters = () => { setGenre("all"); setYear(""); setLanguage(""); setRating("0"); setSort("popularity.desc"); setMood(null); };
  const resetDiscoverFilters = () => { setDiscoverMedia("all"); setDiscoverGenre("all"); setDiscoverYear(""); setDiscoverLanguage(""); setDiscoverRating("0"); setDiscoverSort("popularity.desc"); };
  useEffect(() => {
    const webApp = window.Telegram?.WebApp as any;
    const settingsButton = webApp?.SettingsButton;
    if (!settingsButton) return;
    const openSettings = () => openPage("settings");
    settingsButton.show?.();
    settingsButton.onClick?.(openSettings);
    return () => {
      settingsButton.offClick?.(openSettings);
      settingsButton.hide?.();
    };
  }, []);

  useEffect(() => {
    const backButton = (window.Telegram?.WebApp as any)?.BackButton;
    if (!backButton) return;
    const handleBack = () => {
      if (filtersOpen) { closeFilterSheet(); return; }
      if (selected) { closeSheet(); return; }
      if (searchOpen) { setSearchOpen(false); setQuery(""); return; }
      if (pageRef.current === "settings") {
        const returnPage = settingsReturnPage.current;
        openPage(returnPage);
        return;
      }
      if (page !== "home") { openPage("home"); setMood(null); setActiveTab("home"); }
    };
    if (searchOpen || selected || filtersOpen || page !== "home") backButton.show();
    else backButton.hide();
    backButton.onClick(handleBack);
    return () => backButton.offClick(handleBack);
  }, [page, selected, filtersOpen, searchOpen, closeSheet, closeFilterSheet]);

  const pageTitle = searchOpen ? "Search results" : page === "saved" ? "Saved titles" : page === "discover" ? "Discover picks" : page === "mood" ? "Find your vibe" : page === "settings" ? "Settings" : media === "tv" ? "TV picks for you" : media === "movie" ? "Movies for you" : "Find your next favorite";

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand-mark"><img src="/animations/svg/Logo.svg" alt="" draggable={false} onContextMenu={e=>e.preventDefault()}/></div>
      <div className="brand-copy"><span>MOVIE &amp; TV</span><h1 aria-live="polite" aria-atomic="true"><span key={`${page}-${searchOpen ? "search" : "page"}`} className={`brand-title-motion brand-title-${pageMotion}`}>{searchOpen ? "Search" : page === "home" ? "Suggestions" : page === "discover" ? "Discover" : page === "saved" ? "Saved" : page === "settings" ? "Settings" : "Mood picks"}</span></h1></div>
      <button className="round-button top-search profile-button" aria-label="Open settings" onClick={() => openPage("settings")}>{telegramUser?.photo_url ? <img src={telegramUser.photo_url} alt="" /> : <UserRound size={20}/>}</button>
    </header>

    <div key={page} className={["home","discover","saved","settings"].includes(page) ? `page-screen page-screen-${pageMotion}` : "page-screen"}>
    {searchOpen ? <section className="home-welcome search-welcome" aria-label="Search"><TgsAnimation src="/animations/tgs/Search.tgs" label="Search animation" className="tgs-animation welcome-animation search-animation" autoplay={pageAnimations}/></section> : page === "home" && <section className="home-welcome" aria-label="Welcome"><TgsAnimation src="/animations/tgs/Welcome.tgs" label="Welcome animation" className="tgs-animation welcome-animation" autoplay={pageAnimations}/></section>}

    {!searchOpen && page === "discover" && <><section className="page-animation-header"><TgsAnimation src="/animations/tgs/Discover.tgs" label="Discover animation" className="page-tgs discover-tgs" autoplay={pageAnimations}/></section></>}
    {page === "mood" && <section className="page-intro"><span className="eyebrow">MOOD-BASED PICKS</span><h2>What are you in for?</h2><p>Choose a vibe. We’ll find stories that match.</p></section>}
    {!searchOpen && page === "saved" && <><section className="page-animation-header"><TgsAnimation src="/animations/tgs/Saved.tgs" label="Saved collection animation" className="page-tgs saved-tgs" autoplay={pageAnimations}/></section></>}
    {page === "settings" && <section className="settings-page">
      <section className="page-animation-header settings-animation-header"><TgsAnimation src="/animations/tgs/Setting.tgs" label="Settings animation" className="page-tgs settings-tgs" autoplay={pageAnimations}/></section>

      <section className="settings-identity" aria-label="Telegram account">
        <strong className="settings-identity-name">{[telegramUser?.first_name,telegramUser?.last_name].filter(Boolean).join(" ") || "Telegram user"}</strong>
        {telegramUser?.username && <span className="settings-identity-username">@{telegramUser.username}</span>}
        <div className="settings-identity-id">
          <span>ID</span>
          <strong>{telegramUser?.id ? String(telegramUser.id) : "Unavailable in preview"}</strong>
          {telegramUser?.id && <button type="button" onClick={()=>void copyTelegramUserId()} aria-label="Copy Telegram user ID" title="Copy user ID">{userIdCopied ? <Check size={15}/> : <Copy size={15}/>}</button>}
        </div>
      </section>

      <section className="settings-group">
        <div className="settings-group-heading"><span className="eyebrow">PERSONALIZATION</span><h3>Make it yours</h3></div>
        <label className="setting-row"><span className="setting-icon"><Sparkles size={17}/></span><span className="setting-copy"><strong>Page animations</strong><small>Play the animated illustrations on each page</small></span><input className="settings-switch-input" type="checkbox" checked={pageAnimations} onChange={e=>{setPageAnimations(e.target.checked);triggerHaptic();}} aria-label="Enable page animations"/><span className="settings-switch" aria-hidden="true"/></label>
        <label className="setting-row"><span className="setting-icon"><Heart size={17}/></span><span className="setting-copy"><strong>Haptic feedback</strong><small>Subtle touch feedback where supported</small></span><input className="settings-switch-input" type="checkbox" checked={hapticsEnabled} onChange={e=>{setHapticsEnabled(e.target.checked);}} aria-label="Enable haptic feedback"/><span className="settings-switch" aria-hidden="true"/></label>
      </section>

      <section className="settings-group settings-about">
        <div className="settings-group-heading"><span className="eyebrow">ABOUT</span><h3>Movie &amp; TV Suggestions</h3></div>
        <div className="settings-about-details">
          <div className="settings-info-row">
            <span className="settings-info-label"><span className="settings-info-icon"><Database size={15}/></span>Content provider</span>
            <strong>TMDB</strong>
          </div>
          <div className="settings-info-row">
            <span className="settings-info-label"><span className="settings-info-icon"><Tag size={15}/></span>Version</span>
            <strong>0.1</strong>
          </div>
          <p className="settings-footnote">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        </div>
      </section>

      <div className="settings-contact-pills" aria-label="Developer and channel">
        <a className="settings-social-link" href="https://t.me/ReligiousKid" target="_blank" rel="noreferrer">
          <span className="settings-link-icon"><Code2 size={17}/></span>
          <span><small>DEVELOPER</small><strong>@ReligiousKid</strong></span>
        </a>
        <a className="settings-social-link" href="https://t.me/ParadoxBackup" target="_blank" rel="noreferrer">
          <span className="settings-link-icon"><MessageCircle size={17}/></span>
          <span><small>CHANNEL</small><strong>@ParadoxBackup</strong></span>
        </a>
      </div>

      <section className="settings-group settings-tools">
        <div className="settings-group-heading"><span className="eyebrow">PARADOX ECOSYSTEM</span><h3>More movie tools</h3></div>
        <div className="settings-tool-list">
          <a className="settings-tool-row" href="https://t.me/ParadoxPosBot" target="_blank" rel="noreferrer">
            <span className="settings-tool-icon"><Film size={18}/></span>
            <span className="settings-tool-copy"><strong>Poster Bot</strong><small>Find and share movie &amp; TV posters</small></span>
            <span className="settings-tool-handle">@ParadoxPosBot</span><ChevronRight size={17}/>
          </a>
          <a className="settings-tool-row" href="https://t.me/imdb0bot" target="_blank" rel="noreferrer">
            <span className="settings-tool-icon"><Tv size={18}/></span>
            <span className="settings-tool-copy"><strong>Movie &amp; TV Show Info</strong><small>Look up details about titles</small></span>
            <span className="settings-tool-handle">@imdb0bot</span><ChevronRight size={17}/>
          </a>
          <a className="settings-tool-row" href="https://t.me/ReviewTvBot" target="_blank" rel="noreferrer">
            <span className="settings-tool-icon"><Star size={18}/></span>
            <span className="settings-tool-copy"><strong>Review Submit</strong><small>Share your movie &amp; TV reviews</small></span>
            <span className="settings-tool-handle">@ReviewTvBot</span><ChevronRight size={17}/>
          </a>
        </div>
      </section>
    </section>}


    {page !== "settings" && <div className="settings-content">
    {!searchOpen && page !== "saved" && page !== "discover" && <div className={`media-switch active-${media}`}><button className={media==="all"?"active":""} onClick={()=>setMedia("all")}>All</button><button className={media==="movie"?"active":""} onClick={()=>setMedia("movie")}><Film size={14}/> Movies</button><button className={media==="tv"?"active":""} onClick={()=>setMedia("tv")}><Tv size={14}/> TV shows</button></div>}


    {page === "mood" && <section className="mood-grid">{moods.map(item=><button key={item.label} className={mood?.label===item.label?"mood-tile selected":"mood-tile"} onClick={()=>{setMood(item);setGenre("all");}}><span className="mood-emoji">{item.emoji}</span><span className="mood-title">{item.label}</span><span className="mood-desc">{item.description}</span><span className="mood-check">{mood?.label===item.label?<Check size={14}/>:<ChevronRight size={14}/>}</span></button>)}</section>}

    <div className="section-heading">
      <div><span className="eyebrow">{searchOpen?"RESULTS":page==="saved"?"SAVED TITLES":page==="mood"?"MATCHING YOUR MOOD":page==="discover"?"YOUR DISCOVERY MIX":"TRENDING THIS WEEK"}</span><h3>{pageTitle}</h3></div>
      <div className="section-heading-actions">{!searchOpen && page === "discover" && <button className={`round-button small discover-filter-icon ${[discoverMedia!=="all",discoverGenre!=="all",!!discoverYear,!!discoverLanguage,discoverRating!=="0",discoverSort!=="popularity.desc"].some(Boolean)?"has-active-filters":""}`} aria-label="Open filters" onClick={()=>{setFiltersClosing(false);setFiltersOpen(true);}}><ListFilter size={16}/>{[discoverMedia!=="all",discoverGenre!=="all",!!discoverYear,!!discoverLanguage,discoverRating!=="0",discoverSort!=="popularity.desc"].filter(Boolean).length>0&&<span className="filter-count">{[discoverMedia!=="all",discoverGenre!=="all",!!discoverYear,!!discoverLanguage,discoverRating!=="0",discoverSort!=="popularity.desc"].filter(Boolean).length}</span>}</button>}{visibleResults.length > 0 && (!searchOpen || !!query.trim()) && <button className="round-button small" aria-label="Pick a random title" onClick={pickRandom}><Shuffle size={16}/></button>}</div>
    </div>

    {!searchOpen && page !== "discover" && page !== "mood" && page !== "saved" && <div className="genre-row">{[{id:"all",name:"All" as string},...genres].map(g=><button key={String(g.id)} className={genre===g.id?"active":""} onClick={()=>setGenre(g.id as number|"all")}>{g.name}</button>)}</div>}

    {error && error.toLowerCase().includes("not configured") && <div className="setup-note"><Sparkles size={16}/><div><strong>Preview mode</strong><p>Showing sample titles. Add your TMDB API Read Access Token in Vercel to enable live search, trending and personalized discovery.</p></div></div>}
    {error && !error.toLowerCase().includes("not configured") && <div className="error-note">{error} <button onClick={()=>void load(1,page)}>Try again</button></div>}

    {loading || (page === "saved" && !searchOpen && !savedLoaded) ? <div className="poster-grid skeleton-grid" aria-label="Loading titles">{Array.from({length:8},(_,i)=><div className="skeleton-card" key={i}><div className="skeleton-poster shimmer"/><div className="skeleton-line shimmer"/><div className="skeleton-line short shimmer"/></div>)}</div> :
      visibleResults.length ? <div className="poster-grid">{visibleResults.map(item=><article className="title-card" key={item.id} onClick={()=>setSelected(item)}>
        <div className="poster-wrap">{posterUrl(item.poster_path)?<img src={posterUrl(item.poster_path)} alt={titleName(item)} loading="lazy" decoding="async"/>:<div className="poster-placeholder"><Film size={30}/></div>}<span className="rating"><Star size={11} fill="currentColor"/> {Number(item.vote_average||0).toFixed(1)}</span><button className={isSaved(item)?"save-button saved":"save-button"} aria-label={isSaved(item)?"Remove from watchlist":"Save title"} onClick={e=>{e.stopPropagation();toggleSaved(item);}}><Bookmark size={15} fill={isSaved(item)?"currentColor":"none"}/></button></div>
        <span className="card-meta">{titleYear(item)||"—"} <span>·</span> {titleType(item)==="movie"?"Movie":"Series"}</span><h4>{titleName(item)}</h4><span className="card-genres">{genreNames(item,genres).join(" · ")||item.original_language?.toUpperCase()}</span>
      </article>)}</div> :
      searchOpen && !query.trim() ? <div className="empty-state search-idle-state"><TgsAnimation src="/animations/tgs/Searching.tgs" label="Searching animation" className="tgs-animation searching-animation" autoplay={pageAnimations}/><h3>Ready to search</h3><p>Enter a movie or show title above.</p></div> : <div className={page==="saved"?"empty-state search-idle-state saved-empty-state":"empty-state"}>{page==="saved"?<TgsAnimation src="/animations/tgs/NothingHere.tgs" label="Nothing here animation" className="tgs-animation search-animation saved-empty-animation" autoplay={pageAnimations}/>:<TgsAnimation src="/animations/tgs/SearchNotFound.tgs" label="No search results" className="tgs-animation not-found-animation"/>}<h3>{page==="saved"?"Your watchlist is empty":searchOpen?"No matches found":"Nothing found this time"}</h3><p>{page==="saved"?"Save titles you want to remember.":searchOpen?"Try another title or keyword.":"Try changing a filter or search phrase."}</p><button onClick={()=>page==="saved"?openPage("home"):searchOpen?(setQuery(""),searchInputRef.current?.focus()):(resetFilters(),setQuery(""),void load(1,"home"))}>{page==="saved"?"Explore titles":searchOpen?"Clear search":"Reset filters"}</button></div>}

    {(searchOpen || page !== "saved") && totalPages > pageNum && visibleResults.length > 0 && <div ref={loadMoreSentinel} className="load-more-sentinel" aria-live="polite">
      {loadingMore && <div className="load-more-state"><LoaderCircle size={18} className="load-more-spinner"/><span>Loading more titles…</span></div>}
    </div>}

    </div>}
    </div>
    <button
      className={showScrollTop && ["home", "discover", "saved"].includes(page) ? "dock-scroll-top visible" : "dock-scroll-top"}
      aria-label="Scroll to top"
      title="Scroll to top"
      aria-hidden={!showScrollTop || !["home", "discover", "saved"].includes(page)}
      tabIndex={showScrollTop && ["home", "discover", "saved"].includes(page) ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    ><ArrowUp size={23} strokeWidth={2.1}/></button>

    <div className={`bottom-dock${page === "settings" ? " settings-hidden" : ""}${searchOpen ? " search-expanded" : ""}`} aria-hidden={page === "settings"}>
      <nav className={`bottom-nav active-${activeTab}`} aria-label="Main navigation">{[[House,"Home","home"],[SlidersHorizontal,"Discover","discover"],[Bookmark,"Saved","saved"]].map(([Icon,label,target]:any)=><button key={label} aria-label={label} title={label} className={activeTab===target ? "current" : ""} onClick={()=>openPage(target)} tabIndex={page === "settings" || searchOpen ? -1 : 0}><Icon size={23} strokeWidth={2.1}/></button>)}</nav>
      <button
        className={`dock-search-back${searchOpen ? " visible" : ""}`}
        aria-label="Back to navigation"
        title="Back"
        onClick={()=>{setSearchOpen(false);setQuery("");}}
        tabIndex={page === "settings" || !searchOpen ? -1 : 0}
        aria-hidden={!searchOpen}
      ><ArrowLeft size={22} strokeWidth={2.1}/></button>
      <div className={`dock-search-wrap${searchOpen ? " expanded" : ""}`}>
        <button className="dock-search" aria-label="Search titles" title="Search" onClick={()=>{setSearchOpen(true);window.setTimeout(()=>searchInputRef.current?.focus(),260);}} tabIndex={page === "settings" || searchOpen ? -1 : 0}><Search size={23} strokeWidth={2.1}/></button>
        <div className={`dock-search-field${searchOpen ? " visible" : ""}`} aria-hidden={!searchOpen}>
          <Search size={20} className="dock-search-icon"/>
          <input ref={searchInputRef} className="dock-search-input" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Escape"){setSearchOpen(false);setQuery("");}}} placeholder="Search movies & shows" autoComplete="off" aria-label="Search movies and shows" tabIndex={searchOpen ? 0 : -1}/>
          {query && <button className="dock-search-clear" onClick={()=>{setQuery("");searchInputRef.current?.focus();}} aria-label="Clear search" tabIndex={searchOpen ? 0 : -1}><X size={17}/></button>}
        </div>
      </div>
    </div>


    {filtersOpen && <div className={filtersClosing ? "sheet-backdrop closing filter-backdrop" : "sheet-backdrop filter-backdrop"} onClick={closeFilterSheet}>
      <section className="detail-sheet filter-detail-sheet" role="dialog" aria-modal="true" aria-label="Discover filters" onClick={e=>e.stopPropagation()}>
        <div className="sheet-handle"/>
        <button className="sheet-close round-button" aria-label="Close filters" onClick={closeFilterSheet}><X size={17}/></button>
        <div className="filter-panel-heading"><span className="eyebrow">DISCOVER</span><h2>Refine your picks</h2><p>Choose what you feel like watching.</p></div>
        <section className="settings-group filter-media-group">
          <div className="settings-group-heading"><span className="eyebrow">CONTENT TYPE</span><h3>Movies &amp; series</h3></div>
          <div className={`media-switch active-${discoverMedia}`}>
            <button className={discoverMedia==="all"?"active":""} onClick={()=>setDiscoverMedia("all")}>All</button>
            <button className={discoverMedia==="movie"?"active":""} onClick={()=>setDiscoverMedia("movie")}><Film size={14}/> Movies</button>
            <button className={discoverMedia==="tv"?"active":""} onClick={()=>setDiscoverMedia("tv")}><Tv size={14}/> TV shows</button>
          </div>
        </section>
        <section className="settings-group filter-options-group">
          <div className="settings-group-heading"><span className="eyebrow">PREFERENCES</span><h3>Fine-tune results</h3></div>
          <div className="filter-grid">
            <label className={discoverGenre!=="all"?"filter-field-active":""}><span>Genre</span><select value={discoverGenre} onChange={e=>setDiscoverGenre(e.target.value==="all"?"all":Number(e.target.value))}><option value="all">Any genre</option>{(discoverMedia==="tv"?tvGenres:movieGenres).map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
            <label className={discoverYear?"filter-field-active":""}><span>Year</span><select value={discoverYear} onChange={e=>setDiscoverYear(e.target.value)}><option value="">Any year</option>{Array.from({length:2026-1970+1},(_,i)=>2026-i).map(y=><option key={y}>{y}</option>)}</select></label>
            <label className={discoverLanguage?"filter-field-active":""}><span>Language</span><select value={discoverLanguage} onChange={e=>setDiscoverLanguage(e.target.value)}><option value="">Any language</option>{languages.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
            <label className={discoverRating!=="0"?"filter-field-active":""}><span>Minimum rating</span><select value={discoverRating} onChange={e=>setDiscoverRating(e.target.value)}>{["0","5","6","7","7.5","8","8.5","9"].map(r=><option key={r} value={r}>{r==="0"?"Any rating":r+"+ / 10"}</option>)}</select></label>
            <label className={discoverSort!=="popularity.desc"?"filter-sort-field filter-field-active":"filter-sort-field"}><span>Sort by</span><select value={discoverSort} onChange={e=>setDiscoverSort(e.target.value)}><option value="popularity.desc">Most popular</option><option value="vote_average.desc">Top rated</option><option value="primary_release_date.desc">Newest first</option><option value="primary_release_date.asc">Oldest first</option></select></label>
          </div>
        </section>
        <div className="filter-sheet-footer"><button className="text-button" onClick={resetDiscoverFilters}>Reset all</button><button className="filter-apply" onClick={()=>{setFiltersClosing(false);setFiltersOpen(false);void load(1,"discover");}}>Show results <ChevronRight size={16}/></button></div>
      </section>
    </div>}
    {selected && <div className={sheetClosing ? "sheet-backdrop closing" : "sheet-backdrop"} onClick={closeSheet}><section className="detail-sheet" onClick={e=>e.stopPropagation()}><div className="sheet-handle"/><button className="sheet-close round-button" aria-label="Close details" onClick={closeSheet}><X size={17}/></button>
      <div className="detail-hero">{posterUrl(detail?.backdrop_path||selected.backdrop_path,"w780")&&<img src={posterUrl(detail?.backdrop_path||selected.backdrop_path,"w780")} alt="" />}</div>
      <div className="detail-head"><img src={posterUrl(detail?.poster_path||selected.poster_path)} alt=""/><div><span className="card-meta">{titleYear(detail||selected)||"—"} · {titleType(selected)==="movie"?"Movie":"Series"}</span><h2>{titleName(detail||selected)}</h2><span className="detail-rating"><Star size={13} fill="currentColor"/> {Number((detail||selected).vote_average||0).toFixed(1)} / 10</span><span className="detail-genre">{genreNames(detail||selected,genres).join(" · ")}</span></div></div>
      {detail?.tagline && <p className="detail-tagline">{detail.tagline}</p>}
      {(() => {
        const overview = detail?.overview || selected.overview;
        if (!overview?.trim()) return null;
        const expandable = overview.length > 180;
        return <div className={`detail-description ${descriptionExpanded ? "expanded" : ""}`}>
          <p className="detail-summary">{overview}</p>
          {expandable && <button className="description-toggle" onClick={()=>setDescriptionExpanded(value=>!value)}>{descriptionExpanded ? "less..." : "more..."}</button>}
        </div>;
      })()}
      <div className="detail-metadata">
        {(detail?.release_date||detail?.first_air_date) && <div><span>Release</span><strong>{(detail.release_date||detail.first_air_date)!.slice(0,10)}</strong></div>}
        {titleType(selected)==="movie"
          ? ((detail?.runtime || detail?.episode_run_time?.[0]) ? <div><span>Runtime</span><strong>{detail.runtime || detail.episode_run_time?.[0]} min</strong></div> : null)
          : ((detail?.number_of_seasons || detail?.seasons?.filter(season=>season.season_number>0).length) ? <div><span>Seasons</span><strong>{detail.number_of_seasons || detail.seasons?.filter(season=>season.season_number>0).length} seasons</strong></div> : null)}
        {detail?.original_language && <div><span>Language</span><strong>{detail.original_language.toUpperCase()}</strong></div>}
      </div>
      {detail?.status && <p className="detail-status"><span>Status</span>{detail.status}{titleType(selected)==="tv" && detail.number_of_episodes ? <span className="status-extra">{detail.number_of_episodes} episodes</span> : null}</p>}
      {detail?.created_by?.length ? <p className="detail-credits"><span>{titleType(selected)==="tv"?"Created by":"Creator"}</span> {detail.created_by.slice(0,3).map(person=>person.name).join(", ")}</p> : null}
      {detail?.credits?.crew?.some(person=>person.job==="Director") && <p className="detail-credits"><span>Director</span> {detail.credits.crew.filter(person=>person.job==="Director").slice(0,2).map(person=>person.name).join(", ")}</p>}
      {detail?.networks?.length && titleType(selected)==="tv" ? <p className="detail-credits"><span>Network</span> {detail.networks.slice(0,3).map(network=>network.name).join(", ")}</p> : null}
      {(() => {
        const cast = detail?.credits?.cast?.length
          ? detail.credits.cast
          : (detail?.aggregate_credits?.cast || []).map(person => ({...person, character: person.roles?.[0]?.character}));
        return cast.length ? <><div className="related-title"><span className="eyebrow">CAST</span><h3>Featuring</h3></div><div className="cast-row">{cast.slice(0,10).map(person=><div className="cast-person" key={person.id}>{person.profile_path ? <img src={posterUrl(person.profile_path,"w185")} alt=""/> : <div className="cast-avatar"><UserRound size={18}/></div>}<strong>{person.name}</strong>{person.character && <span>{person.character}</span>}</div>)}</div></> : null;
      })()}
      {(() => {
        const trailer = detail?.videos?.results?.find(video=>video.site==="YouTube" && video.type==="Trailer" && !!video.key);
        return trailer ? <a className="trailer-link" href={"https://www.youtube.com/watch?v="+trailer.key} target="_blank" rel="noreferrer"><Play size={15} fill="currentColor"/> Watch trailer</a> : null;
      })()}
      <div className="detail-actions"><button className={`sheet-primary ${isSaved(selected) ? "is-saved" : ""}`} onClick={()=>toggleSaved(selected)}>{isSaved(selected) ? <BookmarkCheck size={16}/> : <Bookmark size={16}/>}{isSaved(selected)?"In watchlist":"Add to watchlist"}</button><button className="sheet-secondary" onClick={()=>void shareTitle(selected)} disabled={sharingTitleId === selected.id} aria-busy={sharingTitleId === selected.id} aria-label={sharingTitleId === selected.id ? "Preparing share" : "Share"}>{sharingTitleId === selected.id ? <LoaderCircle size={17} className="share-loading-icon"/> : <><Send size={16}/> Share</>}</button></div>
      {detailLoading&&<div className="related-loading"><LoaderCircle size={15}/> Loading details…</div>}
      {related.length>0&&<><div className="related-title"><span className="eyebrow">IF YOU LIKED THIS</span><h3>More like this</h3></div><div className="related-row">{related.map(item=><button key={item.id} onClick={()=>setSelected(item)}><img src={posterUrl(item.poster_path,"w342")} alt=""/><span>{titleName(item)}</span></button>)}</div></>}
      <a className="tmdb-link" href={`https://www.themoviedb.org/${titleType(selected)}/${selected.id}`} target="_blank" rel="noreferrer">View on TMDB <ChevronRight size={14}/></a>
    </section></div>}
    {toast && <div className={toastVisible ? "toast toast-enter" : "toast toast-exit"} role="status" aria-live="polite"><span className="toast-icon">{toast.startsWith("Removed") ? <BookmarkX size={16}/> : <BookmarkCheck size={16}/>}</span><span className="toast-message">{toast}</span></div>}
  </main>;
}
export default App;

type Request = {
  method?: string;
  url?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: any;
  headers?: Record<string, string | string[] | undefined>;
};
type Response = {
  status(code: number): Response;
  json(data: unknown): void;
  setHeader(name: string, value: string): void;
};

const API = "https://api.telegram.org";
const TMDB = "https://api.themoviedb.org/3";
const APP_URL = () => (process.env.WEBAPP_URL || "").replace(/\/$/, "");
const TOKEN_PATTERN = /^\d{5,}:[A-Za-z0-9_-]{20,}$/;
function normalizeBotToken(value: unknown) {
  let token = String(value || "").trim().replace(/^["']|["']$/g, "");
  if (!token) return "";
  // Accept either the raw BotFather token or a copied Bot API URL/path.
  const apiUrl = token.match(/^https?:\/\/api\.telegram\.org\/bot([^/?#]+)(?:\/[^?#]*)?$/i);
  if (apiUrl) token = apiUrl[1];
  else if (/^bot\d{5,}:/i.test(token)) token = token.slice(3);
  return token.trim();
}
function botTokenInfo() {
  const telegramToken = normalizeBotToken(process.env.TELEGRAM_BOT_TOKEN);
  const legacyToken = normalizeBotToken(process.env.BOT_TOKEN);
  const token = [telegramToken, legacyToken].find(value => TOKEN_PATTERN.test(value)) || telegramToken || legacyToken;
  return {
    token,
    source: TOKEN_PATTERN.test(telegramToken) ? "TELEGRAM_BOT_TOKEN" : TOKEN_PATTERN.test(legacyToken) ? "BOT_TOKEN" : telegramToken ? "TELEGRAM_BOT_TOKEN" : legacyToken ? "BOT_TOKEN" : "none",
    formatValid: TOKEN_PATTERN.test(token),
    inputWasApiUrl: /^https?:\/\/api\.telegram\.org\/bot/i.test(String(process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || "").trim()),
    inputHadBotPrefix: /^bot\d{5,}:/i.test(String(process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || "").trim()),
  };
}
const BOT_TOKEN = () => botTokenInfo().token;
const clean = (value: unknown, max = 300) => String(value ?? "").trim().slice(0, max);
const escapeHtml = (value: unknown) => clean(value, 2000).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function telegram(method: string, payload: Record<string, unknown> = {}) {
  const token = BOT_TOKEN();
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  const response = await fetch(`${API}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { /* Keep a safe HTTP diagnostic below. */ }
  if (!response.ok || !data?.ok) {
    const description = clean(data?.description || raw || `HTTP ${response.status}`, 240);
    const hint = response.status === 404
      ? " Check TELEGRAM_BOT_TOKEN in Vercel; Telegram returned 404 for this bot API request."
      : "";
    throw new Error(`Telegram API ${method} failed (HTTP ${response.status}): ${description}.${hint}`);
  }
  return data.result;
}

function header(req: Request, name: string) {
  const value = req.headers?.[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value || "";
}

function htmlTitle(title: any) {
  const isTv = title?.media_type === "tv" || Boolean(title?.name);
  const type = isTv ? "TV Series" : "Movie";
  const name = escapeHtml(title?.title || title?.name || "Untitled");
  const date = clean(title?.release_date || title?.first_air_date, 10);
  const year = date ? date.slice(0, 4) : "";
  const genres = Array.isArray(title?.genres) ? title.genres.map((genre: any) => clean(genre?.name, 32)).filter(Boolean).slice(0, 4).join(" · ") : "";
  const rating = Number(title?.vote_average);
  const ratingLine = Number.isFinite(rating) && rating > 0 ? `\n⭐ <b>${rating.toFixed(1)}/10</b>` : "";
  const tagline = clean(title?.tagline, 140);
  const overview = escapeHtml(clean(title?.overview, 1200));
  const synopsis = overview ? `\n\n<blockquote expandable>${overview}</blockquote>` : "";
  return `🎬 <b>${name}</b>\n<code>${type}${year ? ` · ${year}` : ""}</code>${genres ? `\n${escapeHtml(genres)}` : ""}${ratingLine}${tagline ? `\n\n<i>${escapeHtml(tagline)}</i>` : ""}${synopsis}\n\n<i>Find your next watch in Movie &amp; TV Suggestions.</i>`;
}

function miniAppDeepLink(startParam?: string) {
  const botUsername = clean(process.env.TELEGRAM_BOT_USERNAME, 64).replace(/^@/, "");
  const suffix = startParam ? `?startapp=${encodeURIComponent(startParam)}` : "?startapp";
  return botUsername ? `https://t.me/${botUsername}${suffix}` : APP_URL();
}
function miniAppWebAppUrl() {
  return APP_URL() || "https://tv-suggestions-miniapp.vercel.app";
}

function resultForTitle(title: any, index = 0) {
  const mediaType = title?.media_type || (title?.name ? "tv" : "movie");
  const id = `${mediaType}-${title.id}-${index}`;
  const images = Array.isArray(title?.images?.backdrops) ? title.images.backdrops : [];
  const localizedBackdrop = [...images].filter((item: any) => item?.file_path && Number(item?.aspect_ratio || 0) >= 1.45)
    .sort((a: any, b: any) => {
      const rank = (item: any) => item.iso_639_1 === "en" ? 0 : item.iso_639_1 === "hi" ? 1 : item.iso_639_1 ? 2 : 3;
      return rank(a) - rank(b) || Number(b.vote_average || 0) - Number(a.vote_average || 0) || Number(b.width || 0) - Number(a.width || 0);
    })[0];
  const backdropPath = localizedBackdrop?.file_path || title?.backdrop_path || "";
  const backdrop = backdropPath ? `https://image.tmdb.org/t/p/w1280${backdropPath}` : "";
  const poster = title?.poster_path ? `https://image.tmdb.org/t/p/w500${title.poster_path}` : "";
  const photo = backdrop || poster;
  const thumbnail = title?.poster_path
    ? `https://image.tmdb.org/t/p/w185${title.poster_path}`
    : title?.backdrop_path ? `https://image.tmdb.org/t/p/w300${title.backdrop_path}` : "";
  const markup = { inline_keyboard: [[{ text: "Discover more", url: miniAppDeepLink("discover") }]] };
  if (photo) return {
    type: "photo", id, photo_url: photo, thumbnail_url: thumbnail || photo,
    caption: htmlTitle(title), parse_mode: "HTML", reply_markup: markup,
  };
  return {
    type: "article", id, title: clean(title.title || title.name || "Untitled", 100),
    description: clean(title.overview || "Open the Mini App to explore this title.", 180),
    input_message_content: { message_text: htmlTitle(title), parse_mode: "HTML", disable_web_page_preview: true },
    reply_markup: markup,
  };
}

async function tmdbDetail(type: "movie" | "tv", id: number) {
  const token = process.env.TMDB_API_READ_ACCESS_TOKEN || process.env.TMDB_ACCESS_TOKEN;
  const key = process.env.TMDB_API_KEY || process.env.TMDB_V3_API_KEY;
  if (!token && !key) throw new Error("TMDB API credentials are not configured");
  const url = new URL(`${TMDB}/${type}/${id}`);
  url.searchParams.set("language", "en-US");
  url.searchParams.set("append_to_response", "images");
  url.searchParams.set("include_image_language", "en,hi,null");
  let response = await fetch(url, token ? { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } } : undefined);
  if (response.status === 401 && key) {
    url.searchParams.set("api_key", key);
    response = await fetch(url);
  } else if (response.status === 401 && token) {
    url.searchParams.set("api_key", token);
    response = await fetch(url);
  } else if (!token && key) {
    url.searchParams.set("api_key", key);
    response = await fetch(url);
  }
  if (!response.ok) throw new Error("Title not found");
  return { ...(await response.json()), media_type: type };
}

async function validateInitData(initData: string) {
  const token = BOT_TOKEN();
  if (!token || !initData) throw new Error("Telegram authentication is required");
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash") || "";
  const authDate = Number(params.get("auth_date"));
  if (!receivedHash || !Number.isFinite(authDate) || Math.abs(Date.now() / 1000 - authDate) > 86400) {
    throw new Error("Telegram session is invalid or expired");
  }
  // Bot-token HMAC validation includes every initData field except "hash".
  // In current Telegram clients, "signature" may also be present and must remain
  // in this HMAC data-check-string (it is excluded only for third-party Ed25519 validation).
  params.delete("hash");
  params.sort();
  const entries = [...params.entries()];
  const checkString = entries.map(([key, value]) => `${key}=${value}`).join("\n");
  const encoder = new TextEncoder();
  const key1 = await crypto.subtle.importKey("raw", encoder.encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const secret = await crypto.subtle.sign("HMAC", key1, encoder.encode(token));
  const key2 = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key2, encoder.encode(checkString)));
  const actualHash = [...digest].map(byte => byte.toString(16).padStart(2, "0")).join("");
  if (actualHash.length !== receivedHash.length) throw new Error("Telegram session signature is invalid");
  let diff = 0;
  for (let i = 0; i < actualHash.length; i++) diff |= actualHash.charCodeAt(i) ^ receivedHash.toLowerCase().charCodeAt(i);
  if (diff !== 0) throw new Error("Telegram session signature is invalid");
  const user = params.get("user");
  if (!user) throw new Error("Telegram user is missing");
  return JSON.parse(user);
}

async function sendText(chatId: number | string, text: string, replyMarkup?: unknown) {
  return telegram("sendMessage", { chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) });
}

function appKeyboard() {
  return { inline_keyboard: [[{ text: "Open Mini App", web_app: { url: miniAppWebAppUrl() } }]] };
}

async function handleMessage(message: any) {
  const chatId = message?.chat?.id;
  if (!chatId || message.chat.type !== "private") return;
  const text = clean(message.text, 1000);
  const command = (text.split(/\s+/)[0] || "").split("@")[0].toLowerCase();

  if (command === "/start") {
    await telegram("setMyCommands", { commands: [{ command: "start", description: "Open the Mini App" }, { command: "help", description: "How to use the Mini App" }], scope: { type: "all_private_chats" } });
    await sendText(chatId, "<b>Movie &amp; TV Suggestions</b>\n\nFind your next movie or series, explore recommendations, save titles to your watchlist, and share them with friends.", appKeyboard());
  } else if (command === "/help") {
    await sendText(chatId, "<b>How it works</b>\n\n• Open the Mini App to discover movies and TV series.\n• Use Discover to tailor recommendations with filters.\n• Save titles to your watchlist.\n• Share any title from its details.", appKeyboard());
  }
}

function jsonBody(req: Request) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") { try { return JSON.parse(req.body); } catch { return {}; } }
  return {};
}

export async function handleBotRoute(req: Request, res: Response, forcedAction?: string) {
  const pathname = new URL(req.url || "/", "https://app.local").pathname.replace(/^\/api\/bot\/?/, "").split("/").filter(Boolean);
  const action = forcedAction || pathname[0] || "";
  res.setHeader("Cache-Control", "no-store");
  try {
    if (action === "health") {
      if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
      const tokenInfo = botTokenInfo();
      const token = tokenInfo.token;
      const tokenFormatValid = tokenInfo.formatValid;
      const webhookSecretConfigured = Boolean(String(process.env.TELEGRAM_WEBHOOK_SECRET || "").trim());
      const expectedBotUsername = clean(process.env.TELEGRAM_BOT_USERNAME, 64).replace(/^@/, "");
      if (!token) {
        return res.status(503).json({ ok: false, telegramApi: "not_configured", tokenConfigured: false, tokenFormatValid: false, webhookSecretConfigured, expectedBotUsername: expectedBotUsername || null });
      }
      try {
        const profile = await telegram("getMe");
        const botUsername = clean(profile?.username, 64);
        const usernameMatches = !expectedBotUsername || botUsername.toLowerCase() === expectedBotUsername.toLowerCase();
        return res.status(usernameMatches ? 200 : 409).json({
          ok: usernameMatches,
          telegramApi: "connected",
          tokenConfigured: true,
          tokenFormatValid,
          tokenSource: tokenInfo.source,
          tokenInputWasApiUrl: tokenInfo.inputWasApiUrl,
          tokenInputHadBotPrefix: tokenInfo.inputHadBotPrefix,
          webhookSecretConfigured,
          botUsername,
          expectedBotUsername: expectedBotUsername || null,
          usernameMatches,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Telegram API verification failed";
        console.error("[bot:health] Telegram API verification failed", { message, tokenFormatValid });
        return res.status(502).json({
          ok: false,
          telegramApi: "unavailable",
          tokenConfigured: true,
          tokenFormatValid,
          tokenSource: tokenInfo.source,
          tokenInputWasApiUrl: tokenInfo.inputWasApiUrl,
          tokenInputHadBotPrefix: tokenInfo.inputHadBotPrefix,
          webhookSecretConfigured,
          error: message,
          expectedBotUsername: expectedBotUsername || null,
        });
      }
    }
    if (action === "webhook") {
      if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
      const expected = process.env.TELEGRAM_WEBHOOK_SECRET || "";
      const receivedSecret = header(req, "x-telegram-bot-api-secret-token");
      if (!expected || receivedSecret !== expected) {
        console.warn("[bot:webhook] rejected request", { secretConfigured: Boolean(expected), secretHeaderReceived: Boolean(receivedSecret) });
        return res.status(401).json({ error: "Unauthorized webhook request" });
      }
      const update = jsonBody(req);
      if (update.message) {
        const commandText = clean(update.message.text, 80).split(/\\s+/)[0] || "(non-text message)";
        console.info("[bot:webhook] message received", { chatType: update.message.chat?.type || "unknown", command: commandText.split("@")[0] });
        await handleMessage(update.message);
      } else {
        console.info("[bot:webhook] unsupported update", { updateType: Object.keys(update).find(key => key !== "update_id") || "unknown" });
      }
      return res.status(200).json({ ok: true });
    }

    if (action === "prepare-share") {
      if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
      const user = await validateInitData(header(req, "x-telegram-init-data"));
      const body = jsonBody(req);
      const type = body.type === "tv" ? "tv" : body.type === "movie" ? "movie" : "";
      const id = Number(body.id);
      if (!type || !Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid title" });
      const title = await tmdbDetail(type, id);
      const result = resultForTitle(title, 0);
      const prepared = await telegram("savePreparedInlineMessage", {
        user_id: user.id,
        result,
        allow_user_chats: true,
        allow_bot_chats: true,
        allow_group_chats: true,
        allow_channel_chats: true,
      });
      return res.status(200).json({ id: prepared.id, expiration_date: prepared.expiration_date });
    }

    return res.status(404).json({ error: "Unknown bot route" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bot request failed";
    console.error("[bot:request] failed", { action, message });
    const status = /authentication|signature|expired|unauthorized/i.test(message) ? 401 : /not found/i.test(message) ? 404 : 502;
    return res.status(status).json({ error: message });
  }
}


export default async function handler(req: Request, res: Response) {
  return handleBotRoute(req, res);
}

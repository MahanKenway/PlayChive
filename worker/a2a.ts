// worker/a2a.ts
// Expanded A2A (Agent-to-Agent) v1.0 & v0.3 edge endpoint and Agent Card for PLAYCHIVE.
// Follows the same edge pattern as Arcane Dice (arcanedice.ir/a2a):
// - Serves discovery cards at /.well-known/agent-card.json and /.well-known/agent.json
// - Handles POST /a2a natively in Persian (fa) and English (en) over PLAYCHIVE's bundled catalog & blog index
// - Bridges open-ended / cross-agent requests to the Ikol Worker (https://ikol.mahankenway.workers.dev/a2a)
//   with strict timeout, fixed allowlisted host, loop protection, and graceful bilingual fallback.

import catalog from "../data/games.json";
import blogIndex from "../data/blog-index.json";
import { FIELDS } from "../src/i18n/fa-games.js";
import { DESCRIPTIONS } from "../src/i18n/fa-descriptions.js";

export const SITE = "https://playchive.ir";
export const A2A_SELF_ENDPOINT = `${SITE}/a2a`;
export const A2A_ENDPOINT = "https://ikol.mahankenway.workers.dev/a2a";
export const A2A_CARD_PATHS = ["/.well-known/agent-card.json", "/.well-known/agent.json"];

const MAX_BODY = 32 * 1024;
const MAX_PROMPT = 1000;
const IKOL_TIMEOUT_MS = 6000;
const BRIDGE_HEADER = "x-playchive-bridge";
const PERSIAN_RE = /[\u0600-\u06FF]/;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Accept-Language, A2A-Version, A2A-Extensions",
  "X-Content-Type-Options": "nosniff",
};

const JSON_HEADERS = {
  ...CORS_HEADERS,
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const CARD_HEADERS = {
  ...CORS_HEADERS,
  "Content-Type": "application/json",
  "Cache-Control": "public, max-age=3600",
};

type GameRecord = {
  id: string;
  name: string;
  description: string;
  genre: string;
  playable: boolean;
  runtimeUrl?: string | null;
  publicUrl?: string | null;
  projectUrl?: string | null;
  runtimeType?: string;
  controls?: string[];
  license?: string;
  status?: string;
  studio?: string;
  year?: string;
  artwork?: string | null;
};

type BlogPost = {
  slug: string;
  lang: "en" | "fa";
  title: string;
  description: string;
  excerpt: string;
  date: string;
  updated: string;
  category: string;
  tags: string[];
  games: string[];
  wordCount: number;
  readMinutes: number;
  url: string;
};

export type A2AEnv = {
  IKOL_A2A_URL?: string;
};

type Lang = "fa" | "en";
type Json = Record<string, unknown>;

const GAMES: GameRecord[] = (catalog as { games: GameRecord[] }).games;
const BLOG = blogIndex as {
  posts: { en: BlogPost[]; fa: BlogPost[] };
  topicGaps: { id: string; name: string; genre: string; playUrl: string }[];
};

const FA_FIELDS: Record<string, string> = FIELDS as Record<string, string>;
const FA_DESCRIPTIONS: Record<string, string> = DESCRIPTIONS as Record<string, string>;

const FA_TITLES: Record<string, string> = {
  "marde-ankabooti": "مرد عنکبوتی",
  drift: "دریفت",
  "pacman-mit": "پک‌من",
  "2048": "۲۰۴۸",
  "javascript-tetris": "تتریس",
  "tailuge-billiards": "بیلیارد سه‌بعدی",
  "graveyard-shift": "شیفت گورستان",
  emberhold: "امبرهولد",
  undertow: "آندرتو",
  misremember: "میس‌ریممبر",
};

const FA_CONTROLS: Record<string, string> = {
  keyboard: "کیبورد",
  mouse: "ماوس",
  touch: "لمسی",
  gamepad: "گیم‌پد",
  fullscreen: "تمام‌صفحه",
};

// Map everyday Iranian Persian & English search terms to catalog concepts.
const SEARCH_SYNONYMS: { terms: string[]; match: string[]; genres?: string[]; ids?: string[]; control?: string; playableOnly?: boolean }[] = [
  {
    terms: ["مرد عنکبوتی", "عنکبوتی", "اسپایدرمن", "spiderman", "spider-man", "spider", "mardankaboty", "marde-ankabooti", "swingverse", "تاب خوردن", "تار"],
    match: ["marde-ankabooti", "swing"],
    ids: ["marde-ankabooti"],
  },
  {
    terms: ["دریفت", "tire money", "tire-money", "لایی کشیدن", "لاستیک"],
    match: ["drift", "roundabout"],
    ids: ["drift"],
  },
  {
    terms: ["ماشین بازی", "ماشینی", "ماشین", "مسابقه‌ای", "مسابقه ای", "مسابقه", "ریسینگ", "رالی", "رانندگی", "car game", "car games", "racing", "racer", "rally", "driving"],
    match: ["racing", "race", "rally", "drift", "roundabout", "snow", "track"],
    genres: ["racing", "3d racing"],
    ids: ["drift", "hexgl", "starter-kit-racing", "tuxracer-js"],
  },
  {
    terms: ["بازی تفنگی", "تفنگی", "تفنگ", "تیراندازی", "شوتر", "جنگی", "اکشن", "shooter", "fps", "gun", "guns", "action"],
    match: ["shooter", "fps", "doom", "quake", "shotgun", "action", "zombie", "alien", "space shooter"],
    genres: ["first-person shooter", "fantasy shooter", "action", "zombie survival", "dark fantasy action", "harbour action"],
  },
  {
    terms: ["زامبی", "zombie", "zombies"],
    match: ["zombie", "diner", "graveyard"],
    genres: ["zombie survival"],
    ids: ["graveyard-shift"],
  },
  {
    terms: ["ترسناک", "وحشت", "مخوف", "horror", "scary", "creepy"],
    match: ["horror", "memory", "shadow", "dark", "crypt", "zombie"],
    genres: ["horror", "narrative exploration", "zombie survival"],
    ids: ["misremember", "graveyard-shift", "adarkroom", "saltline"],
  },
  {
    terms: ["فکری", "پازل", "معمایی", "هزارتو", "ماز", "puzzle", "maze", "logic", "gems"],
    match: ["puzzle", "maze", "gem", "boulder", "2048", "tetris", "hextris"],
    genres: ["arcade puzzle", "physics maze", "rock & gem action puzzle"],
  },
  {
    terms: ["استراتژی", "شهرسازی", "شهربازی", "مدیریتی", "قطار", "strategy", "builder", "tycoon", "city"],
    match: ["strategy", "transport", "theme-park", "city", "rail"],
    genres: ["strategy"],
  },
  {
    terms: ["ورزشی", "بیلیارد", "اسنوکر", "اسکی", "sports", "pool", "snooker", "billiards", "ski"],
    match: ["billiard", "snooker", "pool", "ski", "skate", "football", "snow"],
    genres: ["sports"],
    ids: ["tailuge-billiards", "tuxracer-js"],
  },
  {
    terms: ["آرکید", "قدیمی", "کلاسیک", "نوستالژی", "پک من", "پک‌من", "arcade", "retro", "classic", "pacman", "pac-man", "digger"],
    match: ["arcade", "retro", "classic", "pacman", "pellet", "maze", "digger", "tetris"],
    genres: ["arcade", "arcade puzzle"],
  },
  {
    terms: ["ریتمیک", "موزیک", "آهنگ", "موسیقی", "rhythm", "music", "beat"],
    match: ["rhythm", "beat", "track", "music"],
    genres: ["rhythm"],
  },
  {
    terms: ["کاوش", "ماجرایی", "داستانی", "exploration", "adventure", "narrative", "story"],
    match: ["exploration", "adventure", "narrative", "memory", "crypt"],
    genres: ["exploration", "narrative exploration"],
  },
  {
    terms: ["آفلاین", "بدون اینترنت", "کم حجم", "کم‌حجم", "بدون نصب", "offline", "local", "no download", "no install", "quick session", "quick game"],
    match: [],
    playableOnly: true,
  },
  {
    terms: ["لمسی", "موبایل", "گوشی", "تاچ", "touch", "mobile", "phone"],
    match: [],
    control: "touch",
    playableOnly: true,
  },
  {
    terms: ["گیم‌پد", "گیم پد", "دسته", "کنترلر", "gamepad", "controller"],
    match: [],
    control: "gamepad",
    playableOnly: true,
  },
];

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const toFaDigits = (value: string | number) => String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u200c\u200f]+/g, " ")
    .replace(/[؟،؛.!?,:;'"()«»[\]{}—–-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const absUrl = (p: string | null | undefined) => {
  if (!p) return null;
  if (/^https?:\/\//.test(p)) return p;
  return `${SITE}/${p.replace(/^\//, "")}`;
};

// Always prefer the local PLAYCHIVE page (runtimeUrl) for playable games whose publicUrl points upstream.
function resolvePlayUrl(g: GameRecord): string | null {
  if (!g.playable) return null;
  if (g.runtimeUrl && !/^https?:\/\//.test(g.runtimeUrl)) return absUrl(g.runtimeUrl);
  if (g.publicUrl && !/^https?:\/\//.test(g.publicUrl)) return absUrl(g.publicUrl);
  return absUrl(g.runtimeUrl ?? g.publicUrl);
}

function localizeGame(g: GameRecord) {
  const titleFa = FA_TITLES[g.id] ?? null;
  const genreFa = FA_FIELDS[g.genre] ?? g.genre;
  const statusFa = g.status ? (FA_FIELDS[g.status] ?? g.status) : null;
  const licenseFa = g.license ? (FA_FIELDS[g.license] ?? g.license) : null;
  const descriptionFa = FA_DESCRIPTIONS[g.description] ?? FA_FIELDS[g.description] ?? null;
  const controls = g.controls ?? [];
  const controlsFa = controls.map((c) => FA_CONTROLS[c] ?? c);
  return {
    id: g.id,
    name: g.name,
    titleFa,
    displayName: titleFa ? `${titleFa} (${g.name})` : g.name,
    genre: g.genre,
    genreFa,
    playable: g.playable,
    playUrl: resolvePlayUrl(g),
    projectUrl: g.projectUrl ?? null,
    artworkUrl: absUrl(g.artwork),
    controls,
    controlsFa,
    license: g.license ?? "",
    licenseFa: licenseFa ?? "",
    status: g.status ?? "",
    statusFa: statusFa ?? "",
    studio: g.studio ?? "",
    year: g.year ?? "",
    description: g.description,
    descriptionFa,
  };
}

const getDisplayName = (g: ReturnType<typeof localizeGame>, lang: Lang) =>
  lang === "fa" ? (g.titleFa ? `${g.titleFa} (${g.name})` : g.name) : g.name;

export const AGENT_CARD = {
  name: "PLAYCHIVE Game Guide",
  description:
    "Bilingual Persian/English guide to PLAYCHIVE's free, classic and open-source browser games and journal. Searches games by natural Persian or English phrases (e.g. «ماشین بازی», «بازی تفنگی», «مرد عنکبوتی», «دریفت»), lists genres, checks controls & licenses, searches blog guides, and bridges with the Ikol Worker over A2A.",
  version: "1.1.0",
  protocolVersion: "1.0",
  url: A2A_SELF_ENDPOINT,
  supportedInterfaces: [
    { url: A2A_SELF_ENDPOINT, protocolBinding: "JSONRPC", protocolVersion: "1.0" },
    { url: A2A_ENDPOINT, protocolBinding: "JSONRPC", protocolVersion: "1.0" },
  ],
  provider: { organization: "PLAYCHIVE", url: SITE },
  documentationUrl: `${SITE}/agent/`,
  capabilities: {
    streaming: false,
    pushNotifications: false,
    stateTransitionHistory: true,
    extendedAgentCard: false,
    extensions: [
      {
        uri: "urn:playchive:ext:ikol-bridge:v1",
        description: "Connects with the Ikol Worker (ikol.mahankenway.workers.dev/a2a) like Arcane Dice, with loop protection and graceful fallback.",
        required: false,
      },
      {
        uri: "urn:playchive:ext:bilingual-fa-en:v1",
        description: "Auto-detects Persian (fa) and English (en) queries and answers in natural Persian or English.",
        required: false,
      },
      {
        uri: "urn:playchive:ext:catalog-search:v1",
        description: "Returns structured PLAYCHIVE game cards and journal article links from the bundled catalog.",
        required: false,
      },
    ],
  },
  defaultInputModes: ["text/plain", "application/json", "application/vnd.playchive.query+json"],
  defaultOutputModes: ["text/plain", "application/json", "application/vnd.playchive.catalog+json"],
  skills: [
    {
      id: "search-games",
      name: "Search PLAYCHIVE games (EN & FA)",
      description: "Find free browser games by title, genre, topic, or everyday Persian/English search terms and return direct play links.",
      tags: ["games", "retro", "webassembly", "catalog", "search", "persian", "a2a"],
      examples: ["racing games", "ماشین بازی", "بازی مرد عنکبوتی", "دریفت", "بازی تفنگی", "tell me about blasphemer"],
      inputModes: ["text/plain", "application/json"],
      outputModes: ["text/plain", "application/json", "application/vnd.playchive.catalog+json"],
    },
    {
      id: "get-game",
      name: "Game details, controls & license",
      description: "Get full details for a single game including Persian/English description, controls, license, studio, and direct play URL.",
      tags: ["games", "controls", "license", "persian", "details"],
      examples: ["دربارهٔ دریفت توضیح بده", "controls and license for OpenTTD"],
      inputModes: ["text/plain", "application/json"],
      outputModes: ["text/plain", "application/json"],
    },
    {
      id: "list-genres",
      name: "List game genres",
      description: "List every genre in PLAYCHIVE in Persian or English along with total and browser-playable counts.",
      tags: ["games", "genres", "persian"],
      examples: ["چه سبک‌هایی داری؟", "what genres do you have?"],
      inputModes: ["text/plain"],
      outputModes: ["text/plain", "application/json"],
    },
    {
      id: "recommend-games",
      name: "Offline, mobile & gamepad picks",
      description: "Recommend no-install browser games ready for the Offline Pack, phone touch controls, or gamepads.",
      tags: ["offline", "mobile", "touch", "gamepad", "recommendations", "persian"],
      examples: ["چی می‌تونم آفلاین بازی کنم؟", "کدام بازی‌ها کنترل لمسی دارند؟", "What can I play offline?"],
      inputModes: ["text/plain"],
      outputModes: ["text/plain", "application/json"],
    },
    {
      id: "search-blog",
      name: "Search PLAYCHIVE Journal",
      description: "Search published guides and comparisons in the PLAYCHIVE blog in English or Persian.",
      tags: ["blog", "guides", "journal", "persian", "articles"],
      examples: ["مقاله‌های جدید سایت چیا هستن؟", "show me strategy game guides"],
      inputModes: ["text/plain", "application/json"],
      outputModes: ["text/plain", "application/json"],
    },
    {
      id: "ikol-bridge",
      name: "Ikol Worker A2A Bridge",
      description: "Connected to MahanKenway's Ikol Worker (ikol.mahankenway.workers.dev/a2a) for open-ended questions and cross-agent orchestration, matching Arcane Dice's A2A pattern.",
      tags: ["ikol", "equol", "bridge", "a2a", "persian"],
      examples: ["یه بازی باحال برای پنج دقیقه پیشنهاد بده", "Ask Ikol about something new to try"],
      inputModes: ["text/plain", "application/json"],
      outputModes: ["text/plain", "application/json"],
    },
  ],
};

export function handleAgentCard(request: Request): Response {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  return new Response(request.method === "HEAD" ? null : JSON.stringify(AGENT_CARD, null, 2), {
    status: 200,
    headers: CARD_HEADERS,
  });
}

function safeIkolUrl(env: A2AEnv): string {
  const configured = typeof env.IKOL_A2A_URL === "string" ? env.IKOL_A2A_URL.trim() : "";
  if (!configured) return A2A_ENDPOINT;
  try {
    const parsed = new URL(configured);
    if (parsed.protocol === "https:" && parsed.hostname === "ikol.mahankenway.workers.dev" && parsed.pathname === "/a2a") {
      return parsed.toString();
    }
  } catch {
    // ignore invalid override and stay pinned to the allowlisted Ikol endpoint
  }
  return A2A_ENDPOINT;
}

function extractPromptAndMeta(params: Json): { prompt: string; langHint: Lang | null; bridgeForced: boolean; contextId: string | null } {
  const message = (typeof params.message === "object" && params.message !== null ? params.message : {}) as Json;
  const parts = Array.isArray(message.parts) ? message.parts : [];
  const textParts = parts
    .map((part) => (part && typeof part === "object" && typeof (part as Json).text === "string" ? ((part as Json).text as string) : ""))
    .filter(Boolean);
  const dataPart = parts.find((part) => part && typeof part === "object" && typeof (part as Json).data === "object" && (part as Json).data !== null) as
    | { data?: Json }
    | undefined;
  const paramsMeta = (typeof params.metadata === "object" && params.metadata !== null ? params.metadata : {}) as Json;
  const msgMeta = (typeof message.metadata === "object" && message.metadata !== null ? message.metadata : {}) as Json;

  const rawPrompt =
    textParts.join("\n").trim() ||
    (typeof dataPart?.data?.query === "string" ? dataPart.data.query.trim() : "") ||
    (typeof dataPart?.data?.prompt === "string" ? dataPart.data.prompt.trim() : "");

  const rawLang = paramsMeta.lang ?? msgMeta.lang ?? dataPart?.data?.lang;
  const langHint: Lang | null = rawLang === "fa" || rawLang === "en" ? rawLang : null;
  const bridgeForced = paramsMeta.bridgeIkol === true || msgMeta.bridgeIkol === true || dataPart?.data?.bridgeIkol === true;
  const contextId = typeof message.contextId === "string" ? message.contextId : typeof params.contextId === "string" ? params.contextId : null;

  return { prompt: rawPrompt.slice(0, MAX_PROMPT), langHint, bridgeForced, contextId };
}

function detectLang(prompt: string, langHint: Lang | null, acceptLanguage: string | null): Lang {
  if (PERSIAN_RE.test(prompt)) return "fa";
  if (langHint) return langHint;
  if (acceptLanguage && /^fa\b/i.test(acceptLanguage.trim())) return "fa";
  return "en";
}

function listGenres() {
  const m = new Map<string, { genre: string; genreFa: string; games: number; playable: number }>();
  for (const g of GAMES) {
    const entry = m.get(g.genre) ?? { genre: g.genre, genreFa: FA_FIELDS[g.genre] ?? g.genre, games: 0, playable: 0 };
    entry.games++;
    if (g.playable) entry.playable++;
    m.set(g.genre, entry);
  }
  return [...m.values()].sort((a, b) => b.playable - a.playable || a.genre.localeCompare(b.genre));
}

function findExactGame(query: string): ReturnType<typeof localizeGame> | null {
  const nq = norm(query);
  for (const g of GAMES) {
    const fa = FA_TITLES[g.id];
    const idClean = g.id.replace(/-/g, " ");
    if (
      nq === g.id.toLowerCase() ||
      nq === idClean ||
      nq === g.name.toLowerCase() ||
      (fa && nq.includes(norm(fa))) ||
      nq.includes(g.name.toLowerCase()) && g.name.length >= 4
    ) {
      return localizeGame(g);
    }
  }
  return null;
}

function searchGamesSmart(query: string): { games: ReturnType<typeof localizeGame>[]; intent: string; controlFilter?: string; playableOnly?: boolean } {
  const nq = norm(query);
  const matchedIds = new Set<string>();
  const matchedGenres = new Set<string>();
  const matchedTerms = new Set<string>();
  let controlFilter: string | undefined;
  let playableOnly = false;
  let intent = "search";

  for (const syn of SEARCH_SYNONYMS) {
    if (syn.terms.some((t) => nq.includes(norm(t)))) {
      syn.ids?.forEach((id) => matchedIds.add(id));
      syn.genres?.forEach((gn) => matchedGenres.add(gn));
      syn.match.forEach((m) => matchedTerms.add(m));
      if (syn.control) {
        controlFilter = syn.control;
        intent = "recommend";
      }
      if (syn.playableOnly) {
        playableOnly = true;
        intent = "recommend";
      }
    }
  }

  // Tokenize free-text fallback for English/Persian queries.
  const stopWords = new Set([
    "show", "me", "the", "a", "an", "for", "and", "or", "in", "on", "of", "to", "with", "free", "best", "good",
    "find", "game", "games", "play", "browser", "local", "more", "about", "tell", "include", "how", "plays",
    "whether", "runs", "locally", "playchive", "controls", "license", "licence", "which", "have", "what", "can", "i",
    "offline", "touch", "mobile", "phone", "gamepad", "controller",
    "یه", "یک", "بازی", "بازی‌های", "بازیهای", "رو", "را", "بده", "نشان", "نشون", "بگو", "درباره", "دربارهٔ",
    "بیشتر", "توضیح", "بهترین", "رایگان", "خوب", "کدام", "کدوم", "چه", "چی", "چیه", "چیا", "هست", "دارن", "دارند", "داره", "دارد",
    "روی", "توی", "در", "که", "از", "با", "برای", "این", "می", "میشه", "می‌شود", "میتونم", "می‌تونم", "میتونیم", "می‌تونیم",
    "تونم", "تونی", "تونیم", "تونید", "شه", "شود", "شو", "کنم", "کنی", "کنیم", "کنید", "سبک", "کنترل", "کنترل‌ها", "محلی", "اجرا", "نه", "یا",
    "آفلاین", "افلاین", "بدون", "اینترنت", "لمسی", "گوشی", "موبایل", "تاچ", "گیم", "پد", "گیم‌پد", "دسته", "کنترلر",
    "چیز", "چیزی", "بی", "ربط",
  ]);
  const tokens = nq
    .split(/[^a-z0-9\u0600-\u06FF]+/i)
    .filter((tok) => tok.length >= 2 && !stopWords.has(tok));
  const hasTopicMatch = matchedIds.size > 0 || matchedGenres.size > 0 || matchedTerms.size > 0;
  const wordMatch = (hay: string, tok: string) => {
    if (tok.length >= 4) return hay.includes(tok);
    return hay.split(/[^a-z0-9\u0600-\u06FF]+/i).includes(tok);
  };

  const scored = GAMES.map((g) => {
    const loc = localizeGame(g);
    let score = 0;
    const hay = norm(`${g.id} ${g.name} ${loc.titleFa ?? ""} ${g.genre} ${loc.genreFa} ${g.description} ${loc.descriptionFa ?? ""} ${g.studio ?? ""}`);

    if (matchedIds.has(g.id)) score += 120;
    if (matchedGenres.has(g.genre.toLowerCase())) score += 45;
    for (const term of matchedTerms) {
      if (hay.includes(term)) score += 18;
    }
    for (const tok of tokens) {
      if (g.id.toLowerCase() === tok || g.name.toLowerCase() === tok || (loc.titleFa && norm(loc.titleFa) === tok)) {
        score += 60;
      } else if (wordMatch(g.id.toLowerCase().replace(/-/g, " "), tok) || wordMatch(g.name.toLowerCase(), tok) || (loc.titleFa && wordMatch(norm(loc.titleFa), tok))) {
        score += 45;
      } else if (wordMatch(hay, tok)) {
        score += 15;
      }
    }

    if (playableOnly && !g.playable) score = 0;
    if (controlFilter && !(g.controls ?? []).includes(controlFilter)) score = 0;

    // If user asked purely for offline/touch/gamepad without extra topic words, score all matching playable games.
    if (score === 0 && (playableOnly || controlFilter) && tokens.length === 0 && !hasTopicMatch) {
      if (g.playable && (!controlFilter || (g.controls ?? []).includes(controlFilter))) {
        score = g.id === "marde-ankabooti" || g.id === "drift" || g.id === "hexgl" || g.id === "graveyard-shift" ? 30 : 20;
      }
    }

    if (score > 0 && g.playable) score += 8;
    return { game: loc, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || Number(b.game.playable) - Number(a.game.playable) || a.game.name.localeCompare(b.game.name));

  return { games: scored.slice(0, 8).map((x) => x.game), intent, controlFilter, playableOnly };
}

function searchBlogPosts(query: string, lang: Lang): BlogPost[] {
  const pool = BLOG.posts[lang] ?? [];
  const fallbackPool = BLOG.posts[lang === "fa" ? "en" : "fa"] ?? [];
  const combined = pool.length ? pool : fallbackPool;
  const nq = norm(query);
  const tokens = nq
    .split(/[^a-z0-9\u0600-\u06FF]+/i)
    .filter((t) => t.length >= 2 && !["مقاله", "مقاله‌ها", "مقالهها", "وبلاگ", "بلاگ", "آموزش", "راهنما", "جدید", "سایت", "blog", "post", "posts", "article", "articles", "guide", "guides", "journal", "show", "me"].includes(t));

  if (!tokens.length) return combined.slice(0, 6);
  const hits = combined.filter((p) => {
    const hay = norm(`${p.title} ${p.description} ${p.excerpt} ${p.category} ${p.tags.join(" ")} ${p.games.join(" ")}`);
    return tokens.some((t) => hay.includes(t));
  });
  return (hits.length ? hits : combined).slice(0, 6);
}

function formatGameSummaryLine(g: ReturnType<typeof localizeGame>, lang: Lang): string {
  const name = getDisplayName(g, lang);
  if (lang === "fa") {
    const status = g.playable ? (g.playUrl ?? "آمادهٔ اجرا در مرورگر") : "معرفی در آرشیو";
    return `• ${name} (${g.genreFa}): ${status}`;
  }
  return g.playable ? `- ${g.name} (${g.genre}): ${g.playUrl ?? "playable in browser"}` : `- ${g.name} (${g.genre}) [catalog entry]`;
}

function formatGameDetailReply(g: ReturnType<typeof localizeGame>, lang: Lang): string {
  if (lang === "fa") {
    const controls = g.controlsFa.length ? g.controlsFa.join("، ") : "کیبورد / مرورگر";
    const desc = g.descriptionFa ?? g.description;
    const lines = [
      `${getDisplayName(g, "fa")} — سبک: ${g.genreFa}`,
      desc,
      g.playable ? `وضعیت: رایگان و آمادهٔ اجرا مستقیم در مرورگر روی PLAYCHIVE.` : `وضعیت: معرفی‌شده در آرشیو (${g.statusFa || g.status}).`,
      `کنترل‌ها: ${controls}`,
    ];
    if (g.licenseFa || g.license) lines.push(`مجوز: ${g.licenseFa || g.license}`);
    if (g.playUrl) lines.push(`لینک بازی: ${g.playUrl}`);
    else if (g.projectUrl) lines.push(`لینک پروژه: ${g.projectUrl}`);
    return lines.join("\n");
  }
  const controls = g.controls.length ? g.controls.join(", ") : "browser";
  const lines = [
    `${g.name} — ${g.genre}`,
    g.description,
    g.playable ? "Status: playable directly in your browser on PLAYCHIVE." : `Status: catalog entry (${g.status}).`,
    `Controls: ${controls}`,
  ];
  if (g.license) lines.push(`License: ${g.license}`);
  if (g.playUrl) lines.push(`Play: ${g.playUrl}`);
  else if (g.projectUrl) lines.push(`Project: ${g.projectUrl}`);
  return lines.join("\n");
}

function isUsefulIkolText(text: string, lang: Lang): boolean {
  const clean = text.trim();
  if (!clean) return false;
  if (/no matching games found on playchive/i.test(clean)) return false;
  // When the user asked in Persian, require Persian script so an English canned fallback doesn't overwrite Persian answers.
  if (lang === "fa" && !PERSIAN_RE.test(clean)) return false;
  return true;
}

async function callIkolWorker(
  env: A2AEnv,
  prompt: string,
  lang: Lang,
  contextId: string | null,
): Promise<{ text: string; data: Json | null; used: boolean }> {
  const target = safeIkolUrl(env);
  try {
    const response = await fetch(target, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "A2A-Version": "1.0",
        "Accept-Language": lang,
        [BRIDGE_HEADER]: "1",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: crypto.randomUUID(),
        method: "SendMessage",
        params: {
          message: {
            role: "ROLE_USER",
            ...(contextId ? { contextId } : {}),
            parts: [{ text: prompt }],
            metadata: { lang, source: "playchive-a2a" },
          },
          metadata: { lang, source: "playchive-a2a" },
        },
      }),
      signal: AbortSignal.timeout(IKOL_TIMEOUT_MS),
    });
    if (!response.ok) return { text: "", data: null, used: false };
    const payload = (await response.json()) as {
      result?: {
        message?: { parts?: Array<{ text?: string; data?: Json }> };
        status?: { message?: { parts?: Array<{ text?: string; data?: Json }> } };
      };
      error?: unknown;
    };
    if (payload.error) return { text: "", data: null, used: false };
    const parts = payload.result?.status?.message?.parts ?? payload.result?.message?.parts ?? [];
    const text = parts
      .map((p) => (typeof p?.text === "string" ? p.text : ""))
      .filter(Boolean)
      .join("\n")
      .trim();
    const data = (parts.find((p) => p?.data && typeof p.data === "object")?.data as Json | undefined) ?? null;
    if (!isUsefulIkolText(text, lang)) return { text: "", data: null, used: false };
    return { text, data, used: true };
  } catch {
    return { text: "", data: null, used: false };
  }
}

function buildEnvelope(params: {
  rpcId: string | number;
  userPrompt: string;
  replyText: string;
  data: Json;
  lang: Lang;
  intent: string;
  contextId: string | null;
  ikolBridged: boolean;
  bridgeTarget: string;
}) {
  const taskId = crypto.randomUUID();
  const messageId = crypto.randomUUID();
  const contextId = params.contextId || crypto.randomUUID();
  const timestamp = new Date().toISOString();
  const playableGames = GAMES.filter((g) => g.playable).length;

  const parts = [
    { kind: "text", text: params.replyText, mediaType: "text/plain" },
    { kind: "data", data: params.data, mediaType: "application/vnd.playchive.catalog+json" },
  ];
  const agentMessage = {
    messageId,
    contextId,
    taskId,
    role: "ROLE_AGENT",
    parts,
  };
  const userMessage = {
    role: "ROLE_USER",
    parts: [{ text: params.userPrompt }],
  };

  return {
    jsonrpc: "2.0",
    id: params.rpcId,
    result: {
      id: taskId,
      contextId,
      status: {
        state: "completed",
        message: agentMessage,
        timestamp,
      },
      // Direct message alias for A2A v1.0 clients (and Ikol UI) that read result.message.parts.
      message: agentMessage,
      artifacts: [
        {
          artifactId: `artifact_${crypto.randomUUID()}`,
          name: `playchive_${params.intent}`,
          description: "PLAYCHIVE bilingual catalog & Ikol A2A response",
          parts,
          index: 0,
          lastChunk: true,
        },
      ],
      history: [userMessage, agentMessage],
      metadata: {
        handledBy: "playchive-a2a-edge",
        bridgeTarget: params.bridgeTarget,
        ikolBridged: params.ikolBridged,
        lang: params.lang,
        intent: params.intent,
        totalGames: GAMES.length,
        playableGames,
      },
    },
  };
}

const rpcFail = (id: unknown, code: number, message: string, status = 200) =>
  new Response(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }), { status, headers: JSON_HEADERS });

export async function handleA2a(request: Request, env: A2AEnv = {}): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method !== "POST") {
    return new Response("This A2A endpoint accepts POST (JSON-RPC 2.0).", {
      status: 405,
      headers: { ...CORS_HEADERS, "Content-Type": "text/plain; charset=utf-8", Allow: "POST, OPTIONS" },
    });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY) return rpcFail(null, -32600, "Request too large", 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return rpcFail(null, -32700, "Parse error", 400);
  }

  if (typeof body !== "object" || body === null || Array.isArray(body) || (body as Json).jsonrpc !== "2.0") {
    return rpcFail(null, -32600, "Invalid Request: expected a single JSON-RPC 2.0 object", 400);
  }

  const msg = body as { id?: unknown; method?: unknown; params?: unknown };
  if (typeof msg.id !== "string" && typeof msg.id !== "number") {
    return rpcFail(null, -32600, "Invalid Request: id must be a string or number", 400);
  }
  if (typeof msg.method !== "string") {
    return rpcFail(msg.id, -32600, "Invalid Request: method is required", 400);
  }

  const method = msg.method;
  const params = (typeof msg.params === "object" && msg.params !== null && !Array.isArray(msg.params) ? msg.params : {}) as Json;

  if (method === "GetCard" || method === "agent/getAuthenticatedExtendedCard") {
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: AGENT_CARD }), { status: 200, headers: JSON_HEADERS });
  }
  if (method === "tasks/get" || method === "GetTask") {
    return rpcFail(msg.id, -32001, "This A2A endpoint is stateless; completed replies are returned immediately from SendMessage.");
  }
  if (method !== "SendMessage" && method !== "message/send") {
    return rpcFail(msg.id, -32601, `Method not found: ${method}`);
  }

  const { prompt, langHint, bridgeForced, contextId } = extractPromptAndMeta(params);
  if (!prompt) return rpcFail(msg.id, -32602, "Message text is required in params.message.parts.");

  const lang = detectLang(prompt, langHint, request.headers.get("accept-language"));
  const nq = norm(prompt);
  const fromBridge = request.headers.get(BRIDGE_HEADER) === "1";
  const bridgeTarget = safeIkolUrl(env);

  // 1) Greeting intent
  const isGreeting = /^(سلام|درود|خوبی|چطوری|صبحت بخیر|عصرت بخیر|hi|hello|hey|yo|salam)(\b|[!.,؟?]|$)/i.test(nq) && nq.length <= 40;
  if (isGreeting && !bridgeForced) {
    const featured = ["marde-ankabooti", "drift", "hexgl", "graveyard-shift"]
      .map((id) => GAMES.find((g) => g.id === id))
      .filter((g): g is GameRecord => Boolean(g))
      .map(localizeGame);
    const replyText =
      lang === "fa"
        ? "سلام! من راهنمای بازی‌های PLAYCHIVE هستم و به Ikol هم وصلم. می‌تونی فارسی یا انگلیسی بپرسی؛ مثلاً بگو «ماشین بازی»، «مرد عنکبوتی»، «بازی تفنگی»، «آفلاین چی دارم؟» یا «چه سبک‌هایی داری؟»."
        : "Hi! I am the PLAYCHIVE guide, bridged with Ikol. Ask in English or Persian for racing games, action shooters, offline picks, controls, licenses, or Journal guides.";
    return new Response(
      JSON.stringify(
        buildEnvelope({
          rpcId: msg.id,
          userPrompt: prompt,
          replyText,
          data: { total: featured.length, games: featured },
          lang,
          intent: "greeting",
          contextId,
          ikolBridged: false,
          bridgeTarget,
        }),
      ),
      { status: 200, headers: JSON_HEADERS },
    );
  }

  // 2) List genres intent
  const asksGenres = /(چه سبک|سبک‌ها|سبکها|ژانرها|ژانر‌ها|ژانرهای|list genres|what genres|all genres|genres do you have|categories)/i.test(nq);
  if (asksGenres && !bridgeForced) {
    const genres = listGenres();
    const replyText =
      lang === "fa"
        ? `توی PLAYCHIVE این سبک‌ها هستن:\n${genres.map((x) => `• ${x.genreFa}: ${toFaDigits(x.games)} بازی (${toFaDigits(x.playable)} بازی آماده در مرورگر)`).join("\n")}\n\nاسم هر سبکی رو بفرستی، بازی‌هایش رو برات میارم.`
        : `PLAYCHIVE includes these genres:\n${genres.map((x) => `- ${x.genre}: ${x.games} total (${x.playable} playable in browser)`).join("\n")}`;
    return new Response(
      JSON.stringify(
        buildEnvelope({
          rpcId: msg.id,
          userPrompt: prompt,
          replyText,
          data: { total: genres.length, genres },
          lang,
          intent: "list_genres",
          contextId,
          ikolBridged: false,
          bridgeTarget,
        }),
      ),
      { status: 200, headers: JSON_HEADERS },
    );
  }

  // 3) Blog / journal search intent
  const asksBlog = /(مقاله|مقاله‌ها|مقالهها|وبلاگ|بلاگ|آموزش|راهنمای کامل|blog|journal|article|articles|guide|guides)/i.test(nq);
  if (asksBlog && !bridgeForced) {
    const posts = searchBlogPosts(prompt, lang);
    const replyText =
      lang === "fa"
        ? posts.length
          ? `${toFaDigits(posts.length)} مقاله در مجلهٔ PLAYCHIVE پیدا شد:\n${posts.map((p) => `• ${p.title}: ${p.url}`).join("\n")}`
          : "فعلاً مقاله‌ای با این موضوع پیدا نشد. یه کلیدواژهٔ کوتاه‌تر امتحان کن."
        : posts.length
          ? `Found ${posts.length} article(s) in the PLAYCHIVE Journal:\n${posts.map((p) => `- ${p.title}: ${p.url}`).join("\n")}`
          : "No matching articles were found in the PLAYCHIVE Journal.";
    return new Response(
      JSON.stringify(
        buildEnvelope({
          rpcId: msg.id,
          userPrompt: prompt,
          replyText,
          data: { total: posts.length, lang, posts },
          lang,
          intent: "search_blog",
          contextId,
          ikolBridged: false,
          bridgeTarget,
        }),
      ),
      { status: 200, headers: JSON_HEADERS },
    );
  }

  // 4) Specific game detail question
  const asksDetail = /(درباره|توضیح|معرفی|کنترل|مجوز|لایسنس|ساخته|چطوری بازی|tell me about|more about|how does|controls|license|licence)/i.test(nq);
  const exactGame = findExactGame(prompt);
  if (exactGame && (asksDetail || nq.split(/\s+/).length <= 4) && !bridgeForced) {
    const replyText = formatGameDetailReply(exactGame, lang);
    return new Response(
      JSON.stringify(
        buildEnvelope({
          rpcId: msg.id,
          userPrompt: prompt,
          replyText,
          data: { total: 1, games: [exactGame] },
          lang,
          intent: "get_game",
          contextId,
          ikolBridged: false,
          bridgeTarget,
        }),
      ),
      { status: 200, headers: JSON_HEADERS },
    );
  }

  // 5) Smart bilingual catalog search & recommendations
  const search = searchGamesSmart(prompt);
  if (search.games.length && !bridgeForced) {
    const headerFa = search.controlFilter === "touch"
      ? `${toFaDigits(search.games.length)} بازی با کنترل لمسی برای گوشی پیدا کردم:`
      : search.controlFilter === "gamepad"
        ? `${toFaDigits(search.games.length)} بازی با پشتیبانی گیم‌پد پیدا کردم:`
        : search.playableOnly
          ? `${toFaDigits(search.games.length)} بازی آماده برای بازی آفلاین در مرورگر:`
          : `${toFaDigits(search.games.length)} بازی روی PLAYCHIVE پیدا شد:`;
    const headerEn = search.controlFilter === "touch"
      ? `Found ${search.games.length} game(s) with touch controls:`
      : search.controlFilter === "gamepad"
        ? `Found ${search.games.length} game(s) with gamepad support:`
        : search.playableOnly
          ? `Found ${search.games.length} browser-playable game(s) ready for Offline Pack:`
          : `Found ${search.games.length} game(s) on PLAYCHIVE:`;
    const replyText = [lang === "fa" ? headerFa : headerEn, ...search.games.map((g) => formatGameSummaryLine(g, lang))].join("\n");
    return new Response(
      JSON.stringify(
        buildEnvelope({
          rpcId: msg.id,
          userPrompt: prompt,
          replyText,
          data: { total: search.games.length, games: search.games },
          lang,
          intent: search.intent,
          contextId,
          ikolBridged: false,
          bridgeTarget,
        }),
      ),
      { status: 200, headers: JSON_HEADERS },
    );
  }

  // 6) Bridge open-ended queries to the Ikol Worker (just like Arcane Dice), with loop guard & safe fallback.
  if (!fromBridge) {
    const bridged = await callIkolWorker(env, prompt, lang, contextId);
    if (bridged.used) {
      return new Response(
        JSON.stringify(
          buildEnvelope({
            rpcId: msg.id,
            userPrompt: prompt,
            replyText: bridged.text,
            data: bridged.data ?? { total: 0, games: [] },
            lang,
            intent: "ikol_bridge",
            contextId,
            ikolBridged: true,
            bridgeTarget,
          }),
        ),
        { status: 200, headers: JSON_HEADERS },
      );
    }
  }

  // 7) Helpful bilingual fallback with top playable picks (never returns a dead end).
  const suggestions = ["marde-ankabooti", "drift", "hexgl", "graveyard-shift", "openttd"]
    .map((id) => GAMES.find((g) => g.id === id))
    .filter((g): g is GameRecord => Boolean(g))
    .map(localizeGame);
  const fallbackText =
    lang === "fa"
      ? `برای «${prompt}» نتیجهٔ دقیقی پیدا نکردم. می‌تونی مثلاً بگی «ماشین بازی»، «بازی تفنگی»، «مرد عنکبوتی»، «دریفت»، «ترسناک» یا «چه سبک‌هایی داری؟». فعلاً این بازی‌های آماده رو ببین:\n${suggestions.map((g) => formatGameSummaryLine(g, "fa")).join("\n")}`
      : `I could not find an exact match for "${prompt}". Try asking for "racing games", "shooters", "offline", "touch controls", "what genres do you have?", or "blog guides". Here are a few popular picks ready in your browser:\n${suggestions.map((g) => formatGameSummaryLine(g, "en")).join("\n")}`;

  return new Response(
    JSON.stringify(
      buildEnvelope({
        rpcId: msg.id,
        userPrompt: prompt,
        replyText: fallbackText,
        data: { total: 0, suggestions, games: [] },
        lang,
        intent: "fallback",
        contextId,
        ikolBridged: false,
        bridgeTarget,
      }),
    ),
    { status: 200, headers: JSON_HEADERS },
  );
}

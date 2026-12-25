// worker/blog-api.ts
// Authenticated Cue AI ingestion + Full-Access Studio API for PLAYCHIVE Journal.
//
// Security model:
// - GET    /api/blog/cue-schema              : Public read-only contract + topic gaps (zero secrets).
// - POST   /api/blog/cue-draft               : Requires CUE_WEBHOOK_SECRET. Verifies HMAC-SHA256
//                                              (`X-Cue-Signature: sha256=<hex>`) in constant time.
// - GET    /api/blog/cue-studio/status       : Requires Bearer CUE_STUDIO_TOKEN (fail-closed 503 if unset).
// - POST   /api/blog/cue-studio/publish      : Requires Bearer CUE_STUDIO_TOKEN. Supports `draft-pr`,
//                                              direct commit `publish` to main (create/update), or `kv`.
// - GET    /api/blog/cue-studio/draft/<slug> : Requires Bearer CUE_STUDIO_TOKEN. Reads a saved KV draft.
// - DELETE /api/blog/cue-studio/draft/<slug> : Requires Bearer CUE_STUDIO_TOKEN. Deletes a saved KV draft.
//
// Zero hardcoded secrets; strict constant-time token comparison; validates slug, date, game IDs,
// payload size, and URL schemes on every write.

import catalog from "../data/games.json";
import blogIndex from "../data/blog-index.json";

export interface BlogKV {
  get(k: string): Promise<string | null>;
  put(k: string, v: string): Promise<void>;
  delete?(k: string): Promise<void>;
  list?(opts?: { prefix?: string; limit?: number }): Promise<{ keys: { name: string }[] }>;
}

export interface BlogEnv {
  CUE_WEBHOOK_SECRET?: string;
  CUE_STUDIO_TOKEN?: string;
  CUE_PASSCODE?: string;
  CUE_SESSION_SECRET?: string;
  GITHUB_TOKEN?: string;
  GITHUB_REPO?: string; // e.g. "MahanKenway/PlayChive"
  FAVORITES?: BlogKV;
}

export const BLOG_API_PATHS = [
  "/api/blog/cue-setup",
  "/api/blog/cue-schema",
  "/api/blog/cue-auth-state",
  "/api/blog/cue-login",
  "/api/blog/cue-draft",
  "/api/blog/cue-studio/status",
  "/api/blog/cue-studio/publish",
];

export function isBlogApiPath(pathname: string): boolean {
  return BLOG_API_PATHS.includes(pathname) || pathname.startsWith("/api/blog/cue-studio/draft/");
}

const MAX_BODY_BYTES = 128 * 1024;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const KNOWN_GAMES = new Set((catalog as { games: { id: string }[] }).games.map((g) => g.id));

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body, null, 2), { status, headers: JSON_HEADERS });

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0;
}

async function verifyHmacSha256(secret: string, rawBody: string, headerValue: string | null): Promise<boolean> {
  if (!headerValue) return false;
  const match = headerValue.trim().match(/^sha256=([a-f0-9]{64})$/i);
  if (!match) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(rawBody)));
  const computed = [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
  return timingSafeEqualStr(computed, match[1].toLowerCase());
}

const SESSION_TTL_SEC = 2 * 60 * 60; // 2 hours
const MAX_LOGIN_BODY_BYTES = 4096;
const MAX_LOGIN_ATTEMPTS = 6;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const SESSION_TOKEN_RE = /^(\d{10,12})\.([a-f0-9]{32})\.([a-f0-9]{64})$/;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(request: Request): string {
  const cf = request.headers.get("CF-Connecting-IP");
  if (cf && cf.trim()) return cf.trim();
  const xff = request.headers.get("X-Forwarded-For");
  if (xff && xff.trim()) return xff.split(",")[0].trim();
  return "unknown";
}

function checkLoginRateLimit(ip: string): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  if (loginAttempts.size > 500) {
    for (const [k, v] of loginAttempts) {
      if (v.resetAt <= now) loginAttempts.delete(k);
    }
  }
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) return { allowed: true };
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true };
}

function recordLoginFailure(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

async function deriveSessionSecret(env: BlogEnv): Promise<string | null> {
  const explicit = (env.CUE_SESSION_SECRET || "").trim();
  if (explicit) return explicit;
  const passcode = (env.CUE_PASSCODE || "").trim();
  if (!passcode) return null;
  const enc = new TextEncoder();
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(`playchive-cue-session-v1:${passcode}`)));
  return [...digest].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacHex(secret: string, data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  return [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function issueSessionToken(secret: string): Promise<{ token: string; expiresIn: number }> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  const nonce = [...nonceBytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  const payload = `${exp}.${nonce}`;
  const sig = await hmacHex(secret, payload);
  return { token: `${payload}.${sig}`, expiresIn: SESSION_TTL_SEC };
}

async function verifySessionToken(token: string, secret: string): Promise<boolean> {
  const m = token.match(SESSION_TOKEN_RE);
  if (!m) return false;
  const exp = Number(m[1]);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return false;
  const expectedSig = await hmacHex(secret, `${m[1]}.${m[2]}`);
  return timingSafeEqualStr(m[3], expectedSig);
}

async function timingSafeComparePasscode(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [ah, bh] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const ab = new Uint8Array(ah);
  const bb = new Uint8Array(bh);
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i];
  return diff === 0 && a.length > 0 && b.length > 0;
}

async function checkStudioBearer(
  request: Request,
  env: BlogEnv,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const expected = (env.CUE_STUDIO_TOKEN || "").trim();
  const passcode = (env.CUE_PASSCODE || "").trim();
  if (!expected && !passcode) {
    return {
      ok: false,
      status: 503,
      error: "CUE_PASSCODE or CUE_STUDIO_TOKEN is not configured on this Worker yet.",
    };
  }
  const auth = request.headers.get("Authorization") || "";
  const match = auth.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return { ok: false, status: 401, error: "Invalid or missing Bearer token" };
  }
  const bearer = match[1];
  if (expected && timingSafeEqualStr(bearer, expected)) {
    return { ok: true };
  }
  const sessionSecret = await deriveSessionSecret(env);
  if (sessionSecret && (await verifySessionToken(bearer, sessionSecret))) {
    return { ok: true };
  }
  return { ok: false, status: 401, error: "Invalid or expired Bearer token" };
}

type LangPayload = {
  title: string;
  description: string;
  excerpt: string;
  category: string;
  author?: string;
  tags?: string[];
  keyTakeaway?: string;
  sources?: { label: string; url: string }[];
  faq?: { q: string; a: string }[];
  markdown: string;
};

function isSafeHttpsUrl(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function validateLangPayload(
  lang: string,
  p: unknown,
  minChars = 120,
): { ok: true; data: LangPayload } | { ok: false; error: string } {
  if (typeof p !== "object" || p === null || Array.isArray(p)) return { ok: false, error: `${lang} must be an object` };
  const obj = p as Record<string, unknown>;
  for (const key of ["title", "description", "excerpt", "category", "markdown"]) {
    if (typeof obj[key] !== "string" || !(obj[key] as string).trim()) {
      return { ok: false, error: `${lang}.${key} must be a non-empty string` };
    }
  }
  const md = obj.markdown as string;
  if (md.length < minChars || md.length > 50000) {
    return { ok: false, error: `${lang}.markdown length must be ${minChars}-50000 chars` };
  }
  if (/(?:javascript|data|vbscript):/i.test(md)) {
    return { ok: false, error: `${lang}.markdown contains a forbidden URL scheme` };
  }
  const sources = Array.isArray(obj.sources) ? obj.sources : [];
  for (const s of sources) {
    if (typeof s !== "object" || s === null || !isSafeHttpsUrl((s as { url?: unknown }).url)) {
      return { ok: false, error: `${lang}.sources entries must include a valid http/https url` };
    }
  }
  return { ok: true, data: obj as unknown as LangPayload };
}

function toFrontmatterMarkdown(
  slug: string,
  lang: "en" | "fa",
  date: string,
  games: string[],
  p: LangPayload,
  featured = false,
): string {
  const esc = (s: string) => JSON.stringify(s.replace(/\r?\n/g, " ").trim());
  const defaultAuthor = lang === "fa" ? "ماهان توکلی" : "Mahan Tavakoli";
  const author = typeof p.author === "string" && p.author.trim() ? p.author.trim() : defaultAuthor;
  const lines = [
    "---",
    `slug: ${slug}`,
    `lang: ${lang}`,
    `title: ${esc(p.title)}`,
    `description: ${esc(p.description)}`,
    `excerpt: ${esc(p.excerpt)}`,
    `date: ${date}`,
    `updated: ${date}`,
    `author: ${esc(author)}`,
    `authorUrl: https://github.com/MahanKenway`,
    `category: ${esc(p.category)}`,
    "tags:",
    ...((p.tags ?? ["open-source"]).slice(0, 8).map((t) => `  - ${esc(String(t))}`)),
    "games:",
    ...games.map((g) => `  - ${g}`),
    `featured: ${featured ? "true" : "false"}`,
    "draft: false",
    ...(p.keyTakeaway ? [`keyTakeaway: ${esc(p.keyTakeaway)}`] : []),
    ...((p.sources ?? []).length
      ? ["sources:", ...p.sources!.slice(0, 8).flatMap((s) => [`  - label: ${esc(s.label)}`, `    url: ${s.url}`])]
      : []),
    ...((p.faq ?? []).length
      ? ["faq:", ...p.faq!.slice(0, 6).flatMap((f) => [`  - q: ${esc(f.q)}`, `    a: ${esc(f.a)}`])]
      : []),
    "---",
    "",
    p.markdown.trim(),
    "",
  ];
  return lines.join("\n");
}

function utf8ToBase64(s: string): string {
  const bytes = new TextEncoder().encode(s);
  const chunk = 0x8000;
  let bin = "";
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function githubHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "PLAYCHIVE-Cue-Publisher/1.0",
    "Content-Type": "application/json",
  };
}

async function getGithubFileSha(api: string, headers: Record<string, string>, path: string, ref: string): Promise<string | undefined> {
  const res = await fetch(`${api}/contents/${path}?ref=${encodeURIComponent(ref)}`, { headers });
  if (!res.ok) return undefined;
  const data = (await res.json()) as { sha?: string };
  return data.sha;
}

async function openGithubDraftPr(
  env: BlogEnv,
  slug: string,
  enMd: string,
  faMd: string,
  title: string,
): Promise<{ prUrl: string; branch: string }> {
  const repo = env.GITHUB_REPO || "MahanKenway/PlayChive";
  const headers = githubHeaders(env.GITHUB_TOKEN!);
  const api = `https://api.github.com/repos/${repo}`;
  const refRes = await fetch(`${api}/git/ref/heads/main`, { headers });
  if (!refRes.ok) throw new Error(`GitHub base ref lookup failed (${refRes.status})`);
  const baseSha = ((await refRes.json()) as { object: { sha: string } }).object.sha;

  const branch = `cue-blog/${slug}-${Date.now().toString(36)}`;
  const mkRef = await fetch(`${api}/git/refs`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha }),
  });
  if (!mkRef.ok) throw new Error(`GitHub branch creation failed (${mkRef.status})`);

  for (const [path, content] of [
    [`content/blog/en/${slug}.md`, enMd],
    [`content/blog/fa/${slug}.md`, faMd],
  ] as const) {
    const sha = await getGithubFileSha(api, headers, path, branch);
    const putRes = await fetch(`${api}/contents/${path}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message: `blog: ${sha ? "update" : "add"} ${path} (Cue Studio draft)`,
        content: utf8ToBase64(content),
        branch,
        ...(sha ? { sha } : {}),
      }),
    });
    if (!putRes.ok) throw new Error(`GitHub commit failed for ${path} (${putRes.status})`);
  }

  const prRes = await fetch(`${api}/pulls`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: `Blog draft: ${title}`,
      head: branch,
      base: "main",
      draft: true,
      body: "Bilingual article submitted via PLAYCHIVE Cue Studio.\n\nReview facts, tone, and links before merging. Merging triggers the lightweight blog publish workflow (no WASM rebuild).",
    }),
  });
  if (!prRes.ok) throw new Error(`GitHub PR creation failed (${prRes.status})`);
  const pr = (await prRes.json()) as { html_url: string };
  return { prUrl: pr.html_url, branch };
}

async function commitDirectlyToMain(
  env: BlogEnv,
  slug: string,
  enMd: string,
  faMd: string,
  title: string,
): Promise<{ commitUrls: string[]; branch: string }> {
  const repo = env.GITHUB_REPO || "MahanKenway/PlayChive";
  const headers = githubHeaders(env.GITHUB_TOKEN!);
  const api = `https://api.github.com/repos/${repo}`;
  const commitUrls: string[] = [];

  for (const [path, content] of [
    [`content/blog/en/${slug}.md`, enMd],
    [`content/blog/fa/${slug}.md`, faMd],
  ] as const) {
    const sha = await getGithubFileSha(api, headers, path, "main");
    const putRes = await fetch(`${api}/contents/${path}`, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message: `blog: ${sha ? "update" : "publish"} ${path} (${title})`,
        content: utf8ToBase64(content),
        branch: "main",
        ...(sha ? { sha } : {}),
      }),
    });
    if (!putRes.ok) throw new Error(`GitHub main commit failed for ${path} (${putRes.status})`);
    const body = (await putRes.json()) as { commit?: { html_url?: string } };
    if (body.commit?.html_url) commitUrls.push(body.commit.html_url);
  }
  return { commitUrls, branch: "main" };
}

function parseArticlePayload(payload: Record<string, unknown>, minChars: number) {
  const slug = typeof payload.slug === "string" ? payload.slug.trim() : "";
  const date = typeof payload.date === "string" ? payload.date.trim() : new Date().toISOString().slice(0, 10);
  if (!SLUG_RE.test(slug)) return { ok: false as const, error: "Invalid slug (use lowercase kebab-case)" };
  if (!DATE_RE.test(date)) return { ok: false as const, error: "Invalid date (expected YYYY-MM-DD)" };

  const games = Array.isArray(payload.games) ? [...new Set(payload.games.map(String))] : [];
  if (!games.length || games.some((g) => !KNOWN_GAMES.has(g))) {
    return { ok: false as const, error: "games must be a non-empty list of valid PLAYCHIVE game IDs" };
  }

  const enCheck = validateLangPayload("en", payload.en, minChars);
  if (!enCheck.ok) return { ok: false as const, error: enCheck.error };
  const faCheck = validateLangPayload("fa", payload.fa, minChars);
  if (!faCheck.ok) return { ok: false as const, error: faCheck.error };

  const featured = payload.featured === true;
  const enMd = toFrontmatterMarkdown(slug, "en", date, games, enCheck.data, featured);
  const faMd = toFrontmatterMarkdown(slug, "fa", date, games, faCheck.data, featured);
  return { ok: true as const, slug, date, games, featured, en: enCheck.data, fa: faCheck.data, enMd, faMd };
}

export async function handleBlogApi(request: Request, env: BlogEnv, pathname: string): Promise<Response> {
  // 0. One-link self-onboarding manifest for Cue AI (public, zero secrets)
  if (pathname === "/api/blog/cue-setup") {
    if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Method Not Allowed" }, 405);
    const idx = blogIndex as { topicGaps: unknown[]; posts: { en: { slug: string; title: string }[] } };
    return json({
      name: "PLAYCHIVE Journal — Cue AI Setup Manifest",
      quickPublishUrl: "https://playchive.ir/cue/",
      setupGuideMarkdown: "https://playchive.ir/blog/cue-setup.md",
      studioGuiTemplate: "https://playchive.ir/blog/studio/#token=<CUE_STUDIO_TOKEN>",
      mcpServer: {
        url: "https://playchive.ir/mcp",
        transport: "streamable-http",
        tools: ["suggest_blog_topics", "search_blog", "get_blog_post", "search_games", "get_game", "list_genres"],
      },
      api: {
        loginEndpoint: {
          method: "POST",
          url: "https://playchive.ir/api/blog/cue-login",
          body: { passcode: "<CUE_PASSCODE>" },
          returns: "Short-lived Authorization: Bearer token valid for 2 hours",
        },
        authHeader: "Authorization: Bearer <SESSION_TOKEN_OR_CUE_STUDIO_TOKEN>",
        status: { method: "GET", url: "https://playchive.ir/api/blog/cue-studio/status" },
        publish: {
          method: "POST",
          url: "https://playchive.ir/api/blog/cue-studio/publish",
          modes: ["draft-pr", "publish", "kv"],
        },
        getDraft: { method: "GET", url: "https://playchive.ir/api/blog/cue-studio/draft/<slug>" },
        deleteDraft: { method: "DELETE", url: "https://playchive.ir/api/blog/cue-studio/draft/<slug>" },
        webhookAlternative: {
          method: "POST",
          url: "https://playchive.ir/api/blog/cue-draft",
          authHeader: "X-Cue-Signature: sha256=<HMAC_SHA256_HEX>",
        },
      },
      configured: {
        passcodeSet: Boolean(env.CUE_PASSCODE),
        studioTokenSet: Boolean(env.CUE_STUDIO_TOKEN),
        webhookSecretSet: Boolean(env.CUE_WEBHOOK_SECRET),
        githubTokenSet: Boolean(env.GITHUB_TOKEN),
        kvAvailable: Boolean(env.FAVORITES),
      },
      ownerSecretsRequired: ["CUE_PASSCODE", "GITHUB_TOKEN", "GITHUB_REPO"],
      contentRules: {
        languages: ["en", "fa"],
        embeds: ["[[game:<id>]]", "[[compare:<id1>,<id2>,...]]"],
        minWordsPerLang: 450,
        idealTitleChars: "30-65",
        idealDescriptionChars: "70-165",
        minSources: 2,
      },
      existingSlugs: idx.posts.en.map((p) => p.slug),
      topicGaps: idx.topicGaps.slice(0, 24),
    });
  }

  // 0b. Public auth state for the simple /cue/ passcode link (zero secrets)
  if (pathname === "/api/blog/cue-auth-state") {
    if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Method Not Allowed" }, 405);
    return json({
      configured: Boolean((env.CUE_PASSCODE || "").trim()),
      canSetup: false,
      canDirectPublish: Boolean(env.GITHUB_TOKEN),
      canOpenPr: Boolean(env.GITHUB_TOKEN),
      canStoreKv: Boolean(env.FAVORITES),
      tokenLoginAvailable: Boolean((env.CUE_STUDIO_TOKEN || "").trim()),
    });
  }

  // 0c. Simple passcode login -> short-lived HMAC-signed Bearer token
  if (pathname === "/api/blog/cue-login") {
    if (request.method !== "POST") return json({ error: "Method Not Allowed" }, 405);
    const expectedPasscode = (env.CUE_PASSCODE || "").trim();
    if (!expectedPasscode) {
      return json({ error: "CUE_PASSCODE is not configured on this Worker yet." }, 503);
    }

    const ip = getClientIp(request);
    const limit = checkLoginRateLimit(ip);
    if (!limit.allowed) {
      return new Response(
        JSON.stringify({ error: "Too many failed attempts. Please try again later.", retryAfterSec: limit.retryAfterSec }),
        {
          status: 429,
          headers: { ...JSON_HEADERS, "Retry-After": String(limit.retryAfterSec) },
        },
      );
    }

    const rawBody = await request.text();
    if (rawBody.length > MAX_LOGIN_BODY_BYTES) return json({ error: "Payload too large" }, 413);
    let body: { passcode?: unknown };
    try {
      body = JSON.parse(rawBody) as { passcode?: unknown };
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    const submitted = typeof body.passcode === "string" ? body.passcode.trim() : "";
    if (!submitted || submitted.length > 128) {
      return json({ error: "Passcode is required" }, 400);
    }

    const match = await timingSafeComparePasscode(submitted, expectedPasscode);
    if (!match) {
      recordLoginFailure(ip);
      return json({ error: "Invalid passcode" }, 401);
    }

    loginAttempts.delete(ip);
    const secret = await deriveSessionSecret(env);
    if (!secret) return json({ error: "Session signing unavailable" }, 503);
    const { token, expiresIn } = await issueSessionToken(secret);

    return json({
      ok: true,
      token,
      expiresIn,
      repo: env.GITHUB_REPO || "MahanKenway/PlayChive",
      capabilities: {
        canDirectPublish: Boolean(env.GITHUB_TOKEN),
        canOpenPr: Boolean(env.GITHUB_TOKEN),
        canStoreKv: Boolean(env.FAVORITES),
      },
    });
  }

  // 1. Public read-only contract
  if (pathname === "/api/blog/cue-schema") {
    if (request.method !== "GET" && request.method !== "HEAD") return json({ error: "Method Not Allowed" }, 405);
    const idx = blogIndex as { topicGaps: unknown[]; posts: { en: { slug: string; title: string }[] } };
    return json({
      studioUrl: "https://playchive.ir/blog/studio/",
      webhookEndpoint: "https://playchive.ir/api/blog/cue-draft",
      studioApi: {
        status: "GET /api/blog/cue-studio/status",
        publish: "POST /api/blog/cue-studio/publish",
        draft: "GET | DELETE /api/blog/cue-studio/draft/<slug>",
        auth: "Authorization: Bearer <CUE_STUDIO_TOKEN>",
      },
      webhookAuth: "HMAC-SHA256 hex digest in header X-Cue-Signature: sha256=<hex>",
      mcpTools: ["suggest_blog_topics", "search_blog", "get_blog_post", "search_games", "get_game"],
      embedsSupported: ["[[game:<id>]]", "[[compare:<id1>,<id2>,...]]"],
      existingSlugs: idx.posts.en.map((p) => p.slug),
      topicGaps: idx.topicGaps.slice(0, 24),
    });
  }

  // 2. HMAC-signed Cue automated webhook (Draft PR or KV)
  if (pathname === "/api/blog/cue-draft") {
    if (request.method !== "POST") return json({ error: "Method Not Allowed" }, 405);
    if (!env.CUE_WEBHOOK_SECRET) {
      return json({ error: "CUE_WEBHOOK_SECRET is not configured on this Worker yet." }, 503);
    }
    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) return json({ error: "Payload too large" }, 413);
    const sigOk = await verifyHmacSha256(env.CUE_WEBHOOK_SECRET, rawBody, request.headers.get("X-Cue-Signature"));
    if (!sigOk) return json({ error: "Invalid signature" }, 401);

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }

    const parsed = parseArticlePayload(payload, 400);
    if (!parsed.ok) return json({ error: parsed.error }, 400);

    try {
      if (env.GITHUB_TOKEN) {
        const pr = await openGithubDraftPr(env, parsed.slug, parsed.enMd, parsed.faMd, parsed.en.title);
        return json({ ok: true, mode: "github-draft-pr", slug: parsed.slug, ...pr }, 201);
      }
      if (env.FAVORITES) {
        await env.FAVORITES.put(
          `cue-draft:${parsed.slug}`,
          JSON.stringify({ slug: parsed.slug, date: parsed.date, games: parsed.games, enMd: parsed.enMd, faMd: parsed.faMd, receivedAt: new Date().toISOString() }),
        );
        return json({ ok: true, mode: "kv-draft", slug: parsed.slug, note: "Saved in KV. Set GITHUB_TOKEN to auto-open draft PRs." }, 202);
      }
      return json({ error: "Neither GITHUB_TOKEN nor KV storage is configured" }, 503);
    } catch (err) {
      console.error("Cue draft processing failed:", err);
      return json({ error: "Failed to persist blog draft" }, 502);
    }
  }

  // 3. Dedicated Full-Access Studio API (Bearer CUE_STUDIO_TOKEN)
  if (pathname === "/api/blog/cue-studio/status") {
    if (request.method !== "GET") return json({ error: "Method Not Allowed" }, 405);
    const auth = await checkStudioBearer(request, env);
    if (!auth.ok) return json({ error: auth.error }, auth.status);

    let drafts: { slug: string; receivedAt?: string; title?: string }[] = [];
    if (env.FAVORITES?.list) {
      try {
        const listed = await env.FAVORITES.list({ prefix: "cue-draft:", limit: 50 });
        drafts = await Promise.all(
          listed.keys.map(async (k) => {
            const slug = k.name.slice("cue-draft:".length);
            try {
              const raw = await env.FAVORITES!.get(k.name);
              const parsed = raw ? (JSON.parse(raw) as { receivedAt?: string; title?: string }) : {};
              return { slug, receivedAt: parsed.receivedAt, title: parsed.title };
            } catch {
              return { slug };
            }
          }),
        );
      } catch {
        // Ignore listing errors gracefully
      }
    }

    const idx = blogIndex as { posts: { en: unknown[]; fa: unknown[] }; topicGaps: unknown[] };
    return json({
      ok: true,
      repo: env.GITHUB_REPO || "MahanKenway/PlayChive",
      capabilities: {
        canDirectPublish: Boolean(env.GITHUB_TOKEN),
        canOpenPr: Boolean(env.GITHUB_TOKEN),
        canStoreKv: Boolean(env.FAVORITES),
        canDeleteDraft: Boolean(env.FAVORITES?.delete),
      },
      publishedCount: idx.posts.en.length,
      topicGapsCount: idx.topicGaps.length,
      drafts,
    });
  }

  if (pathname === "/api/blog/cue-studio/publish") {
    if (request.method !== "POST") return json({ error: "Method Not Allowed" }, 405);
    const auth = await checkStudioBearer(request, env);
    if (!auth.ok) return json({ error: auth.error }, auth.status);

    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_BYTES) return json({ error: "Payload too large" }, 413);

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }

    const parsed = parseArticlePayload(payload, 120);
    if (!parsed.ok) return json({ error: parsed.error }, 400);
    const requestedMode = payload.mode === "publish" || payload.mode === "kv" ? payload.mode : "draft-pr";

    try {
      if (requestedMode === "publish" && env.GITHUB_TOKEN) {
        const res = await commitDirectlyToMain(env, parsed.slug, parsed.enMd, parsed.faMd, parsed.en.title);
        return json({ ok: true, mode: "github-main", slug: parsed.slug, ...res }, 201);
      }
      if (requestedMode === "draft-pr" && env.GITHUB_TOKEN) {
        const pr = await openGithubDraftPr(env, parsed.slug, parsed.enMd, parsed.faMd, parsed.en.title);
        return json({ ok: true, mode: "github-draft-pr", slug: parsed.slug, ...pr }, 201);
      }
      if (env.FAVORITES) {
        await env.FAVORITES.put(
          `cue-draft:${parsed.slug}`,
          JSON.stringify({
            slug: parsed.slug,
            date: parsed.date,
            games: parsed.games,
            title: parsed.en.title,
            enMd: parsed.enMd,
            faMd: parsed.faMd,
            receivedAt: new Date().toISOString(),
          }),
        );
        return json({ ok: true, mode: "kv-draft", slug: parsed.slug, note: "Saved in KV draft storage." }, 202);
      }
      return json({ error: "Neither GITHUB_TOKEN nor KV storage is configured on this Worker." }, 503);
    } catch (err) {
      console.error("Cue studio publish failed:", err);
      return json({ error: "Failed to publish article" }, 502);
    }
  }

  if (pathname.startsWith("/api/blog/cue-studio/draft/")) {
    const auth = await checkStudioBearer(request, env);
    if (!auth.ok) return json({ error: auth.error }, auth.status);

    const slug = decodeURIComponent(pathname.slice("/api/blog/cue-studio/draft/".length)).trim();
    if (!SLUG_RE.test(slug)) return json({ error: "Invalid slug" }, 400);
    if (!env.FAVORITES) return json({ error: "KV storage is not configured" }, 503);

    if (request.method === "GET") {
      const raw = await env.FAVORITES.get(`cue-draft:${slug}`);
      if (!raw) return json({ error: "Draft not found" }, 404);
      return new Response(raw, { status: 200, headers: JSON_HEADERS });
    }
    if (request.method === "DELETE") {
      if (!env.FAVORITES.delete) return json({ error: "KV delete is not supported on this binding" }, 501);
      await env.FAVORITES.delete(`cue-draft:${slug}`);
      return json({ ok: true, deleted: slug });
    }
    return json({ error: "Method Not Allowed" }, 405);
  }

  return json({ error: "Not found" }, 404);
}

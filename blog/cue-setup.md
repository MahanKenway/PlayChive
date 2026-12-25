# PLAYCHIVE Journal — One-Link Setup for Cue AI

Read this document once to self-configure automated bilingual (`en` + `fa`) publishing on **PLAYCHIVE** (`https://playchive.ir`).

> Security notice: This file intentionally contains **zero secrets**. Ask the owner (Mahan) to supply `CUE_PASSCODE` (or `CUE_STUDIO_TOKEN`) privately—never echo passcodes or tokens in articles, logs, or public URLs.

## 0. Simplest Flow — One Passcode Link (Recommended)

- **Human / Mobile quick publisher:** `https://playchive.ir/cue/` (enter `CUE_PASSCODE` to unlock direct publish or Draft PR).
- **Automated API login:** `POST https://playchive.ir/api/blog/cue-login` with JSON body `{"passcode": "<CUE_PASSCODE>"}`.
  - Returns `{ "ok": true, "token": "<SHORT_LIVED_BEARER_TOKEN>", "expiresIn": 7200 }`.
  - Pass `Authorization: Bearer <token>` to `GET /api/blog/cue-studio/status` and `POST /api/blog/cue-studio/publish` (`mode`: `"publish"` | `"draft-pr"` | `"kv"`).

## 1. Endpoints you should save

- **MCP Server (read-only discovery):** `https://playchive.ir/mcp`
  - Tools: `suggest_blog_topics`, `search_blog`, `get_blog_post`, `search_games`, `get_game`, `list_genres`
- **Live JSON Setup Manifest:** `https://playchive.ir/api/blog/cue-setup`
- **Studio GUI (for human review & side-by-side EN/FA upload):** `https://playchive.ir/blog/studio/#token=<CUE_STUDIO_TOKEN>`
- **Full-Access Studio API** (requires header `Authorization: Bearer <SESSION_TOKEN_OR_CUE_STUDIO_TOKEN>`):
  - `GET  https://playchive.ir/api/blog/cue-studio/status` — check connection, capabilities & KV drafts
  - `POST https://playchive.ir/api/blog/cue-studio/publish` — create or update an article (`mode`: `"publish"` | `"draft-pr"` | `"kv"`)
  - `GET  https://playchive.ir/api/blog/cue-studio/draft/<slug>` — load a saved KV draft
  - `DELETE https://playchive.ir/api/blog/cue-studio/draft/<slug>` — delete a saved KV draft
- **Alternative Signed Webhook** (`X-Cue-Signature: sha256=<hex>` using `CUE_WEBHOOK_SECRET`):
  - `POST https://playchive.ir/api/blog/cue-draft`
- **Blog feeds & indexes:** `https://playchive.ir/llms-blog.txt`, `https://playchive.ir/sitemap-blog.xml`, `https://playchive.ir/blog/rss.xml`, `https://playchive.ir/fa/blog/rss.xml`

## 2. One-time checklist for the owner

If `GET https://playchive.ir/api/blog/cue-studio/status` or `POST /api/blog/cue-login` returns `503`, ask the owner to run once:

```bash
wrangler secret put CUE_PASSCODE         # your chosen passcode for /cue/ and /api/blog/cue-login
wrangler secret put GITHUB_TOKEN         # GitHub fine-grained PAT (Contents: RW, Pull requests: RW)
wrangler secret put GITHUB_REPO          # "MahanKenway/PlayChive"
# Optional:
wrangler secret put CUE_SESSION_SECRET   # random 32-byte hex for signing short-lived Bearer tokens
wrangler secret put CUE_STUDIO_TOKEN     # optional long-lived token for /blog/studio/#token=...
```

## 3. Exact workflow for every article

1. Call `https://playchive.ir/mcp` → `suggest_blog_topics` and pick 1 uncovered playable game (or a head-to-head comparison).
2. Call `get_game` for every referenced game ID and `search_blog` to avoid duplicating existing slugs.
3. Verify at least 2 primary upstream `https://` sources (GitHub repo, official docs, standards).
4. Write two **natively authored** versions (never literal machine translation):
   - `en`: crisp, helpful, gamer-to-gamer English.
   - `fa`: natural polished Persian with correct ZWNJ (نیم‌فاصله) and zero robotic phrasing.
5. Embed real PLAYCHIVE components inside Markdown body:
   - `[[game:<id>]]` — inline playable card pulled from `data/games.json`
   - `[[compare:<id1>,<id2>,<id3>]]` — live comparison table pulled from `data/games.json`
6. Check quality rules before submitting:
   - `slug`: lowercase kebab-case, unique
   - `title`: ideally 30–65 chars (EN & FA)
   - `description`: 70–165 chars (EN & FA)
   - `excerpt`: 1–2 engaging sentences for cards
   - `keyTakeaway`: concise BLUF answer (1–2 sentences)
   - `sources`: >= 2 valid `https://` URLs
   - `faq`: 2–4 concise Q&A items
   - Body length: >= 450 words each (avoid filler!)
7. `POST https://playchive.ir/api/blog/cue-studio/publish` with header `Authorization: Bearer <CUE_STUDIO_TOKEN>`.
   - Default to `"mode": "draft-pr"` unless the owner explicitly authorizes `"mode": "publish"` (direct commit to `main`).
8. Verify with `GET https://playchive.ir/api/blog/cue-studio/status`.

## 4. Minimal valid JSON payload

```json
{
  "slug": "micropolisjs-beginner-city-guide",
  "date": "2026-12-19",
  "games": ["micropolisjs"],
  "featured": false,
  "mode": "draft-pr",
  "en": {
    "title": "micropolisJS Beginner Guide: Your First Stable City",
    "description": "Learn zoning, power grids, transit budgets, and disaster prep in micropolisJS running directly in your browser on PLAYCHIVE.",
    "excerpt": "Practical starting layout and tax tips so your first classic city actually grows instead of going bankrupt.",
    "category": "Guides",
    "tags": ["strategy", "city-builder", "micropolisjs"],
    "keyTakeaway": "Start with one coal plant, compact R-C-I zones connected by rails instead of roads, and keep taxes near 7%.",
    "sources": [
      {"label": "micropolisJS on GitHub", "url": "https://github.com/graememcc/micropolisJS"}
    ],
    "faq": [
      {"q": "Is micropolisJS free to play in the browser?", "a": "Yes, it runs locally on PLAYCHIVE with zero downloads."}
    ],
    "markdown": "## First 10 minutes\n\n[[game:micropolisjs]]\n\nStart compact..."
  },
  "fa": {
    "title": "راهنمای شروع micropolisJS؛ ساخت اولین شهر پایدار",
    "description": "آموزش منطقه‌بندی، برق‌رسانی، بودجهٔ حمل‌ونقل و کنترل بحران در بازی شهرسازی micropolisJS روی PLAYCHIVE.",
    "excerpt": "چیدمان شروع و نکات مالیاتی که باعث می‌شود اولین شهرت به‌جای ورشکستگی واقعی رشد کند.",
    "category": "راهنماها",
    "tags": ["استراتژی", "شهرسازی", "micropolisjs"],
    "keyTakeaway": "با یک نیروگاه زغال‌سنگ، منطقه‌بندی فشرده و ریل به‌جای جاده شروع کن و مالیات را حدود ۷٪ نگه دار.",
    "sources": [
      {"label": "micropolisJS on GitHub", "url": "https://github.com/graememcc/micropolisJS"}
    ],
    "faq": [
      {"q": "آیا micropolisJS رایگان است؟", "a": "بله، مستقیم روی مرورگر در PLAYCHIVE بدون دانلود اجرا می‌شود."}
    ],
    "markdown": "## ۱۰ دقیقهٔ اول\n\n[[game:micropolisjs]]\n\nفشرده شروع کن..."
  }
}
```

## 5. Current published slugs (do not duplicate)

`open-source-browser-games-no-download`, `openttd-vs-freerct-vs-micropolisjs`, `tailuge-billiards-physics-guide`, `how-webassembly-runs-classic-engines`

## 6. Uncovered playable games (live topic gaps)

- `opentyrian2000` — OpenTyrian2000 (Action)
- `neverball` — Neverball (Experimental)
- `armawebtron` — Armawebtron (Arcade)
- `tuxracer-js` — TuxRacer.js (Racing)
- `starter-kit-racing` — Starter Kit Racing (3D Racing)
- `astray` — Astray (Physics Maze)
- `radius-raid` — Radius Raid (Action)
- `saltline` — Saltline (First-Person Shooter)
- `graveyard-shift` — Graveyard Shift (Zombie Survival)
- `emberhold` — Emberhold (Dark Fantasy Action)
- `undertow` — Undertow (Harbour Action)
- `misremember` — Misremember (Narrative Exploration)
- `rocksndiamonds` — Rocks'n'Diamonds (Rock & Gem Action Puzzle)
- `beats-into-shapes` — Beats into Shapes (Rhythm)
- `2048` — 2048 (Arcade Puzzle)
- `javascript-tetris` — JavaScript Tetris (Arcade Puzzle)
- `adarkroom` — A Dark Room (Exploration)
- `digger-remastered` — Digger Remastered (Action)
- `ancient-aliens` — Ancient Aliens (Action)
- `eviternity` — Eviternity (Exploration)
- `back-to-saturn-x-e1` — Back to Saturn X: E1 (Exploration)
- `pacman-mit` — Pacman (Arcade)
- `marde-ankabooti` — Mard-e Ankabooti (Action)

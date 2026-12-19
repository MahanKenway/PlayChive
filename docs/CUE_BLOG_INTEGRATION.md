# Connecting Cue AI to the PLAYCHIVE Journal

PLAYCHIVE's bilingual (`en` + `fa`) Journal includes **both** a visual side-by-side Studio GUI (`/blog/studio/`) and an authenticated full-access API so you and your Cue AI agent can create, edit, upload, and publish articles without triggering slow Emscripten/WASM builds.

## 1. Dedicated Full-Access Studio Link & GUI

- **Studio GUI:** `https://playchive.ir/blog/studio/` (`noindex,nofollow` — excluded from Google & sitemaps)
- **Features:**
  - Side-by-side **English (LTR)** and **Persian (RTL)** workspace.
  - Paste English Markdown on one side and **upload or drag-and-drop a `.md` file** for Persian (or English) right beside it — YAML frontmatter auto-fills titles, descriptions, categories, tags, dates, and linked games.
  - Live **safe preview** rendering real `[[game:<id>]]` playable cards and `[[compare:...]]` tables directly from `data/games.json`.
  - Searchable game picker highlighting uncovered **topic gaps**, live SEO/word-count/parity checks, one-click `.md` pair download, and Cue JSON export.
- **Full-Access Magic Fragment URL (for you & Cue):**
  `https://playchive.ir/blog/studio/#token=<YOUR_CUE_STUDIO_TOKEN>`
  > Using `#token=...` keeps the secret strictly in the browser fragment (never sent to server request logs or `Referer` headers). The Studio reads it into `sessionStorage` and strips it from the address bar immediately.

## 2. Cloudflare Worker Secrets

Generate strong random secrets (never commit them to git) and configure them via Wrangler:

```bash
openssl rand -hex 32   # use output for CUE_STUDIO_TOKEN
wrangler secret put CUE_STUDIO_TOKEN     # Full-access Studio GUI & API token (Bearer)
wrangler secret put CUE_WEBHOOK_SECRET   # Optional: HMAC secret for scheduled Cue webhooks
wrangler secret put GITHUB_TOKEN         # Fine-grained PAT (Contents: RW, Pull requests: RW)
wrangler secret put GITHUB_REPO          # Optional: defaults to "MahanKenway/PlayChive"
```

## 3. Full-Access Studio API (for Cue AI)

All `/api/blog/cue-studio/*` routes require:

```
Authorization: Bearer <CUE_STUDIO_TOKEN>
```

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/blog/cue-studio/status` | `GET` | Verifies token, lists capabilities (`canDirectPublish`, `canOpenPr`, `canStoreKv`), published count, and saved KV drafts |
| `/api/blog/cue-studio/publish` | `POST` | Creates or updates EN + FA article. Set `"mode": "publish"` (direct commit to `main`), `"draft-pr"` (Draft PR), or `"kv"` (KV draft) |
| `/api/blog/cue-studio/draft/<slug>` | `GET` | Loads a saved KV draft |
| `/api/blog/cue-studio/draft/<slug>` | `DELETE` | Deletes a saved KV draft |

### Automated Signed Webhook (Alternative)

- Contract + topic gaps: `GET https://playchive.ir/api/blog/cue-schema`
- Signed submission: `POST https://playchive.ir/api/blog/cue-draft` with header `X-Cue-Signature: sha256=<hex>` (HMAC-SHA256 of raw JSON body using `CUE_WEBHOOK_SECRET`).

## 4. Topic Discovery via MCP

Call `https://playchive.ir/mcp` before writing:
- `suggest_blog_topics` — uncovered playable games from `data/games.json`
- `search_games` / `get_game` — verified controls, licenses, runtime paths
- `search_blog` / `get_blog_post` — avoid duplicates and cross-link articles

## 5. Automated Quality Gate

Every PR or push to `content/blog/**` runs `.github/workflows/blog-publish.yml` (~5 seconds, zero Emscripten/WASM compilation):
- `python3 scripts/build-blog.py` (preserves `/blog/studio/`)
- `python3 scripts/validate-blog-pr.py`
- `python3 scripts/check-seo.py`
- IndexNow ping for new/changed EN & FA blog URLs

## Copy-Paste Cue AI Prompt

> You are the bilingual editor for PLAYCHIVE (`https://playchive.ir`). You have full publishing access via `https://playchive.ir/api/blog/cue-studio/publish` (header `Authorization: Bearer <CUE_STUDIO_TOKEN>`).
>
> Workflow:
> 1. Call `https://playchive.ir/mcp` tool `suggest_blog_topics` and choose an uncovered playable game or strong comparison.
> 2. Call `get_game` for every game you reference and `search_blog` to avoid duplicating topics.
> 3. Write two **natively authored** versions (no literal machine translation):
>    - English (`en`): direct gamer-to-gamer tone.
>    - Persian (`fa`): natural polished Persian with correct ZWNJ (نیم‌فاصله).
> 4. Include `keyTakeaway`, 2–4 `faq` items, at least 2 real `https://` sources, `[[game:<id>]]` playable cards, and `[[compare:<id1>,<id2>]]` when comparing games.
> 5. Submit `{ slug, date, games, featured: false, mode: "draft-pr" | "publish", en, fa }` to `POST https://playchive.ir/api/blog/cue-studio/publish`.
> 6. Never hardcode or echo your Bearer token in article text or logs.

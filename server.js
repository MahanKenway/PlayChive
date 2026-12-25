import express from 'express';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const scryptAsync = promisify(scrypt);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const UPSTREAM_SITE = 'https://playchive.ir';
const UPSTREAM_GITHUB = 'https://raw.githubusercontent.com/MahanKenway/PlayChive/main';
const CACHE_ROOT = path.join('/tmp', 'playchive-cache');
const FETCH_USER_AGENT = 'Mozilla/5.0 (compatible; PLAYCHIVE-Server/1.0)';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.wad': 'application/octet-stream',
  '.data': 'application/octet-stream',
  '.pck': 'application/octet-stream',
  '.mdl': 'application/octet-stream',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.dtd': 'text/plain; charset=utf-8',
  '.cfg': 'text/plain; charset=utf-8',
  '.wl1': 'application/octet-stream',
  '.deh': 'text/plain; charset=utf-8',
  '.bex': 'text/plain; charset=utf-8',
  '.pk3': 'application/octet-stream',
  '.doc': 'text/plain; charset=utf-8',
  '.diz': 'text/plain; charset=utf-8',
};

const BLOCKED_PREFIXES = [
  'server.js',
  'package.json',
  'package-lock.json',
  'metadata.json',
  'node_modules/',
  '.git/',
  '.github/',
  '.cache/',
];

const inFlight = new Map();

app.disable('x-powered-by');

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function applyRuntimeHeaders(res, urlPath, filePath) {
  const ct = contentTypeFor(filePath || urlPath);
  res.setHeader('Content-Type', ct);

  const cleanPath = (urlPath || '').split('?')[0];
  if (
    cleanPath === '/beats-into-shapes.html' ||
    cleanPath.startsWith('/beats-into-shapes/')
  ) {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  }

  if (
    cleanPath.endsWith('/coi-serviceworker.js') ||
    cleanPath === '/coi-serviceworker.js' ||
    cleanPath === '/offline-worker.js'
  ) {
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache');
  }
}

function sanitizeRelPath(reqPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(reqPath || '/');
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) return null;

  const normalized = path.posix.normalize(decoded);
  if (normalized.includes('..')) return null;

  const trimmed = normalized.replace(/^\/+/, '');
  if (!trimmed) return 'index.html';

  const parts = trimmed.split('/');
  if (parts.some((seg) => seg.startsWith('.'))) return null;
  if (BLOCKED_PREFIXES.some((prefix) => trimmed === prefix || trimmed.startsWith(prefix))) {
    return null;
  }

  return normalized.endsWith('/') && trimmed !== '' ? `${trimmed}index.html` : trimmed;
}

function stripUpstreamInjections(html) {
  return html
    .replace(/<meta\s+name="agent:[^"]*"[^>]*>/gi, '')
    .replace(/<script\b[^>]*src="https:\/\/playchive\.ir\/\.webmcp\/bridge\.js"[^>]*><\/script>/gi, '');
}

async function fetchToCache(relPath) {
  const cachePath = path.resolve(CACHE_ROOT, relPath);
  if (!cachePath.startsWith(CACHE_ROOT + path.sep)) {
    return null;
  }

  try {
    const stat = await fsp.stat(cachePath);
    if (stat.isFile() && stat.size > 0) return cachePath;
  } catch {
    // Not cached yet
  }

  if (inFlight.has(relPath)) {
    return inFlight.get(relPath);
  }

  const job = (async () => {
    const urls = [`${UPSTREAM_SITE}/${relPath}`];
    if (/^(tuxracer|undertow|misremember)\//.test(relPath)) {
      urls.push(`${UPSTREAM_GITHUB}/${relPath}`);
    }

    for (const url of urls) {
      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': FETCH_USER_AGENT },
          redirect: 'follow',
        });
        if (!response.ok || !response.body) continue;

        await fsp.mkdir(path.dirname(cachePath), { recursive: true });
        const tmpPath = `${cachePath}.tmp.${process.pid}.${Date.now()}`;
        const ext = path.extname(relPath).toLowerCase();
        const isHtml = ext === '.html' || ext === '.htm';

        if (isHtml) {
          const text = stripUpstreamInjections(await response.text());
          await fsp.writeFile(tmpPath, text, 'utf8');
        } else {
          const out = fs.createWriteStream(tmpPath);
          try {
            await new Promise((resolve, reject) => {
              const stream = Readable.fromWeb(response.body);
              stream.on('error', reject);
              out.on('error', reject);
              out.on('finish', resolve);
              stream.pipe(out);
            });
          } catch (err) {
            out.destroy();
            await fsp.rm(tmpPath, { force: true }).catch(() => {});
            throw err;
          }
        }

        await fsp.rename(tmpPath, cachePath);
        return cachePath;
      } catch {
        // Try next upstream URL if available
      }
    }
    return null;
  })().finally(() => {
    inFlight.delete(relPath);
  });

  inFlight.set(relPath, job);
  return job;
}

// Serve vendored Astray runtime from third_party/astray with relative texture URLs
const astrayDir = path.join(__dirname, 'third_party', 'astray');
app.get(['/astray', '/astray/', '/astray/index.html'], (req, res, next) => {
  if (req.path === '/astray') {
    return res.redirect(301, '/astray/');
  }
  const indexPath = path.join(astrayDir, 'index.html');
  fs.readFile(indexPath, 'utf8', (err, html) => {
    if (err) return next();
    const patched = html
      .replaceAll("'/ball.png'", "'ball.png'")
      .replaceAll("'/concrete.png'", "'concrete.png'")
      .replaceAll("'/brick.png'", "'brick.png'");
    res.type('text/html; charset=utf-8').send(patched);
  });
});
app.use('/astray', express.static(astrayDir, { dotfiles: 'ignore' }));

// Protect internal Node/package files from direct static exposure
app.use((req, res, next) => {
  const p = req.path.replace(/^\/+/, '');
  if (BLOCKED_PREFIXES.some((prefix) => p === prefix || p.startsWith(prefix))) {
    return res.status(404).type('text/plain; charset=utf-8').send('Not found');
  }
  next();
});

const IDGAMES_WAD_PACKS = {
  'btsx-e1': {
    url: 'https://youfailit.net/pub/idgames/levels/doom2/megawads/btsx_e1.zip',
    sha256: '9f6d2fba63e20e2fddd5a1012813da1087b751f9311d3d8bf4757f69373c2c9a',
    files: ['btsx_e1a.wad', 'btsx_e1b.wad', 'btsx_e1.deh'],
  },
  'ancient-aliens': {
    url: 'https://youfailit.net/pub/idgames/levels/doom2/Ports/megawads/aaliens.zip',
    sha256: '1c9d1e256a44bab531c8017e5a590cdcc51ac4411f154446c694589054ec2884',
    files: ['aaliens_v1_2.wad'],
  },
  eviternity: {
    url: 'https://youfailit.net/pub/idgames/levels/doom2/Ports/megawads/eviternity.zip',
    sha256: 'ad2f8b73108df7e4d3843d46a9e903238ac7e321ae9281f8c61f67fb92983656',
    files: ['Eviternity.wad'],
  },
};

const wadPackJobs = new Map();

async function ensureIdgamesWadFile(packId, fileName) {
  const pack = IDGAMES_WAD_PACKS[packId];
  if (!pack || !pack.files.includes(fileName)) return null;

  const packDir = path.join(CACHE_ROOT, 'wads', packId);
  const targetPath = path.join(packDir, fileName);
  try {
    const stat = await fsp.stat(targetPath);
    if (stat.isFile() && stat.size > 0) return targetPath;
  } catch {
    // Not cached yet
  }

  if (!wadPackJobs.has(packId)) {
    wadPackJobs.set(
      packId,
      (async () => {
        await fsp.mkdir(packDir, { recursive: true });
        const zipPath = path.join(CACHE_ROOT, 'wads', `${packId}.zip.tmp.${process.pid}`);
        const response = await fetch(pack.url, {
          headers: { 'User-Agent': FETCH_USER_AGENT },
          redirect: 'follow',
        });
        if (!response.ok || !response.body) {
          throw new Error(`Archive HTTP ${response.status}`);
        }
        const hash = createHash('sha256');
        const out = fs.createWriteStream(zipPath);
        try {
          await new Promise((resolve, reject) => {
            const stream = Readable.fromWeb(response.body);
            stream.on('data', (chunk) => hash.update(chunk));
            stream.on('error', reject);
            out.on('error', reject);
            out.on('finish', resolve);
            stream.pipe(out);
          });
          const digest = hash.digest('hex');
          if (digest !== pack.sha256) {
            throw new Error(`Checksum mismatch for ${packId}: ${digest}`);
          }
          await execFileAsync('unzip', ['-o', '-j', zipPath, ...pack.files, '-d', packDir]);
        } finally {
          await fsp.rm(zipPath, { force: true }).catch(() => {});
        }
      })().finally(() => {
        wadPackJobs.delete(packId);
      }),
    );
  }

  await wadPackJobs.get(packId);
  const stat = await fsp.stat(targetPath);
  return stat.isFile() && stat.size > 0 ? targetPath : null;
}

app.get('/assets/wads/:pack/:file', async (req, res) => {
  try {
    const filePath = await ensureIdgamesWadFile(req.params.pack, req.params.file);
    if (!filePath) {
      return res.status(404).type('text/plain; charset=utf-8').send('Not found');
    }
    applyRuntimeHeaders(res, req.path, filePath);
    return res.sendFile(filePath, { dotfiles: 'deny' });
  } catch (err) {
    console.error('[PLAYCHIVE WAD cache error]', req.path, err);
    if (!res.headersSent) {
      return res.status(502).type('text/plain; charset=utf-8').send('Failed to fetch archive');
    }
  }
});

// ---- Cue simple passcode publish API (preview parity) ----
const CUE_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CUE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const CUE_SESSION_RE = /^(\d{10,12})\.([a-f0-9]{32})\.([a-f0-9]{64})$/;
const CUE_SESSION_TTL_SEC = 2 * 60 * 60;
const CUE_MAX_LOGIN_ATTEMPTS = 6;
const CUE_LOGIN_WINDOW_MS = 10 * 60 * 1000;
const CUE_SESSION_SECRET = (process.env.CUE_SESSION_SECRET || '').trim() || randomBytes(32).toString('hex');

let cuePreviewPasscodeHash = null; // { saltHex, hashHex } set once on first-run preview setup when CUE_PASSCODE env is unset
const cueLoginAttempts = new Map(); // ip -> { count, resetAt }
const cuePreviewDrafts = new Map(); // slug -> draft record

let cachedGameIds = null;
async function getKnownGameIds() {
  if (cachedGameIds) return cachedGameIds;
  try {
    const raw = await fsp.readFile(path.join(__dirname, 'data', 'games.json'), 'utf8');
    const parsed = JSON.parse(raw);
    cachedGameIds = new Set((parsed.games || []).map((g) => g.id));
  } catch {
    cachedGameIds = new Set();
  }
  return cachedGameIds;
}

function cueSetNoStoreHeaders(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
}

function cueSafeEqStrings(a, b) {
  const ha = createHash('sha256').update(String(a)).digest();
  const hb = createHash('sha256').update(String(b)).digest();
  return String(a).length > 0 && String(b).length > 0 && timingSafeEqual(ha, hb);
}

function cueSignSessionToken() {
  const exp = Math.floor(Date.now() / 1000) + CUE_SESSION_TTL_SEC;
  const nonce = randomBytes(16).toString('hex');
  const payload = `${exp}.${nonce}`;
  const sig = createHmac('sha256', CUE_SESSION_SECRET).update(payload).digest('hex');
  return { token: `${payload}.${sig}`, expiresIn: CUE_SESSION_TTL_SEC };
}

function cueVerifySessionToken(token) {
  const m = String(token || '').match(CUE_SESSION_RE);
  if (!m) return false;
  const exp = Number(m[1]);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) return false;
  const expectedSig = createHmac('sha256', CUE_SESSION_SECRET).update(`${m[1]}.${m[2]}`).digest('hex');
  return timingSafeEqual(Buffer.from(m[3], 'hex'), Buffer.from(expectedSig, 'hex'));
}

function cueClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  return req.socket?.remoteAddress || 'local';
}

function cueCheckRateLimit(ip) {
  const now = Date.now();
  if (cueLoginAttempts.size > 500) {
    for (const [k, v] of cueLoginAttempts) {
      if (v.resetAt <= now) cueLoginAttempts.delete(k);
    }
  }
  const entry = cueLoginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) return { allowed: true };
  if (entry.count >= CUE_MAX_LOGIN_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true };
}

function cueRecordFailure(ip) {
  const now = Date.now();
  const entry = cueLoginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    cueLoginAttempts.set(ip, { count: 1, resetAt: now + CUE_LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function cueCheckBearer(req) {
  const envPass = (process.env.CUE_PASSCODE || '').trim();
  const envTok = (process.env.CUE_STUDIO_TOKEN || '').trim();
  if (!envPass && !envTok && !cuePreviewPasscodeHash) {
    return { ok: false, status: 503, error: 'Passcode is not configured yet.' };
  }
  const auth = String(req.headers.authorization || '');
  const m = auth.match(/^Bearer\s+(\S+)$/i);
  if (!m) return { ok: false, status: 401, error: 'Invalid or missing Bearer token' };
  const bearer = m[1];
  if (envTok && cueSafeEqStrings(bearer, envTok)) return { ok: true };
  if (cueVerifySessionToken(bearer)) return { ok: true };
  return { ok: false, status: 401, error: 'Invalid or expired Bearer token' };
}

function cueCapabilities() {
  const hasGh = Boolean((process.env.GITHUB_TOKEN || '').trim());
  return {
    canDirectPublish: hasGh,
    canOpenPr: hasGh,
    canStoreKv: true,
  };
}

function cueValidateLang(lang, p, minChars = 120) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { ok: false, error: `${lang} must be an object` };
  for (const key of ['title', 'description', 'excerpt', 'category', 'markdown']) {
    if (typeof p[key] !== 'string' || !p[key].trim()) {
      return { ok: false, error: `${lang}.${key} must be a non-empty string` };
    }
  }
  if (p.markdown.length < minChars || p.markdown.length > 50000) {
    return { ok: false, error: `${lang}.markdown length must be ${minChars}-50000 chars` };
  }
  if (/(?:javascript|data|vbscript):/i.test(p.markdown)) {
    return { ok: false, error: `${lang}.markdown contains a forbidden URL scheme` };
  }
  const sources = Array.isArray(p.sources) ? p.sources : [];
  for (const s of sources) {
    if (!s || typeof s !== 'object' || typeof s.url !== 'string') {
      return { ok: false, error: `${lang}.sources entries must include a valid http/https url` };
    }
    try {
      const u = new URL(s.url);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') {
        return { ok: false, error: `${lang}.sources entries must include a valid http/https url` };
      }
    } catch {
      return { ok: false, error: `${lang}.sources entries must include a valid http/https url` };
    }
  }
  return { ok: true, data: p };
}

function cueToFrontmatterMd(slug, lang, date, games, p, featured = false) {
  const esc = (s) => JSON.stringify(String(s).replace(/\r?\n/g, ' ').trim());
  const author = typeof p.author === 'string' && p.author.trim()
    ? p.author.trim()
    : (lang === 'fa' ? 'ماهان توکلی' : 'Mahan Tavakoli');
  const lines = [
    '---',
    `slug: ${slug}`,
    `lang: ${lang}`,
    `title: ${esc(p.title)}`,
    `description: ${esc(p.description)}`,
    `excerpt: ${esc(p.excerpt)}`,
    `date: ${date}`,
    `updated: ${date}`,
    `author: ${esc(author)}`,
    'authorUrl: https://github.com/MahanKenway',
    `category: ${esc(p.category)}`,
    'tags:',
    ...((Array.isArray(p.tags) && p.tags.length ? p.tags : ['open-source']).slice(0, 8).map((t) => `  - ${esc(t)}`)),
    'games:',
    ...games.map((g) => `  - ${g}`),
    `featured: ${featured ? 'true' : 'false'}`,
    'draft: false',
    ...(p.keyTakeaway ? [`keyTakeaway: ${esc(p.keyTakeaway)}`] : []),
    ...((Array.isArray(p.sources) && p.sources.length)
      ? ['sources:', ...p.sources.slice(0, 8).flatMap((s) => [`  - label: ${esc(s.label)}`, `    url: ${s.url}`])]
      : []),
    ...((Array.isArray(p.faq) && p.faq.length)
      ? ['faq:', ...p.faq.slice(0, 6).flatMap((f) => [`  - q: ${esc(f.q)}`, `    a: ${esc(f.a)}`])]
      : []),
    '---',
    '',
    p.markdown.trim(),
    '',
  ];
  return lines.join('\n');
}

function cueGithubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'PLAYCHIVE-Cue-Publisher/1.0',
    'Content-Type': 'application/json',
  };
}

async function cueGetGithubSha(api, headers, filePath, ref) {
  const res = await fetch(`${api}/contents/${filePath}?ref=${encodeURIComponent(ref)}`, { headers });
  if (!res.ok) return undefined;
  const data = await res.json();
  return data.sha;
}

app.use('/api/blog', express.json({ limit: '160kb' }));
app.use('/api/blog', (_req, res, next) => {
  cueSetNoStoreHeaders(res);
  next();
});

app.get('/api/blog/cue-auth-state', (_req, res) => {
  const envPass = (process.env.CUE_PASSCODE || '').trim();
  const hasEnv = Boolean(envPass);
  const configured = hasEnv || Boolean(cuePreviewPasscodeHash);
  return res.json({
    configured,
    canSetup: !hasEnv && !cuePreviewPasscodeHash,
    ...cueCapabilities(),
    tokenLoginAvailable: Boolean((process.env.CUE_STUDIO_TOKEN || '').trim()),
    previewMode: true,
  });
});

app.post('/api/blog/cue-setup-passcode', async (req, res) => {
  if ((process.env.CUE_PASSCODE || '').trim()) {
    return res.status(409).json({ error: 'CUE_PASSCODE is already configured via environment.' });
  }
  if (cuePreviewPasscodeHash) {
    return res.status(409).json({ error: 'Passcode is already set for this preview session.' });
  }
  const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 4 || passcode.length > 128) {
    return res.status(400).json({ error: 'Passcode must be between 4 and 128 characters.' });
  }
  try {
    const salt = randomBytes(16);
    const derived = await scryptAsync(passcode, salt, 64);
    cuePreviewPasscodeHash = { saltHex: salt.toString('hex'), hashHex: Buffer.from(derived).toString('hex') };
    const { token, expiresIn } = cueSignSessionToken();
    return res.status(201).json({
      ok: true,
      token,
      expiresIn,
      repo: process.env.GITHUB_REPO || 'MahanKenway/PlayChive',
      capabilities: cueCapabilities(),
    });
  } catch {
    return res.status(500).json({ error: 'Failed to initialize passcode.' });
  }
});

app.post('/api/blog/cue-login', async (req, res) => {
  const envPass = (process.env.CUE_PASSCODE || '').trim();
  if (!envPass && !cuePreviewPasscodeHash) {
    return res.status(503).json({ error: 'Passcode is not configured yet.' });
  }
  const ip = cueClientIp(req);
  const limit = cueCheckRateLimit(ip);
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    return res.status(429).json({ error: 'Too many failed attempts. Please try again later.', retryAfterSec: limit.retryAfterSec });
  }
  const submitted = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
  if (!submitted || submitted.length > 128) {
    return res.status(400).json({ error: 'Passcode is required.' });
  }
  let ok = false;
  if (envPass) {
    ok = cueSafeEqStrings(submitted, envPass);
  } else if (cuePreviewPasscodeHash) {
    const salt = Buffer.from(cuePreviewPasscodeHash.saltHex, 'hex');
    const derived = Buffer.from(await scryptAsync(submitted, salt, 64));
    const expected = Buffer.from(cuePreviewPasscodeHash.hashHex, 'hex');
    ok = derived.length === expected.length && timingSafeEqual(derived, expected);
  }
  if (!ok) {
    cueRecordFailure(ip);
    return res.status(401).json({ error: 'Invalid passcode' });
  }
  cueLoginAttempts.delete(ip);
  const { token, expiresIn } = cueSignSessionToken();
  return res.json({
    ok: true,
    token,
    expiresIn,
    repo: process.env.GITHUB_REPO || 'MahanKenway/PlayChive',
    capabilities: cueCapabilities(),
  });
});

app.get('/api/blog/cue-studio/status', (req, res) => {
  const auth = cueCheckBearer(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });
  const drafts = [...cuePreviewDrafts.values()].map((d) => ({ slug: d.slug, title: d.title, receivedAt: d.receivedAt }));
  return res.json({
    ok: true,
    repo: process.env.GITHUB_REPO || 'MahanKenway/PlayChive',
    capabilities: { ...cueCapabilities(), canDeleteDraft: true },
    drafts,
    previewMode: true,
  });
});

app.post('/api/blog/cue-studio/publish', async (req, res) => {
  const auth = cueCheckBearer(req);
  if (!auth.ok) return res.status(auth.status).json({ error: auth.error });

  const payload = req.body && typeof req.body === 'object' ? req.body : {};
  const slug = typeof payload.slug === 'string' ? payload.slug.trim() : '';
  const date = typeof payload.date === 'string' ? payload.date.trim() : new Date().toISOString().slice(0, 10);
  if (!CUE_SLUG_RE.test(slug)) return res.status(400).json({ error: 'Invalid slug (use lowercase kebab-case)' });
  if (!CUE_DATE_RE.test(date)) return res.status(400).json({ error: 'Invalid date (expected YYYY-MM-DD)' });

  const knownGames = await getKnownGameIds();
  const games = Array.isArray(payload.games) ? [...new Set(payload.games.map(String))] : [];
  if (!games.length || (knownGames.size > 0 && games.some((g) => !knownGames.has(g)))) {
    return res.status(400).json({ error: 'games must be a non-empty list of valid PLAYCHIVE game IDs' });
  }

  const enCheck = cueValidateLang('en', payload.en, 120);
  if (!enCheck.ok) return res.status(400).json({ error: enCheck.error });
  const faCheck = cueValidateLang('fa', payload.fa, 120);
  if (!faCheck.ok) return res.status(400).json({ error: faCheck.error });

  const featured = payload.featured === true;
  const requestedMode = payload.mode === 'publish' || payload.mode === 'kv' ? payload.mode : 'draft-pr';
  const enMd = cueToFrontmatterMd(slug, 'en', date, games, enCheck.data, featured);
  const faMd = cueToFrontmatterMd(slug, 'fa', date, games, faCheck.data, featured);

  const ghToken = (process.env.GITHUB_TOKEN || '').trim();
  const repo = process.env.GITHUB_REPO || 'MahanKenway/PlayChive';
  if (ghToken && requestedMode !== 'kv') {
    try {
      const headers = cueGithubHeaders(ghToken);
      const api = `https://api.github.com/repos/${repo}`;
      if (requestedMode === 'publish') {
        const commitUrls = [];
        for (const [filePath, content] of [
          [`content/blog/en/${slug}.md`, enMd],
          [`content/blog/fa/${slug}.md`, faMd],
        ]) {
          const sha = await cueGetGithubSha(api, headers, filePath, 'main');
          const putRes = await fetch(`${api}/contents/${filePath}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
              message: `blog: ${sha ? 'update' : 'publish'} ${filePath} (${enCheck.data.title})`,
              content: Buffer.from(content, 'utf8').toString('base64'),
              branch: 'main',
              ...(sha ? { sha } : {}),
            }),
          });
          if (!putRes.ok) throw new Error(`GitHub commit failed (${putRes.status})`);
          const body = await putRes.json();
          if (body.commit?.html_url) commitUrls.push(body.commit.html_url);
        }
        return res.status(201).json({ ok: true, mode: 'github-main', slug, branch: 'main', commitUrls });
      }
      const refRes = await fetch(`${api}/git/ref/heads/main`, { headers });
      if (!refRes.ok) throw new Error(`GitHub base ref lookup failed (${refRes.status})`);
      const baseSha = (await refRes.json()).object.sha;
      const branch = `cue-blog/${slug}-${Date.now().toString(36)}`;
      const mkRef = await fetch(`${api}/git/refs`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ref: `refs/heads/${branch}`, sha: baseSha }),
      });
      if (!mkRef.ok) throw new Error(`GitHub branch creation failed (${mkRef.status})`);
      for (const [filePath, content] of [
        [`content/blog/en/${slug}.md`, enMd],
        [`content/blog/fa/${slug}.md`, faMd],
      ]) {
        const sha = await cueGetGithubSha(api, headers, filePath, branch);
        const putRes = await fetch(`${api}/contents/${filePath}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({
            message: `blog: ${sha ? 'update' : 'add'} ${filePath} (Cue draft)`,
            content: Buffer.from(content, 'utf8').toString('base64'),
            branch,
            ...(sha ? { sha } : {}),
          }),
        });
        if (!putRes.ok) throw new Error(`GitHub commit failed (${putRes.status})`);
      }
      const prRes = await fetch(`${api}/pulls`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: `Blog draft: ${enCheck.data.title}`,
          head: branch,
          base: 'main',
          draft: true,
          body: 'Bilingual article submitted via PLAYCHIVE Cue quick publisher.',
        }),
      });
      if (!prRes.ok) throw new Error(`GitHub PR creation failed (${prRes.status})`);
      const pr = await prRes.json();
      return res.status(201).json({ ok: true, mode: 'github-draft-pr', slug, branch, prUrl: pr.html_url });
    } catch (err) {
      console.error('Cue publish failed:', err instanceof Error ? err.message : err);
      return res.status(502).json({ error: 'Failed to publish article to GitHub.' });
    }
  }

  cuePreviewDrafts.set(slug, {
    slug,
    date,
    games,
    title: enCheck.data.title,
    enMd,
    faMd,
    receivedAt: new Date().toISOString(),
  });
  return res.status(202).json({
    ok: true,
    mode: 'preview-draft',
    slug,
    note: 'Saved in preview memory. Configure GITHUB_TOKEN on Cloudflare Worker to publish directly to GitHub.',
  });
});

// Serve Mard-e Ankabooti island chunks from the packed single-file archive (keeps GitHub sync fast)
const MARDE_ISLAND_ARCHIVE = path.join(__dirname, 'marde-ankabooti', 'island-bundle.tar.gz');
const MARDE_ISLAND_CACHE_ROOT = path.join(CACHE_ROOT, 'marde-ankabooti');
const MARDE_ISLAND_DIR = path.join(MARDE_ISLAND_CACHE_ROOT, 'island');
const MARDE_ISLAND_FILE_RE = /^[A-Za-z0-9._-]+$/;
let mardeIslandExtractJob = null;

async function ensureMardeAnkabootiIsland() {
  try {
    const stat = await fsp.stat(path.join(MARDE_ISLAND_DIR, 'index.json'));
    if (stat.isFile() && stat.size > 0) return MARDE_ISLAND_DIR;
  } catch {
    // Not extracted yet
  }
  if (!mardeIslandExtractJob) {
    mardeIslandExtractJob = (async () => {
      await fsp.mkdir(MARDE_ISLAND_CACHE_ROOT, { recursive: true });
      await execFileAsync('tar', ['-xzf', MARDE_ISLAND_ARCHIVE, '-C', MARDE_ISLAND_CACHE_ROOT]);
      return MARDE_ISLAND_DIR;
    })().finally(() => {
      mardeIslandExtractJob = null;
    });
  }
  return mardeIslandExtractJob;
}

app.get('/marde-ankabooti/island/:file', async (req, res, next) => {
  const fileName = String(req.params.file || '');
  if (!MARDE_ISLAND_FILE_RE.test(fileName) || fileName.includes('..')) {
    return res.status(400).type('text/plain; charset=utf-8').send('Invalid filename');
  }
  try {
    const dir = await ensureMardeAnkabootiIsland();
    const target = path.resolve(dir, fileName);
    if (!target.startsWith(MARDE_ISLAND_DIR + path.sep)) {
      return res.status(400).type('text/plain; charset=utf-8').send('Invalid path');
    }
    const stat = await fsp.stat(target);
    if (!stat.isFile()) return next();
    applyRuntimeHeaders(res, req.path, target);
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    return res.sendFile(target, { dotfiles: 'deny' });
  } catch (err) {
    if (err && err.code === 'ENOENT') return next();
    console.error('[PLAYCHIVE island archive error]', req.path, err);
    if (!res.headersSent) {
      return res.status(500).type('text/plain; charset=utf-8').send('Failed to load island chunk');
    }
  }
});

// Serve local repository files first with accurate MIME & runtime headers
app.use(
  express.static(__dirname, {
    dotfiles: 'ignore',
    setHeaders(res, filePath) {
      applyRuntimeHeaders(res, res.req?.path || '', filePath);
    },
  }),
);

// Same-origin caching fallback for CI-built WASM/WAD/game runtime assets and large truncated dirs
app.use(async (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }

  // Handle extensionless directory URLs (e.g. /2048 -> /2048/) so relative iframe/page paths resolve inside the folder
  const rawLastSegment = req.path.split('/').pop() || '';
  if (
    req.path !== '/' &&
    !req.path.endsWith('/') &&
    !rawLastSegment.includes('.')
  ) {
    try {
      const probe = await fetch(`${UPSTREAM_SITE}${req.path}`, {
        method: 'HEAD',
        headers: { 'User-Agent': FETCH_USER_AGENT },
        redirect: 'manual',
      });
      if (probe.status >= 300 && probe.status < 400) {
        const loc = probe.headers.get('location') || '';
        if (loc.endsWith(`${req.path}/`) || loc === `${req.path}/`) {
          return res.redirect(301, `${req.path}/`);
        }
      }
    } catch {
      // Ignore probe failures and continue
    }
  }

  const relPath = sanitizeRelPath(req.path);
  if (!relPath) {
    return res.status(404).type('text/plain; charset=utf-8').send('Not found');
  }

  // Stream large offline archive ZIPs directly without filling /tmp
  if (relPath.startsWith('downloads/')) {
    try {
      const upstream = await fetch(`${UPSTREAM_SITE}/${relPath}`, {
        method: req.method,
        headers: { 'User-Agent': FETCH_USER_AGENT },
        redirect: 'follow',
      });
      if (!upstream.ok) {
        return res.status(upstream.status).type('text/plain; charset=utf-8').send('Not found');
      }
      const ct = upstream.headers.get('content-type');
      const cl = upstream.headers.get('content-length');
      const cd = upstream.headers.get('content-disposition');
      if (ct) res.setHeader('Content-Type', ct);
      if (cl) res.setHeader('Content-Length', cl);
      if (cd) res.setHeader('Content-Disposition', cd);
      if (req.method === 'HEAD' || !upstream.body) {
        return res.status(upstream.status).end();
      }
      return Readable.fromWeb(upstream.body).pipe(res);
    } catch {
      return res.status(502).type('text/plain; charset=utf-8').send('Upstream error');
    }
  }

  try {
    const cachedFile = await fetchToCache(relPath);
    if (!cachedFile) {
      return res.status(404).type('text/plain; charset=utf-8').send('Not found');
    }

    applyRuntimeHeaders(res, req.path, cachedFile);
    return res.sendFile(cachedFile, { dotfiles: 'deny' }, (err) => {
      if (err && !res.headersSent) {
        res.status(err.statusCode || 500).end();
      }
    });
  } catch (err) {
    console.error('[PLAYCHIVE proxy error]', relPath, err);
    if (!res.headersSent) {
      return res.status(502).type('text/plain; charset=utf-8').send('Runtime fetch failed');
    }
  }
});

app.listen(PORT, HOST, () => {
  console.log(`PLAYCHIVE static server listening at http://${HOST}:${PORT}`);
});

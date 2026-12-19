import express from 'express';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);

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

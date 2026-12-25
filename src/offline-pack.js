const OFFLINE_READY_KEY = 'playchive:offline-pack-ready:v2';
const OFFLINE_CACHE_NAME = 'playchive-offline-v2';

const state = {
  button: null, status: null, dialog: null, phase: null, fill: null, percent: null,
  progress: null, files: null, size: null, cached: null, current: null, start: null,
  cancel: null, clear: null, importInput: null, list: null, selectionLabel: null,
  registration: null, manifest: null, packs: [], selected: new Set(), cachedByPack: new Map(),
  cachedTotalBytes: 0,
};

function setState(next, text) {
  if (state.button) {
    state.button.dataset.offlineState = next;
    state.button.disabled = next === 'downloading' || next === 'importing';
    state.button.setAttribute('aria-busy', String(next === 'downloading' || next === 'importing'));
  }
  if (state.status) state.status.textContent = text;
  if (state.dialog) state.dialog.dataset.offlineState = next;
  if (state.cancel) state.cancel.hidden = next !== 'downloading';
  if (state.start) state.start.disabled = next === 'downloading' || next === 'importing' || (!state.selected.size && state.packs.length > 0);
  if (state.importInput) state.importInput.disabled = next === 'downloading' || next === 'importing';
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB']; let value = bytes; let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

function isFa() {
  return document.documentElement.lang === 'fa';
}

function updateProgress(done, total, cachedBytes, current = '') {
  const pct = Math.round((done / Math.max(1, total)) * 100);
  if (state.fill) state.fill.style.width = `${pct}%`;
  if (state.percent) state.percent.textContent = `${pct}%`;
  if (state.progress) state.progress.setAttribute('aria-valuenow', String(pct));
  if (state.cached) state.cached.textContent = formatBytes(cachedBytes);
  if (state.current && current) state.current.textContent = current.replace(/^\.\//, '');
}

function getSelectedFiles() {
  const seen = new Set();
  const files = [];
  let bytes = 0;
  for (const pack of state.packs) {
    if (!pack.core && !state.selected.has(pack.id)) continue;
    for (const entry of pack.files || []) {
      const url = typeof entry === 'string' ? entry : entry.url;
      if (!url || seen.has(url)) continue;
      seen.add(url);
      const entryBytes = typeof entry === 'string' ? 0 : Number(entry.bytes) || 0;
      files.push({ url, bytes: entryBytes });
      bytes += entryBytes;
    }
  }
  return { files, bytes };
}

function updateSelectionSummary() {
  if (!state.packs.length) return;
  const gameCount = [...state.selected].filter((id) => state.packs.some((p) => p.id === id && !p.core)).length;
  const { files, bytes } = getSelectedFiles();
  if (state.files) state.files.textContent = files.length.toLocaleString();
  if (state.size) state.size.textContent = formatBytes(bytes);
  if (state.cached) state.cached.textContent = state.cachedTotalBytes > 0 ? formatBytes(state.cachedTotalBytes) : '0 MB';
  if (state.selectionLabel) {
    state.selectionLabel.textContent = gameCount > 0
      ? (isFa() ? `${gameCount} بازی انتخاب‌شده` : `${gameCount} selected`)
      : (isFa() ? 'بازی‌ها را انتخاب کن' : 'Choose games to cache');
  }
  const busy = state.button?.dataset.offlineState === 'downloading' || state.button?.dataset.offlineState === 'importing';
  if (state.start) state.start.disabled = busy || gameCount === 0;
}

async function refreshCacheStatus() {
  state.cachedByPack = new Map();
  state.cachedTotalBytes = 0;
  if (!('caches' in window) || !state.packs.length) {
    renderPackList();
    updateSelectionSummary();
    return;
  }
  try {
    const cache = await caches.open(OFFLINE_CACHE_NAME);
    const keys = await cache.keys();
    const cachedPaths = new Set(keys.map((req) => new URL(req.url).pathname));
    const basePath = new URL('./', window.location.href).pathname;
    for (const pack of state.packs) {
      let cachedCount = 0;
      let cachedBytes = 0;
      const list = pack.files || [];
      for (const entry of list) {
        const url = typeof entry === 'string' ? entry : entry.url;
        const rel = url.replace(/^\.\//, '');
        if (cachedPaths.has(basePath + rel)) {
          cachedCount += 1;
          cachedBytes += typeof entry === 'string' ? 0 : Number(entry.bytes) || 0;
        }
      }
      state.cachedByPack.set(pack.id, { cachedCount, totalCount: list.length, cachedBytes });
      state.cachedTotalBytes += cachedBytes;
    }
  } catch {}
  renderPackList();
  updateSelectionSummary();
}

function renderPackList() {
  if (!state.list) return;
  if (!state.packs.length) {
    state.list.innerHTML = `<p class="offline-pack-empty">${isFa() ? 'فهرست بسته آفلاین هنوز آماده نیست.' : 'Offline pack list unavailable.'}</p>`;
    return;
  }
  state.list.innerHTML = '';
  const visiblePacks = state.packs.filter((p) => !p.core);
  if (!visiblePacks.length) {
    state.list.innerHTML = `<p class="offline-pack-empty">${isFa() ? 'بازی آفلاینی پیدا نشد.' : 'No game packs found.'}</p>`;
    return;
  }
  for (const pack of visiblePacks) {
    const info = state.cachedByPack.get(pack.id) || { cachedCount: 0, totalCount: (pack.files || []).length, cachedBytes: 0 };
    const fullyCached = info.totalCount > 0 && info.cachedCount >= info.totalCount;
    const partialCached = info.cachedCount > 0 && !fullyCached;

    const row = document.createElement('label');
    row.className = 'offline-pack-row';
    row.dataset.packId = pack.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = state.selected.has(pack.id);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) state.selected.add(pack.id);
      else state.selected.delete(pack.id);
      updateSelectionSummary();
    });

    const body = document.createElement('span');
    body.className = 'offline-pack-row-info';
    const title = document.createElement('strong');
    title.textContent = pack.label;
    const sub = document.createElement('small');
    const fileLabel = isFa() ? `${info.totalCount} فایل` : `${info.totalCount} files`;
    sub.textContent = `${formatBytes(pack.bytes)} · ${fileLabel}`;
    body.append(title, sub);

    const meta = document.createElement('span');
    meta.className = 'offline-pack-row-meta';
    const badge = document.createElement('span');
    badge.className = `offline-pack-row-status${fullyCached ? ' is-cached' : ''}`;
    badge.textContent = fullyCached
      ? (isFa() ? 'ذخیره شد' : 'Saved')
      : partialCached
        ? `${info.cachedCount}/${info.totalCount}`
        : '';
    if (badge.textContent) meta.appendChild(badge);

    if (info.cachedCount > 0) {
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'offline-pack-remove';
      removeBtn.dataset.offlineAction = 'remove-pack';
      removeBtn.dataset.packId = pack.id;
      removeBtn.textContent = isFa() ? 'حذف' : 'Remove';
      meta.appendChild(removeBtn);
    }

    row.append(checkbox, body, meta);
    state.list.appendChild(row);
  }
}

function applyManifest(manifest) {
  if (!manifest) return;
  const allFiles = Array.isArray(manifest.files) ? manifest.files : [];
  state.manifest = { total: allFiles.length, bytes: Number(manifest.totalBytes) || 0 };
  if (Array.isArray(manifest.packs) && manifest.packs.length) {
    state.packs = manifest.packs;
  } else if (allFiles.length) {
    state.packs = [{ id: 'all', label: 'All bundled games', core: false, defaultSelected: true, files: allFiles, bytes: Number(manifest.totalBytes) || 0 }];
  }
  state.selected = new Set(state.packs.filter((p) => !p.core && p.defaultSelected !== false).map((p) => p.id));
  refreshCacheStatus();
}

function applyWorkerMessage(message) {
  if (!message) return;
  if (message.type === 'OFFLINE_PACK_START') {
    const total = Number(message.total) || 0;
    if (state.files) state.files.textContent = total.toLocaleString();
    if (state.size) state.size.textContent = formatBytes(message.bytes);
    if (state.phase) state.phase.textContent = 'Caching the archive';
    updateProgress(0, total, 0, 'Preparing local archive…'); setState('downloading', '0% · preparing');
  } else if (message.type === 'OFFLINE_PACK_PROGRESS') {
    const done = (Number(message.completed) || 0) + (Number(message.failed) || 0);
    const total = Number(message.total) || state.manifest?.total || 1;
    if (state.phase) state.phase.textContent = message.failed ? 'Caching with warnings' : 'Building local archive';
    updateProgress(done, total, Number(message.cachedBytes) || 0, message.current ? `Caching ${message.current}` : 'Caching files…');
    setState('downloading', `${Math.round((done / total) * 100)}% · ${done}/${total}`);
  } else if (message.type === 'OFFLINE_PACK_DONE') {
    const total = Number(message.total) || 0;
    updateProgress(Number(message.completed) + Number(message.failed), total, Number(message.cachedBytes) || 0, message.ready ? 'Archive verified on this device' : 'Finished with missing files');
    if (message.ready) {
      localStorage.setItem(OFFLINE_READY_KEY, 'true');
      if (state.phase) state.phase.textContent = 'Archive ready'; setState('ready', 'Offline ready');
      if (state.start) state.start.textContent = 'Download selected';
    } else {
      localStorage.removeItem(OFFLINE_READY_KEY);
      if (state.phase) state.phase.textContent = 'Partial archive'; setState('partial', `${message.completed}/${message.total} cached`);
      if (state.start) state.start.textContent = 'Retry missing files';
    }
    refreshCacheStatus();
  } else if (message.type === 'OFFLINE_PACK_REMOVED') {
    if (state.phase) state.phase.textContent = 'Game removed from cache';
    if (state.current) state.current.textContent = 'Selected files cleared on this device';
    refreshCacheStatus();
  } else if (message.type === 'OFFLINE_PACK_CANCELLED') {
    if (state.phase) state.phase.textContent = 'Download paused';
    if (state.current) state.current.textContent = 'Download cancelled — resume when ready';
    setState('partial', 'Paused'); if (state.start) state.start.textContent = 'Resume download';
    refreshCacheStatus();
  } else if (message.type === 'OFFLINE_PACK_CLEARED') {
    localStorage.removeItem(OFFLINE_READY_KEY); updateProgress(0, state.manifest?.total || 1, 0, 'Local pack cleared');
    if (state.phase) state.phase.textContent = 'Ready to prepare'; if (state.start) state.start.textContent = 'Download selected'; setState('idle', 'Online only');
    refreshCacheStatus();
  } else if (message.type === 'OFFLINE_PACK_ERROR') {
    if (state.phase) state.phase.textContent = 'Could not finish';
    if (state.current) state.current.textContent = message.error || 'Try again in a moment';
    setState('error', 'Try again'); if (state.start) state.start.textContent = 'Try again';
    console.warn('[PLAYCHIVE offline]', message.error);
  }
}

function post(type, extra = {}) {
  const active = state.registration?.active;
  if (!active) throw new Error('Offline worker is not active yet. Reload once and try again.');
  active.postMessage({ type, ...extra });
}

function openDialog() {
  if (!state.dialog) return;
  refreshCacheStatus();
  if (typeof state.dialog.showModal === 'function' && !state.dialog.open) state.dialog.showModal();
  else state.dialog.setAttribute('open', '');
}
function closeDialog() { if (!state.dialog) return; if (state.dialog.open && typeof state.dialog.close === 'function') state.dialog.close(); else state.dialog.removeAttribute('open'); }

const CONTENT_TYPES = {
  html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json',
  wasm: 'application/wasm', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  webp: 'image/webp', svg: 'image/svg+xml', ico: 'image/x-icon', woff: 'font/woff',
  woff2: 'font/woff2', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', wad: 'application/octet-stream',
};
function contentType(path) { return CONTENT_TYPES[path.split('.').pop().toLowerCase()] || 'application/octet-stream'; }

function readU16(view, offset) { return view.getUint16(offset, true); }
function readU32(view, offset) { return view.getUint32(offset, true); }
function findEndRecord(view) {
  for (let i = view.byteLength - 22; i >= Math.max(0, view.byteLength - 65557); i -= 1) if (readU32(view, i) === 0x06054b50) return i;
  throw new Error('This is not a readable ZIP archive.');
}

async function inflateRaw(bytes) {
  if (!('DecompressionStream' in window)) throw new Error('This browser cannot unpack compressed transfer ZIPs.');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readZip(arrayBuffer) {
  const view = new DataView(arrayBuffer); const end = findEndRecord(view);
  const count = readU16(view, end + 10); const directorySize = readU32(view, end + 12); const directoryOffset = readU32(view, end + 16);
  if (count > 10000 || directoryOffset + directorySize > view.byteLength) throw new Error('Transfer ZIP directory is invalid.');
  const entries = []; let cursor = directoryOffset;
  for (let i = 0; i < count; i += 1) {
    if (readU32(view, cursor) !== 0x02014b50) throw new Error('Transfer ZIP contains an invalid entry.');
    const method = readU16(view, cursor + 10); const compressedSize = readU32(view, cursor + 20); const nameSize = readU16(view, cursor + 28); const extraSize = readU16(view, cursor + 30); const commentSize = readU16(view, cursor + 32); const localOffset = readU32(view, cursor + 42);
    const name = new TextDecoder().decode(new Uint8Array(arrayBuffer, cursor + 46, nameSize));
    if (!name || name.endsWith('/') || name.includes('..') || name.startsWith('/')) throw new Error('Transfer ZIP contains an unsafe path.');
    if (readU32(view, localOffset) !== 0x04034b50) throw new Error('Transfer ZIP local header is invalid.');
    const localNameSize = readU16(view, localOffset + 26); const localExtraSize = readU16(view, localOffset + 28); const dataStart = localOffset + 30 + localNameSize + localExtraSize;
    const compressed = new Uint8Array(arrayBuffer, dataStart, compressedSize);
    let bytes;
    if (method === 0) bytes = new Uint8Array(compressed);
    else if (method === 8) bytes = await inflateRaw(compressed);
    else throw new Error(`Unsupported ZIP compression method for ${name}.`);
    entries.push({ path: name, bytes, size: bytes.byteLength });
    cursor += 46 + nameSize + extraSize + commentSize;
  }
  return entries;
}

function importFile(entry) {
  return new Promise((resolve, reject) => {
    const active = state.registration?.active;
    if (!active) { reject(new Error('Offline worker is not active yet.')); return; }
    const channel = new MessageChannel();
    const timeout = window.setTimeout(() => reject(new Error(`Import timed out for ${entry.path}.`)), 30000);
    channel.port1.onmessage = (event) => { if (event.data?.type === 'OFFLINE_PACK_IMPORT_FILE') { window.clearTimeout(timeout); resolve(); } else if (event.data?.type === 'OFFLINE_PACK_ERROR') { window.clearTimeout(timeout); reject(new Error(event.data.error)); } };
    const buffer = entry.bytes.buffer.slice(entry.bytes.byteOffset, entry.bytes.byteOffset + entry.bytes.byteLength);
    active.postMessage({ type: 'IMPORT_OFFLINE_FILE', path: entry.path, contentType: contentType(entry.path), buffer }, [buffer, channel.port2]);
  });
}

async function importTransferPack(file) {
  if (!file) return;
  setState('importing', 'Reading transfer ZIP'); if (state.phase) state.phase.textContent = 'Checking transfer pack';
  try {
    const entries = await readZip(await file.arrayBuffer());
    const manifestEntry = entries.find((entry) => entry.path === 'offline-manifest.json');
    if (!manifestEntry) throw new Error('This transfer ZIP has no offline manifest.');
    const manifest = JSON.parse(new TextDecoder().decode(manifestEntry.bytes));
    if (!String(manifest.schemaVersion || '').startsWith('1')) throw new Error('This transfer pack version is not supported.');
    const expected = new Map((manifest.files || []).map((entry) => [String(entry.url || '').replace(/^\.\//, ''), Number(entry.bytes) || 0]));
    const payload = entries.filter((entry) => expected.has(entry.path));
    if (!payload.length || payload.length !== expected.size) throw new Error('This transfer pack is incomplete.');
    if (payload.some((entry) => entry.size !== expected.get(entry.path))) throw new Error('This transfer pack failed its size check.');
    if (state.files) state.files.textContent = payload.length.toLocaleString();
    if (state.size) state.size.textContent = formatBytes(payload.reduce((sum, entry) => sum + entry.size, 0));
    let done = 0; let bytes = 0; updateProgress(0, payload.length, 0, 'Installing local archive…');
    for (const entry of payload) {
      await importFile(entry); done += 1; bytes += entry.size; updateProgress(done, payload.length, bytes, `Importing ${entry.path}`); setState('importing', `${Math.round((done / payload.length) * 100)}% · importing`);
    }
    localStorage.setItem(OFFLINE_READY_KEY, 'true');
    if (state.phase) state.phase.textContent = 'Archive imported';
    if (state.current) state.current.textContent = 'Transfer pack verified on this device';
    setState('ready', 'Offline ready'); if (state.start) state.start.textContent = 'Refresh offline pack';
  } catch (error) {
    if (state.phase) state.phase.textContent = 'Import failed';
    if (state.current) state.current.textContent = error.message;
    setState('error', 'Import failed');
  } finally { if (state.importInput) state.importInput.value = ''; }
}

export function initOfflinePack() {
  state.button = document.getElementById('offline-pack-button'); state.status = document.getElementById('offline-pack-status'); state.dialog = document.getElementById('offline-pack-dialog'); state.phase = document.getElementById('offline-pack-phase'); state.fill = document.getElementById('offline-pack-progress-fill'); state.percent = document.getElementById('offline-pack-percent'); state.progress = state.dialog?.querySelector('[role="progressbar"]'); state.files = document.getElementById('offline-pack-files'); state.size = document.getElementById('offline-pack-size'); state.cached = document.getElementById('offline-pack-cached'); state.current = document.getElementById('offline-pack-current'); state.start = document.getElementById('offline-pack-start'); state.cancel = document.getElementById('offline-pack-cancel'); state.clear = document.getElementById('offline-pack-clear'); state.importInput = document.getElementById('offline-pack-import'); state.list = document.getElementById('offline-pack-list'); state.selectionLabel = document.getElementById('offline-pack-selection-label');
  if (!state.button || !('serviceWorker' in navigator)) { if (state.status) state.status.textContent = 'Browser cache unavailable'; return; }
  if (localStorage.getItem(OFFLINE_READY_KEY) === 'true') { setState('ready', 'Offline ready'); if (state.phase) state.phase.textContent = 'Archive ready on this device'; }
  state.button.addEventListener('click', openDialog);
  state.importInput?.addEventListener('change', () => importTransferPack(state.importInput.files?.[0]));
  state.dialog?.addEventListener('click', (event) => {
    if (event.target === state.dialog) { closeDialog(); return; }
    const trigger = event.target.closest?.('[data-offline-action]');
    const action = trigger?.dataset.offlineAction;
    if (!action) return;
    if (action === 'close') closeDialog();
    if (action === 'select-all') { state.selected = new Set(state.packs.filter((p) => !p.core).map((p) => p.id)); renderPackList(); updateSelectionSummary(); }
    if (action === 'select-none') { state.selected = new Set(); renderPackList(); updateSelectionSummary(); }
    if (action === 'remove-pack') {
      event.preventDefault();
      event.stopPropagation();
      const packId = trigger.dataset.packId;
      const pack = state.packs.find((p) => p.id === packId);
      if (pack) { try { post('REMOVE_OFFLINE_FILES', { packId, files: pack.files || [] }); } catch (error) { applyWorkerMessage({ type: 'OFFLINE_PACK_ERROR', error: error.message }); } }
    }
    if (action === 'start') {
      try {
        const { files } = getSelectedFiles();
        if (!files.length) { applyWorkerMessage({ type: 'OFFLINE_PACK_ERROR', error: 'Select at least one game pack to download.' }); return; }
        setState('downloading', 'Preparing…');
        if (state.phase) state.phase.textContent = 'Waking archive worker';
        post('DOWNLOAD_OFFLINE_PACK', { files });
      } catch (error) { applyWorkerMessage({ type: 'OFFLINE_PACK_ERROR', error: error.message }); }
    }
    if (action === 'cancel') { try { post('CANCEL_OFFLINE_PACK'); } catch {} }
    if (action === 'clear') { try { post('CLEAR_OFFLINE_PACK'); } catch (error) { applyWorkerMessage({ type: 'OFFLINE_PACK_ERROR', error: error.message }); } }
  });
  state.dialog?.addEventListener('cancel', (event) => { if (state.button.dataset.offlineState === 'downloading' || state.button.dataset.offlineState === 'importing') { event.preventDefault(); try { post('CANCEL_OFFLINE_PACK'); } catch {} } });
  navigator.serviceWorker.addEventListener('message', (event) => applyWorkerMessage(event.data));
  fetch('./offline-manifest.json', { cache: 'no-store' })
    .then((response) => response.ok ? response.json() : null)
    .then((manifest) => applyManifest(manifest))
    .catch(() => renderPackList());
  navigator.serviceWorker.register('./offline-worker.js', { scope: './' }).then((registration) => { state.registration = registration; }).catch((error) => { setState('error', 'Unavailable'); console.warn('[PLAYCHIVE offline] registration failed', error); });
}

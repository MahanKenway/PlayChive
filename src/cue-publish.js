// PLAYCHIVE simple one-link Cue publisher.
// Security: session token stays strictly in JS memory (never localStorage/sessionStorage),
// zero innerHTML for untrusted text, strict URL scheme check on returned links, no hardcoded secrets.
(function () {
  const $ = (id) => document.getElementById(id);
  const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const toFa = (n) => String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);

  let sessionToken = '';
  let activeTab = 'form';
  let authState = { configured: false, canSetup: false, canDirectPublish: false, canOpenPr: false, canStoreKv: false };
  let allGames = [];
  let gameMap = new Map();
  let selectedGames = [];
  let slugEditedManually = false;

  // ---- Theme toggle synced with main hub ----
  const themeBtn = $('cue-theme-toggle');
  const syncThemeLabel = (theme) => {
    const lbl = themeBtn?.querySelector('.b-theme-label');
    if (lbl) lbl.textContent = theme === 'dark' ? lbl.dataset.labelDark : lbl.dataset.labelLight;
  };
  syncThemeLabel(document.documentElement.dataset.theme || 'light');
  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try { localStorage.setItem('retroplay:theme', next); } catch {}
    syncThemeLabel(next);
  });

  function safeHttpUrl(raw) {
    try {
      const u = new URL(String(raw || ''));
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
    } catch {
      return null;
    }
  }

  function slugify(title) {
    return String(title || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64);
  }

  function setGateStatus(msg, isErr = false) {
    const el = $('cue-gate-status');
    el.textContent = msg;
    el.className = `st-status-line${isErr ? ' is-err' : msg ? ' is-ok' : ''}`;
  }

  function showResult(lines, isErr = false, links = []) {
    const el = $('cue-result');
    el.textContent = '';
    el.className = `cue-result${isErr ? ' is-err' : ''}`;
    lines.forEach((line) => {
      const p = document.createElement('div');
      p.textContent = line;
      el.appendChild(p);
    });
    links.forEach(({ label, url }) => {
      const safe = safeHttpUrl(url);
      if (!safe) return;
      const a = document.createElement('a');
      a.href = safe;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = label;
      el.appendChild(a);
    });
    el.hidden = false;
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function setUnlockedUI(unlocked, capabilities = authState) {
    $('cue-gate').hidden = unlocked;
    $('cue-app').hidden = !unlocked;
    $('cue-lock-btn').hidden = !unlocked;
    const badge = $('cue-badge');
    badge.dataset.state = unlocked ? 'connected' : 'local';
    badge.textContent = unlocked ? 'باز شد' : 'قفل است';

    if (unlocked) {
      const note = $('cue-mode-note');
      if (capabilities.canDirectPublish) {
        note.textContent = 'متصل به گیت‌هاب';
      } else if (capabilities.previewMode || authState.previewMode) {
        note.textContent = 'حالت تست (پیش‌نمایش)';
      } else if (capabilities.canStoreKv) {
        note.textContent = 'ذخیرهٔ پیش‌نویس فعال است';
      } else {
        note.textContent = 'آماده';
      }
    }
  }

  function lockSession() {
    sessionToken = '';
    $('cue-pass-input').value = '';
    $('cue-result').hidden = true;
    setUnlockedUI(false);
    setGateStatus('پنل قفل شد.');
  }

  function configureGateFromState() {
    const title = $('cue-gate-title');
    const desc = $('cue-gate-desc');
    const label = $('cue-pass-label');
    const btn = $('cue-gate-submit');
    const input = $('cue-pass-input');

    if (authState.canSetup) {
      title.textContent = 'یک رمز برای پنل انتخاب کن';
      desc.textContent = 'اولین باره که این صفحه در پیش‌نمایش باز می‌شود. یک رمز دلخواه (حداقل ۴ کاراکتر) بگذار تا فعال شود.';
      label.textContent = 'رمز جدید';
      btn.textContent = 'ثبت رمز و ورود';
      input.autocomplete = 'new-password';
      setGateStatus('');
      return;
    }

    title.textContent = 'رمز ورود رو بزن';
    desc.textContent = 'با وارد کردن رمز، مستقیم می‌تونی مقالهٔ فارسی و انگلیسی رو روی سایت منتشر کنی یا پیش‌نویس بفرستی.';
    label.textContent = 'رمز ورود';
    btn.textContent = 'ورود';
    input.autocomplete = 'current-password';

    if (!authState.configured) {
      setGateStatus('رمز روی سرور هنوز تنظیم نشده. از تنظیمات کلادفلر متغیر CUE_PASSCODE را اضافه کن.', true);
    } else {
      setGateStatus('');
    }
  }

  async function loadAuthState() {
    try {
      const res = await fetch('/api/blog/cue-auth-state', { cache: 'no-store' });
      if (res.ok) {
        authState = await res.json();
      }
    } catch {
      setGateStatus('ارتباط با سرور برقرار نشد.', true);
    }
    configureGateFromState();
  }

  // ---- Frontmatter parser for dropped/uploaded .md ----
  function parseFrontmatter(raw) {
    const text = String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    if (!text.startsWith('---\n')) return { meta: {}, body: text };
    const endIdx = text.indexOf('\n---\n', 4);
    if (endIdx < 0) return { meta: {}, body: text };
    const yaml = text.slice(4, endIdx);
    const body = text.slice(endIdx + 5).replace(/^\n+/, '');
    const meta = {};
    let listKey = null;
    const unq = (s) => {
      const t = s.trim();
      if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
        try { return t.startsWith('"') ? JSON.parse(t) : t.slice(1, -1); } catch { return t.slice(1, -1); }
      }
      if (t === 'true') return true;
      if (t === 'false') return false;
      return t;
    };
    for (const line of yaml.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      if (trimmed.startsWith('- ') && listKey) {
        meta[listKey].push(unq(trimmed.slice(2)));
        continue;
      }
      const m = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
      if (m) {
        if (m[2] === '') {
          listKey = m[1];
          meta[m[1]] = [];
        } else {
          listKey = null;
          meta[m[1]] = unq(m[2]);
        }
      }
    }
    return { meta, body };
  }

  function applyMdFile(lang, text) {
    const { meta, body } = parseFrontmatter(text);
    if (meta.slug && !$('cue-slug').value.trim()) {
      $('cue-slug').value = String(meta.slug);
      slugEditedManually = true;
    }
    if (meta.date && /^\d{4}-\d{2}-\d{2}$/.test(String(meta.date))) $('cue-date').value = String(meta.date);
    if (meta.featured === true) $('cue-featured').checked = true;
    if (Array.isArray(meta.games)) {
      meta.games.forEach((gid) => {
        const id = String(gid).trim();
        if (gameMap.has(id) && !selectedGames.includes(id)) selectedGames.push(id);
      });
      renderGames();
    }
    if (meta.title) $(`cue-${lang}-title`).value = String(meta.title);
    if (meta.category) $(`cue-${lang}-cat`).value = String(meta.category);
    if (meta.description) $(`cue-${lang}-desc`).value = String(meta.description);
    $(`cue-${lang}-md`).value = body.trim();
  }

  // ---- Game selector ----
  function renderGames() {
    const chips = $('cue-selected-games');
    const grid = $('cue-game-grid');
    $('cue-games-count').textContent = toFa(selectedGames.length);

    chips.textContent = '';
    selectedGames.forEach((id) => {
      const g = gameMap.get(id);
      const chip = document.createElement('span');
      chip.className = 'st-game-chip';
      const label = document.createElement('span');
      label.textContent = g ? g.name : id;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.setAttribute('aria-label', `حذف ${g ? g.name : id}`);
      remove.textContent = '×';
      remove.addEventListener('click', () => {
        selectedGames = selectedGames.filter((x) => x !== id);
        renderGames();
      });
      chip.append(label, remove);
      chips.appendChild(chip);
    });

    const q = $('cue-game-search').value.trim().toLowerCase();
    grid.textContent = '';
    allGames
      .filter((g) => !q || g.id.toLowerCase().includes(q) || g.name.toLowerCase().includes(q) || (g.genre || '').toLowerCase().includes(q))
      .slice(0, 24)
      .forEach((g) => {
        const active = selectedGames.includes(g.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `st-game-opt${active ? ' is-selected' : ''}`;
        if (g.artwork) {
          const img = document.createElement('img');
          img.src = `../${g.artwork}`;
          img.alt = '';
          img.loading = 'lazy';
          btn.appendChild(img);
        }
        const name = document.createElement('span');
        name.textContent = g.name;
        btn.appendChild(name);
        btn.addEventListener('click', () => {
          if (active) selectedGames = selectedGames.filter((x) => x !== g.id);
          else selectedGames.push(g.id);
          renderGames();
        });
        grid.appendChild(btn);
      });
  }

  function autoSummary(md, fallback) {
    const plain = String(md || '')
      .replace(/\[\[(?:game|compare):[^\]]+\]\]/g, '')
      .replace(/[#>*_`[\]()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!plain) return fallback;
    return plain.length > 155 ? `${plain.slice(0, 152).trim()}...` : plain;
  }

  function buildPayloadFromForm(mode) {
    const enTitle = $('cue-en-title').value.trim();
    const faTitle = $('cue-fa-title').value.trim();
    const slug = $('cue-slug').value.trim() || slugify(enTitle);
    const date = $('cue-date').value.trim() || new Date().toISOString().slice(0, 10);
    const enMd = $('cue-en-md').value.trim();
    const faMd = $('cue-fa-md').value.trim();

    if (!enTitle || !faTitle) return { ok: false, error: 'تیتر انگلیسی و فارسی را هر دو پر کن.' };
    if (!SLUG_RE.test(slug)) return { ok: false, error: 'آدرس کوتاه انگلیسی (slug) معتبر نیست؛ فقط حروف کوچک انگلیسی، عدد و خط تیره.' };
    if (!selectedGames.length) return { ok: false, error: 'حداقل یک بازی مرتبط انتخاب کن.' };
    if (enMd.length < 120) return { ok: false, error: 'متن انگلیسی کوتاه است (حداقل ۱۲۰ کاراکتر).' };
    if (faMd.length < 120) return { ok: false, error: 'متن فارسی کوتاه است (حداقل ۱۲۰ کاراکتر).' };

    const enDesc = $('cue-en-desc').value.trim() || autoSummary(enMd, enTitle);
    const faDesc = $('cue-fa-desc').value.trim() || autoSummary(faMd, faTitle);

    return {
      ok: true,
      payload: {
        slug,
        date,
        games: selectedGames,
        featured: $('cue-featured').checked,
        mode,
        en: {
          title: enTitle,
          description: enDesc,
          excerpt: enDesc,
          category: $('cue-en-cat').value.trim() || 'Guides',
          tags: ['open-source'],
          markdown: enMd,
        },
        fa: {
          title: faTitle,
          description: faDesc,
          excerpt: faDesc,
          category: $('cue-fa-cat').value.trim() || 'راهنماها',
          tags: ['بازی-آزاد'],
          markdown: faMd,
        },
      },
    };
  }

  function buildPayloadFromJson(mode) {
    const raw = $('cue-json-input').value.trim();
    if (!raw) return { ok: false, error: 'اول JSON مقاله را پیست کن.' };
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: 'ساختار JSON درست نیست.' };
      }
      return { ok: true, payload: { ...parsed, mode } };
    } catch {
      return { ok: false, error: 'JSON معتبر نیست؛ ویرگول‌ها یا کوتیشن‌ها را چک کن.' };
    }
  }

  async function publish(mode) {
    if (!sessionToken) {
      lockSession();
      setGateStatus('دوباره رمز را وارد کن.', true);
      return;
    }

    const built = activeTab === 'json' ? buildPayloadFromJson(mode) : buildPayloadFromForm(mode);
    if (!built.ok) {
      showResult([built.error], true);
      return;
    }

    const pubBtn = $('cue-publish-btn');
    const prBtn = $('cue-pr-btn');
    pubBtn.disabled = true;
    prBtn.disabled = true;

    try {
      const res = await fetch('/api/blog/cue-studio/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify(built.payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        lockSession();
        setGateStatus('زمان ورود تمام شد؛ دوباره رمز را بزن.', true);
        return;
      }
      if (!res.ok) {
        showResult([data.error || `خطا در ارسال (${res.status})`], true);
        return;
      }

      if (data.mode === 'github-main') {
        const links = (data.commitUrls || []).map((url, idx) => ({
          label: idx === 0 ? 'مشاهدهٔ نسخهٔ انگلیسی در گیت‌هاب' : 'مشاهدهٔ نسخهٔ فارسی در گیت‌هاب',
          url,
        }));
        showResult(['مقاله مستقیم روی سایت منتشر شد! تا یکی‌دو دقیقهٔ آینده روی وبلاگ دیده می‌شود.'], false, links);
      } else if (data.mode === 'github-draft-pr') {
        const links = data.prUrl ? [{ label: 'باز کردن پیش‌نویس در گیت‌هاب', url: data.prUrl }] : [];
        showResult(['پیش‌نویس مقاله (Draft PR) روی گیت‌هاب ساخته شد.'], false, links);
      } else if (data.mode === 'preview-draft') {
        showResult([
          `مقاله «${data.slug}» در حالت تست ذخیره شد.`,
          'برای انتشار مستقیم روی گیت‌هاب، متغیر GITHUB_TOKEN را در کلادفلر تنظیم کن.',
        ]);
      } else {
        showResult([`مقاله «${data.slug}» با موفقیت ذخیره شد.`]);
      }
    } catch {
      showResult(['ارتباط با سرور قطع شد؛ دوباره امتحان کن.'], true);
    } finally {
      pubBtn.disabled = false;
      prBtn.disabled = false;
    }
  }

  // ---- Events ----
  $('cue-gate-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const passcode = $('cue-pass-input').value.trim();
    if (!passcode) {
      setGateStatus('رمز را وارد کن.', true);
      return;
    }
    const submitBtn = $('cue-gate-submit');
    submitBtn.disabled = true;
    setGateStatus('در حال بررسی...');
    const endpoint = authState.canSetup ? '/api/blog/cue-setup-passcode' : '/api/blog/cue-login';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        if (res.status === 429) {
          setGateStatus('تعداد تلاش‌های اشتباه زیاد شد؛ چند دقیقه صبر کن و دوباره امتحان کن.', true);
        } else if (res.status === 401) {
          setGateStatus('رمز اشتباه است.', true);
        } else {
          setGateStatus(data.error || 'ورود انجام نشد.', true);
        }
        return;
      }

      sessionToken = data.token;
      $('cue-pass-input').value = '';
      if (authState.canSetup) authState.canSetup = false;
      authState.configured = true;
      setGateStatus('');
      setUnlockedUI(true, { ...(data.capabilities || authState), previewMode: authState.previewMode });
    } catch {
      setGateStatus('ارتباط با سرور برقرار نشد.', true);
    } finally {
      submitBtn.disabled = false;
    }
  });

  $('cue-lock-btn').addEventListener('click', lockSession);

  document.querySelectorAll('.cue-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      document.querySelectorAll('.cue-tab-btn').forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      $('cue-tab-form').hidden = activeTab !== 'form';
      $('cue-tab-json').hidden = activeTab !== 'json';
      $('cue-result').hidden = true;
    });
  });

  $('cue-en-title').addEventListener('input', () => {
    if (!slugEditedManually) $('cue-slug').value = slugify($('cue-en-title').value);
  });
  $('cue-slug').addEventListener('input', () => {
    slugEditedManually = Boolean($('cue-slug').value.trim());
  });
  $('cue-game-search').addEventListener('input', renderGames);

  ['en', 'fa'].forEach((lang) => {
    $(`cue-upload-${lang}`).addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      applyMdFile(lang, text);
      showResult([lang === 'fa' ? `فایل فارسی «${file.name}» بارگذاری شد.` : `فایل انگلیسی «${file.name}» بارگذاری شد.`]);
      e.target.value = '';
    });
  });

  $('cue-publish-btn').addEventListener('click', () => publish('publish'));
  $('cue-pr-btn').addEventListener('click', () => publish('draft-pr'));

  $('cue-clear-btn').addEventListener('click', () => {
    ['cue-en-title', 'cue-fa-title', 'cue-slug', 'cue-en-md', 'cue-fa-md', 'cue-en-cat', 'cue-fa-cat', 'cue-en-desc', 'cue-fa-desc', 'cue-json-input'].forEach((id) => {
      $(id).value = '';
    });
    $('cue-featured').checked = false;
    slugEditedManually = false;
    selectedGames = [];
    renderGames();
    $('cue-result').hidden = true;
  });

  $('cue-copy-link').addEventListener('click', async () => {
    const link = 'https://playchive.ir/cue/';
    await navigator.clipboard.writeText(link).catch(() => {});
    showResult([`لینک کپی شد: ${link}`]);
  });

  $('cue-copy-prompt').addEventListener('click', async () => {
    const msg = [
      'لینک انتشار مقالهٔ PLAYCHIVE:',
      'https://playchive.ir/cue/',
      '',
      'برای ارسال خودکار با API:',
      '1) POST https://playchive.ir/api/blog/cue-login با بدنه {"passcode": "<رمز_از_مدیر_بگیر>"}',
      '2) توکن Bearer برگردانده‌شده را در هدر بگذار و POST https://playchive.ir/api/blog/cue-studio/publish بزن (mode: "publish" یا "draft-pr").',
      'راهنمای ساختار مقاله: https://playchive.ir/blog/cue-setup.md',
    ].join('\n');
    await navigator.clipboard.writeText(msg).catch(() => {});
    showResult(['پیام آماده برای Cue کپی شد (بدون رمز — رمز را جداگانه در اختیارش بگذار).']);
  });

  // ---- Init ----
  (async function init() {
    $('cue-date').value = new Date().toISOString().slice(0, 10);
    await loadAuthState();
    try {
      const res = await fetch('../data/games.json');
      if (res.ok) {
        const data = await res.json();
        allGames = data.games || [];
        gameMap = new Map(allGames.map((g) => [g.id, g]));
        renderGames();
      }
    } catch {}
  })();
})();

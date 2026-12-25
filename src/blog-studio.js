// PLAYCHIVE Journal Studio — bilingual side-by-side editor, .md uploader & Cue full-access client.
// Zero innerHTML for untrusted text; strict URL-scheme checks; Bearer token stays in sessionStorage only.
(function () {
  const $ = (id) => document.getElementById(id);
  const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const STORAGE_DRAFT = 'playchive:studio-draft-v1';
  const STORAGE_TOKEN = 'playchive:cue-studio-token';
  const STORAGE_API = 'playchive:cue-studio-api';
  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const toFa = (n) => String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);

  let allGames = [];
  let gameMap = new Map();
  let blogIndex = { posts: { en: [], fa: [] }, topicGaps: [] };
  let gapIds = new Set();
  let selectedGames = [];
  let onlyGaps = false;
  let lastFocusedLang = 'en';
  let studioConnected = false;
  let studioToken = '';
  let apiBase = location.origin.includes('playchive.ir') ? location.origin : 'https://playchive.ir';

  // ---- Theme toggle synced with main hub ----
  const themeBtn = $('blog-theme-toggle');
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

  // ---- Toast helper ----
  const toastEl = $('st-toast');
  let toastTimer = 0;
  const showToast = (msg, isErr = false) => {
    toastEl.textContent = msg;
    toastEl.classList.toggle('is-err', isErr);
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toastEl.hidden = true; }, 5200);
  };

  // ---- Safe URL check ----
  const safeUrl = (raw) => {
    const u = String(raw || '').trim();
    if (!u) return null;
    if ((u.startsWith('/') || u.startsWith('./') || u.startsWith('../') || u.startsWith('#')) && !u.startsWith('//')) return u;
    try {
      const p = new URL(u);
      return p.protocol === 'https:' || p.protocol === 'http:' ? p.href : null;
    } catch {
      return null;
    }
  };

  // ---- Parse YAML frontmatter from uploaded/pasted .md ----
  function parseFrontmatter(raw) {
    const text = String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    if (!text.startsWith('---\n')) return { meta: {}, body: text };
    const endIdx = text.indexOf('\n---\n', 4);
    if (endIdx < 0) return { meta: {}, body: text };
    const yaml = text.slice(4, endIdx);
    const body = text.slice(endIdx + 5).replace(/^\n+/, '');
    const meta = {};
    let curListKey = null;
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
      if (trimmed.startsWith('- ') && curListKey) {
        if (!Array.isArray(meta[curListKey])) meta[curListKey] = [];
        meta[curListKey].push(unq(trimmed.slice(2)));
        continue;
      }
      const m = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
      if (m) {
        const [, k, v] = m;
        if (v === '') {
          curListKey = k;
          meta[k] = [];
        } else {
          curListKey = null;
          meta[k] = unq(v);
        }
      }
    }
    return { meta, body };
  }

  function applyMarkdownToLang(lang, rawText) {
    const { meta, body } = parseFrontmatter(rawText);
    if (meta.slug && !$('st-slug').value.trim()) $('st-slug').value = String(meta.slug);
    if (meta.date && /^\d{4}-\d{2}-\d{2}$/.test(String(meta.date))) $('st-date').value = String(meta.date);
    if (meta.featured === true) $('st-featured').checked = true;
    if (Array.isArray(meta.games)) {
      meta.games.forEach((gid) => {
        const id = String(gid).trim();
        if (gameMap.has(id) && !selectedGames.includes(id)) selectedGames.push(id);
      });
      renderGames();
    }
    if (meta.title) $(`${lang}-title`).value = String(meta.title);
    if (meta.category) $(`${lang}-category`).value = String(meta.category);
    if (meta.description) $(`${lang}-description`).value = String(meta.description);
    if (meta.excerpt) $(`${lang}-excerpt`).value = String(meta.excerpt);
    if (meta.keyTakeaway) $(`${lang}-takeaway`).value = String(meta.keyTakeaway);
    if (Array.isArray(meta.tags)) $(`${lang}-tags`).value = meta.tags.map(String).join(', ');
    $(`${lang}-markdown`).value = body.trim();
    updateAll();
  }

  // ---- Safe DOM Markdown Preview (zero innerHTML injection) ----
  function appendInline(parent, text) {
    const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
    let last = 0;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match.index > last) parent.appendChild(document.createTextNode(text.slice(last, match.index)));
      const tok = match[0];
      if (tok.startsWith('**') && tok.endsWith('**')) {
        const el = document.createElement('strong');
        el.textContent = tok.slice(2, -2);
        parent.appendChild(el);
      } else if (tok.startsWith('`') && tok.endsWith('`')) {
        const el = document.createElement('code');
        el.textContent = tok.slice(1, -1);
        parent.appendChild(el);
      } else if (tok.startsWith('[')) {
        const lm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        const url = lm ? safeUrl(lm[2]) : null;
        if (lm && url) {
          const a = document.createElement('a');
          a.href = url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = lm[1];
          parent.appendChild(a);
        } else {
          parent.appendChild(document.createTextNode(tok));
        }
      }
      last = pattern.lastIndex;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function renderPreview(lang) {
    const container = $(`${lang}-preview`);
    const md = $(`${lang}-markdown`).value || '';
    container.textContent = '';
    const title = $(`${lang}-title`).value.trim();
    if (title) {
      const h1 = document.createElement('h1');
      h1.textContent = title;
      container.appendChild(h1);
    }
    const lines = md.replace(/\r\n/g, '\n').split('\n');
    let i = 0;
    while (i < lines.length) {
      const raw = lines[i];
      const line = raw.trim();
      if (!line) { i += 1; continue; }

      // [[game:id]] embed preview
      const gm = line.match(/^\[\[game:([a-z0-9-]+)\]\]$/);
      if (gm) {
        const g = gameMap.get(gm[1]);
        const box = document.createElement('div');
        box.className = 'st-pv-embed';
        if (g?.artwork) {
          const img = document.createElement('img');
          img.src = `../../${g.artwork}`;
          img.alt = '';
          box.appendChild(img);
        }
        const info = document.createElement('div');
        const st = document.createElement('strong');
        st.textContent = g ? g.name : `Unknown game: ${gm[1]}`;
        const sp = document.createElement('span');
        sp.textContent = g ? `${g.genre} · ${g.license || 'Open source'}` : 'Verify game ID';
        info.append(st, sp);
        box.appendChild(info);
        container.appendChild(box);
        i += 1; continue;
      }

      // [[compare:id1,id2]] embed preview
      const cm = line.match(/^\[\[compare:([^\]]+)\]\]$/);
      if (cm) {
        const ids = cm[1].split(',').map((s) => s.trim()).filter(Boolean);
        const wrap = document.createElement('div');
        wrap.className = 'blog-table-wrap';
        const tbl = document.createElement('table');
        tbl.className = 'blog-table';
        const trH = document.createElement('tr');
        ['Game', 'Genre', 'License'].forEach((h) => {
          const th = document.createElement('th');
          th.textContent = h;
          trH.appendChild(th);
        });
        const thead = document.createElement('thead');
        thead.appendChild(trH);
        const tbody = document.createElement('tbody');
        ids.forEach((id) => {
          const g = gameMap.get(id);
          const tr = document.createElement('tr');
          [g ? g.name : id, g?.genre || '—', g?.license || '—'].forEach((val) => {
            const td = document.createElement('td');
            td.textContent = val;
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
        tbl.append(thead, tbody);
        wrap.appendChild(tbl);
        container.appendChild(wrap);
        i += 1; continue;
      }

      // Code fence
      if (line.startsWith('```')) {
        const buf = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          buf.push(lines[i]);
          i += 1;
        }
        i += 1;
        const pre = document.createElement('pre');
        pre.className = 'blog-code';
        const code = document.createElement('code');
        code.textContent = buf.join('\n');
        pre.appendChild(code);
        container.appendChild(pre);
        continue;
      }

      // Heading
      const hm = line.match(/^(#{1,3})\s+(.+)$/);
      if (hm) {
        const el = document.createElement(`h${hm[1].length}`);
        el.textContent = hm[2];
        container.appendChild(el);
        i += 1; continue;
      }

      // Blockquote
      if (line.startsWith('>')) {
        const q = document.createElement('blockquote');
        q.className = 'blog-quote';
        const p = document.createElement('p');
        appendInline(p, line.replace(/^>\s?/, ''));
        q.appendChild(p);
        container.appendChild(q);
        i += 1; continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(line)) {
        const ul = document.createElement('ul');
        ul.className = 'blog-list';
        while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
          const li = document.createElement('li');
          appendInline(li, lines[i].trim().replace(/^[-*]\s+/, ''));
          ul.appendChild(li);
          i += 1;
        }
        container.appendChild(ul);
        continue;
      }

      const p = document.createElement('p');
      appendInline(p, line);
      container.appendChild(p);
      i += 1;
    }
  }

  // ---- Build YAML frontmatter Markdown for download ----
  function buildFrontmatterMd(lang) {
    const slug = $('st-slug').value.trim() || 'untitled-article';
    const date = $('st-date').value || new Date().toISOString().slice(0, 10);
    const title = $(`${lang}-title`).value.trim();
    const desc = $(`${lang}-description`).value.trim();
    const excerpt = $(`${lang}-excerpt`).value.trim();
    const cat = $(`${lang}-category`).value.trim() || (lang === 'fa' ? 'راهنماها' : 'Guides');
    const takeaway = $(`${lang}-takeaway`).value.trim();
    const tags = $(`${lang}-tags`).value.split(',').map((s) => s.trim()).filter(Boolean);
    const md = $(`${lang}-markdown`).value.trim();
    const esc = (s) => JSON.stringify(s.replace(/\r?\n/g, ' ').trim());
    const lines = [
      '---',
      `slug: ${slug}`,
      `lang: ${lang}`,
      `title: ${esc(title)}`,
      `description: ${esc(desc)}`,
      `excerpt: ${esc(excerpt)}`,
      `date: ${date}`,
      `updated: ${date}`,
      `author: ${esc(lang === 'fa' ? 'ماهان توکلی' : 'Mahan Tavakoli')}`,
      'authorUrl: https://github.com/MahanKenway',
      `category: ${esc(cat)}`,
      'tags:',
      ...(tags.length ? tags : ['open-source']).map((t) => `  - ${esc(t)}`),
      'games:',
      ...selectedGames.map((g) => `  - ${g}`),
      `featured: ${$('st-featured').checked ? 'true' : 'false'}`,
      'draft: false',
      ...(takeaway ? [`keyTakeaway: ${esc(takeaway)}`] : []),
      '---',
      '',
      md,
      '',
    ];
    return lines.join('\n');
  }

  function buildPayload(mode) {
    const parseTags = (s) => s.split(',').map((t) => t.trim()).filter(Boolean);
    return {
      slug: $('st-slug').value.trim(),
      date: $('st-date').value || new Date().toISOString().slice(0, 10),
      games: [...selectedGames],
      featured: $('st-featured').checked,
      mode,
      en: {
        title: $('en-title').value.trim(),
        description: $('en-description').value.trim(),
        excerpt: $('en-excerpt').value.trim(),
        category: $('en-category').value.trim() || 'Guides',
        tags: parseTags($('en-tags').value),
        keyTakeaway: $('en-takeaway').value.trim() || undefined,
        markdown: $('en-markdown').value.trim(),
      },
      fa: {
        title: $('fa-title').value.trim(),
        description: $('fa-description').value.trim(),
        excerpt: $('fa-excerpt').value.trim(),
        category: $('fa-category').value.trim() || 'راهنماها',
        tags: parseTags($('fa-tags').value),
        keyTakeaway: $('fa-takeaway').value.trim() || undefined,
        markdown: $('fa-markdown').value.trim(),
      },
    };
  }

  // ---- Insert embed snippet into active editor ----
  function insertAtCursor(lang, snippet) {
    const ta = $(`${lang}-markdown`);
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const before = ta.value.slice(0, start);
    const after = ta.value.slice(end);
    const pad = before && !before.endsWith('\n') ? '\n\n' : '';
    const tail = after && !after.startsWith('\n') ? '\n\n' : '';
    ta.value = `${before}${pad}${snippet}${tail}${after}`;
    ta.focus();
    updateAll();
  }

  // ---- Live SEO & parity checks ----
  const countWords = (s) => (s.match(/[\p{L}\p{N}]+/gu) || []).length;
  function updateChecks() {
    const slug = $('st-slug').value.trim();
    const set = (id, text, cls) => {
      const el = $(id);
      el.textContent = text;
      el.className = `st-check-item ${cls}`;
    };
    set('chk-slug', SLUG_RE.test(slug) ? 'اسلاگ: معتبر' : 'اسلاگ: ناقص', SLUG_RE.test(slug) ? 'is-ok' : 'is-warn');
    set('chk-games', selectedGames.length ? `بازی‌ها: ${toFa(selectedGames.length)}` : 'بازی‌ها: ۰', selectedGames.length ? 'is-ok' : 'is-warn');
    const enW = countWords($('en-markdown').value);
    const faW = countWords($('fa-markdown').value);
    set('chk-en-words', `EN: ${toFa(enW)} کلمه`, enW >= 180 ? 'is-ok' : 'is-warn');
    set('chk-fa-words', `FA: ${toFa(faW)} کلمه`, faW >= 180 ? 'is-ok' : 'is-warn');
    const checkLen = (id, lbl, val, min, max) => {
      const n = val.trim().length;
      const ok = n >= min && n <= max;
      set(id, `${lbl}: ${toFa(n)}/${toFa(max)}`, ok ? 'is-ok' : (n === 0 ? '' : 'is-warn'));
    };
    checkLen('chk-en-title', 'تیتر EN', $('en-title').value, 25, 70);
    checkLen('chk-fa-title', 'تیتر FA', $('fa-title').value, 20, 70);
    checkLen('chk-en-desc', 'توضیح EN', $('en-description').value, 70, 170);
    checkLen('chk-fa-desc', 'توضیح FA', $('fa-description').value, 70, 170);
  }

  // ---- Autosave local draft ----
  function saveLocalDraft() {
    try {
      const snap = {
        slug: $('st-slug').value,
        date: $('st-date').value,
        featured: $('st-featured').checked,
        games: selectedGames,
        en: {
          title: $('en-title').value, category: $('en-category').value, tags: $('en-tags').value,
          description: $('en-description').value, excerpt: $('en-excerpt').value,
          takeaway: $('en-takeaway').value, markdown: $('en-markdown').value,
        },
        fa: {
          title: $('fa-title').value, category: $('fa-category').value, tags: $('fa-tags').value,
          description: $('fa-description').value, excerpt: $('fa-excerpt').value,
          takeaway: $('fa-takeaway').value, markdown: $('fa-markdown').value,
        },
      };
      localStorage.setItem(STORAGE_DRAFT, JSON.stringify(snap));
    } catch {}
  }

  function restoreLocalDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFT);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.slug) $('st-slug').value = d.slug;
      if (d.date) $('st-date').value = d.date;
      if (d.featured) $('st-featured').checked = true;
      if (Array.isArray(d.games)) selectedGames = d.games.filter((g) => gameMap.has(g));
      ['en', 'fa'].forEach((lang) => {
        if (!d[lang]) return;
        ['title', 'category', 'tags', 'description', 'excerpt', 'takeaway', 'markdown'].forEach((k) => {
          if (typeof d[lang][k] === 'string') $(`${lang}-${k}`).value = d[lang][k];
        });
      });
    } catch {}
  }

  const GH_REPO = 'MahanKenway/PlayChive';
  function buildGithubNewUrl(lang) {
    const slug = $('st-slug').value.trim();
    const safeSlug = SLUG_RE.test(slug) ? slug : 'new-article';
    const path = `content/blog/${lang}/${safeSlug}.md`;
    const md = buildFrontmatterMd(lang);
    const full = `https://github.com/${GH_REPO}/new/main?filename=${encodeURIComponent(path)}&value=${encodeURIComponent(md)}`;
    if (full.length <= 6500) return { url: full, tooLong: false, md, path };
    return { url: `https://github.com/${GH_REPO}/new/main?filename=${encodeURIComponent(path)}`, tooLong: true, md, path };
  }

  function updateGithubLinks() {
    ['en', 'fa'].forEach((lang) => {
      const link = $(`st-gh-${lang}`);
      if (!link) return;
      const { url, tooLong } = buildGithubNewUrl(lang);
      link.href = url;
      link.dataset.tooLong = tooLong ? '1' : '0';
    });
  }

  function updateAll() {
    renderPreview('en');
    renderPreview('fa');
    updateChecks();
    saveLocalDraft();
    updateGithubLinks();
  }

  // ---- Game picker rendering ----
  function renderGames() {
    const q = $('st-game-search').value.trim().toLowerCase();
    const selWrap = $('st-selected-games');
    selWrap.textContent = '';
    $('st-games-count').textContent = `${toFa(selectedGames.length)} انتخاب‌شده`;
    selectedGames.forEach((id) => {
      const g = gameMap.get(id);
      const chip = document.createElement('span');
      chip.className = 'st-game-chip';
      const label = document.createTextNode(g ? g.name : id);
      const insBtn = document.createElement('button');
      insBtn.type = 'button';
      insBtn.title = 'درج کارت این بازی';
      insBtn.textContent = '+';
      insBtn.addEventListener('click', () => insertAtCursor(lastFocusedLang, `[[game:${id}]]`));
      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.title = 'حذف';
      rmBtn.textContent = '×';
      rmBtn.addEventListener('click', () => {
        selectedGames = selectedGames.filter((x) => x !== id);
        renderGames();
        updateAll();
      });
      chip.append(label, insBtn, rmBtn);
      selWrap.appendChild(chip);
    });

    const grid = $('st-game-grid');
    grid.textContent = '';
    allGames
      .filter((g) => g.playable && (!onlyGaps || gapIds.has(g.id)) && (!q || `${g.name} ${g.id} ${g.genre}`.toLowerCase().includes(q)))
      .forEach((g) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `st-game-opt${selectedGames.includes(g.id) ? ' is-selected' : ''}${gapIds.has(g.id) ? ' is-gap' : ''}`;
        if (g.artwork) {
          const img = document.createElement('img');
          img.src = `../../${g.artwork}`;
          img.alt = '';
          btn.appendChild(img);
        }
        const txt = document.createElement('span');
        txt.textContent = g.name;
        btn.appendChild(txt);
        btn.addEventListener('click', () => {
          if (selectedGames.includes(g.id)) {
            selectedGames = selectedGames.filter((x) => x !== g.id);
          } else {
            selectedGames.push(g.id);
          }
          renderGames();
          updateAll();
        });
        grid.appendChild(btn);
      });
  }

  // ---- Library panel (Published + Topic Gaps + KV drafts) ----
  function renderStaticLibrary() {
    const pubList = $('st-published-list');
    pubList.textContent = '';
    (blogIndex.posts?.en || []).forEach((p) => {
      const row = document.createElement('div');
      row.className = 'st-lib-row';
      const info = document.createElement('div');
      const st = document.createElement('strong');
      st.textContent = p.title;
      const sm = document.createElement('small');
      sm.textContent = `${p.date} · ${p.category}`;
      info.append(st, sm);
      const btns = document.createElement('div');
      btns.className = 'st-lib-btns';
      const enA = document.createElement('a');
      enA.className = 'b-tool-btn';
      enA.href = `../../blog/${p.slug}/`;
      enA.target = '_blank';
      enA.textContent = 'EN';
      const faA = document.createElement('a');
      faA.className = 'b-tool-btn';
      faA.href = `../../fa/blog/${p.slug}/`;
      faA.target = '_blank';
      faA.textContent = 'فا';
      btns.append(enA, faA);
      row.append(info, btns);
      pubList.appendChild(row);
    });

    const gapsList = $('st-gaps-list');
    gapsList.textContent = '';
    (blogIndex.topicGaps || []).slice(0, 16).forEach((g) => {
      const row = document.createElement('div');
      row.className = 'st-lib-row';
      const info = document.createElement('div');
      const st = document.createElement('strong');
      st.textContent = g.name;
      const sm = document.createElement('small');
      sm.textContent = `${g.id} · ${g.genre}`;
      info.append(st, sm);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'b-tool-btn';
      btn.textContent = 'شروع مقاله';
      btn.addEventListener('click', () => {
        $('st-slug').value = `${g.id}-guide`;
        if (!selectedGames.includes(g.id)) selectedGames.push(g.id);
        $('en-title').value = `${g.name}: Controls, Tips & Browser Guide`;
        $('fa-title').value = `راهنمای بازی ${g.name} در مرورگر؛ کنترل‌ها و نکات`;
        $('en-markdown').value = `## Why play ${g.name}\n\n[[game:${g.id}]]\n\n## Controls & quick tips\n\n- Tip 1\n- Tip 2\n`;
        $('fa-markdown').value = `## چرا ${g.name} را بازی کنیم؟\n\n[[game:${g.id}]]\n\n## کنترل‌ها و نکات سریع\n\n- نکته ۱\n- نکته ۲\n`;
        $('st-library-panel').hidden = true;
        renderGames();
        updateAll();
        showToast(`قالب شروع برای ${g.name} ساخته شد.`);
      });
      row.append(info, btn);
      gapsList.appendChild(row);
    });
  }

  function renderKvDrafts(drafts) {
    const wrap = $('st-kv-drafts');
    wrap.textContent = '';
    if (!drafts?.length) {
      wrap.textContent = 'فعلاً هیچ پیش‌نویسی در KV ذخیره نشده است.';
      return;
    }
    drafts.forEach((d) => {
      const row = document.createElement('div');
      row.className = 'st-lib-row';
      const info = document.createElement('div');
      const st = document.createElement('strong');
      st.textContent = d.title || d.slug;
      const sm = document.createElement('small');
      sm.textContent = d.slug;
      info.append(st, sm);
      const btns = document.createElement('div');
      btns.className = 'st-lib-btns';
      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'b-tool-btn';
      loadBtn.textContent = 'بارگذاری';
      loadBtn.addEventListener('click', () => loadServerDraft(d.slug));
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'b-tool-btn';
      delBtn.textContent = 'حذف';
      delBtn.addEventListener('click', () => deleteServerDraft(d.slug));
      btns.append(loadBtn, delBtn);
      row.append(info, btns);
      wrap.appendChild(row);
    });
  }

  // ---- Cue Studio API Client ----
  async function connectStudio(tokenVal, baseVal) {
    const cleanBase = String(baseVal || apiBase).trim().replace(/\/+$/, '');
    const cleanTok = String(tokenVal || '').trim();
    const statusEl = $('st-auth-status');
    if (!cleanTok) {
      statusEl.className = 'st-status-line is-err';
      statusEl.textContent = 'توکن را وارد کن.';
      return;
    }
    statusEl.className = 'st-status-line';
    statusEl.textContent = 'در حال بررسی اتصال…';
    try {
      const res = await fetch(`${cleanBase}/api/blog/cue-studio/status`, {
        headers: { Authorization: `Bearer ${cleanTok}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      studioConnected = true;
      studioToken = cleanTok;
      apiBase = cleanBase;
      try {
        sessionStorage.setItem(STORAGE_TOKEN, cleanTok);
        sessionStorage.setItem(STORAGE_API, cleanBase);
      } catch {}
      $('st-conn-badge').dataset.state = 'connected';
      $('st-conn-badge').textContent = data.capabilities?.canDirectPublish ? 'متصل · دسترسی کامل' : 'متصل · پیش‌نویس KV';
      $('st-disconnect-btn').hidden = false;
      $('st-cue-url-preview').textContent = `${cleanBase}/blog/studio/#token=<YOUR_CUE_STUDIO_TOKEN>`;
      statusEl.className = 'st-status-line is-ok';
      statusEl.textContent = data.capabilities?.canDirectPublish
        ? `وصل شد! دسترسی انتشار مستقیم و Draft PR روی ${data.repo} فعال است.`
        : 'وصل شد! حالت پیش‌نویس KV فعال است (برای انتشار مستقیم روی GitHub، سکرت GITHUB_TOKEN را هم تنظیم کن).';
      renderKvDrafts(data.drafts || []);
    } catch (err) {
      studioConnected = false;
      $('st-conn-badge').dataset.state = 'local';
      $('st-conn-badge').textContent = 'حالت محلی';
      statusEl.className = 'st-status-line is-err';
      statusEl.textContent = `اتصال برقرار نشد: ${err.message}`;
    }
  }

  async function publishViaApi(mode) {
    if (!studioConnected || !studioToken) {
      $('st-auth-panel').hidden = false;
      showToast('اول کلید Cue را وصل کن، یا از «دانلود هر دو فایل .md» استفاده کن.', true);
      return;
    }
    const payload = buildPayload(mode);
    try {
      const res = await fetch(`${apiBase}/api/blog/cue-studio/publish`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${studioToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.mode === 'github-main') {
        showToast(`مقالهٔ «${data.slug}» مستقیم روی main منتشر شد! ورک‌فلو سبک وبلاگ اجرا می‌شود.`);
      } else if (data.mode === 'github-draft-pr') {
        showToast(`Draft PR ساخته شد: ${data.prUrl || data.branch}`);
      } else {
        showToast(`پیش‌نویس «${data.slug}» در KV ذخیره شد.`);
      }
      connectStudio(studioToken, apiBase);
    } catch (err) {
      showToast(`خطا در ارسال: ${err.message}`, true);
    }
  }

  async function loadServerDraft(slug) {
    const res = await fetch(`${apiBase}/api/blog/cue-studio/draft/${encodeURIComponent(slug)}`, {
      headers: { Authorization: `Bearer ${studioToken}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return showToast(data.error || 'خطا در خواندن پیش‌نویس', true);
    if (data.enMd) applyMarkdownToLang('en', data.enMd);
    if (data.faMd) applyMarkdownToLang('fa', data.faMd);
    $('st-library-panel').hidden = true;
    showToast(`پیش‌نویس «${slug}» بارگذاری شد.`);
  }

  async function deleteServerDraft(slug) {
    const res = await fetch(`${apiBase}/api/blog/cue-studio/draft/${encodeURIComponent(slug)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${studioToken}` },
    });
    if (!res.ok) return showToast('حذف پیش‌نویس ناموفق بود.', true);
    showToast(`پیش‌نویس «${slug}» حذف شد.`);
    connectStudio(studioToken, apiBase);
  }

  // ---- Downloads ----
  function downloadText(filename, content) {
    const blob = new Blob([content], { type: 'text/markdown; charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  // ---- Wire up upload & drag-drop for BOTH languages ----
  ['en', 'fa'].forEach((lang) => {
    const input = $(`st-upload-${lang}`);
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      applyMarkdownToLang(lang, text);
      showToast(lang === 'fa' ? `فایل فارسی «${file.name}» بارگذاری شد.` : `Loaded English file "${file.name}".`);
      input.value = '';
    });

    const dz = document.querySelector(`[data-drop="${lang}"]`);
    ['dragenter', 'dragover'].forEach((ev) => {
      dz.addEventListener(ev, (e) => {
        e.preventDefault();
        dz.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      dz.addEventListener(ev, () => dz.classList.remove('is-dragover'));
    });
    dz.addEventListener('drop', async (e) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      const text = await file.text();
      applyMarkdownToLang(lang, text);
      showToast(lang === 'fa' ? `فایل فارسی «${file.name}» با موفقیت جای‌گذاری شد.` : `Dropped "${file.name}" into English editor.`);
    });

    $(`${lang}-markdown`).addEventListener('focus', () => { lastFocusedLang = lang; });
  });

  // ---- Bind inputs & buttons ----
  $('st-date').value = new Date().toISOString().slice(0, 10);
  document.querySelectorAll('input, textarea').forEach((el) => {
    if (el.type === 'file' || el.id === 'st-token' || el.id === 'st-api-base' || el.id === 'st-game-search') return;
    el.addEventListener('input', updateAll);
  });

  document.querySelectorAll('.st-view-tabs button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.view;
      $('st-workspace').dataset.view = v;
      document.querySelectorAll('.st-view-tabs button').forEach((b) => b.classList.toggle('is-active', b === btn));
    });
  });

  $('st-game-search').addEventListener('input', renderGames);
  $('st-toggle-gaps').addEventListener('click', () => {
    onlyGaps = !onlyGaps;
    $('st-toggle-gaps').textContent = onlyGaps ? 'نمایش همهٔ بازی‌ها' : 'فقط بازی‌های بدون مقاله';
    renderGames();
  });
  $('st-insert-compare').addEventListener('click', () => {
    if (selectedGames.length < 2) return showToast('حداقل ۲ بازی انتخاب کن تا جدول مقایسه ساخته شود.', true);
    insertAtCursor(lastFocusedLang, `[[compare:${selectedGames.slice(0, 5).join(',')}]]`);
  });

  $('st-open-auth').addEventListener('click', () => { $('st-auth-panel').hidden = !$('st-auth-panel').hidden; });
  $('st-close-auth').addEventListener('click', () => { $('st-auth-panel').hidden = true; });
  $('st-open-library').addEventListener('click', () => { $('st-library-panel').hidden = !$('st-library-panel').hidden; });
  $('st-close-library').addEventListener('click', () => { $('st-library-panel').hidden = true; });

  $('st-gen-token')?.addEventListener('click', async () => {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const tok = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    $('st-token').value = tok;
    await navigator.clipboard.writeText(tok).catch(() => {});
    $('st-auth-status').className = 'st-status-line is-ok';
    $('st-auth-status').textContent = 'یک کلید تصادفی ساخته و کپی شد. همین را در Cloudflare با اسم CUE_STUDIO_TOKEN ذخیره کن.';
    showToast('کلید تصادفی ساخته و کپی شد.');
  });

  ['en', 'fa'].forEach((lang) => {
    const link = $(`st-gh-${lang}`);
    link?.addEventListener('click', async (e) => {
      const slug = $('st-slug').value.trim();
      if (!SLUG_RE.test(slug)) {
        e.preventDefault();
        showToast('اول یک اسلاگ انگلیسی معتبر وارد کن (مثلاً: micropolisjs-guide).', true);
        $('st-slug').focus();
        return;
      }
      const { url, tooLong, md } = buildGithubNewUrl(lang);
      link.href = url;
      await navigator.clipboard.writeText(md).catch(() => {});
      if (tooLong) {
        showToast('متن طولانی بود؛ کامل کپی شد! توی صفحهٔ گیت‌هاب فقط Paste و Commit کن.');
      } else {
        showToast('فایل آماده در گیت‌هاب باز شد؛ فقط دکمهٔ Commit changes را بزن.');
      }
    });
  });

  $('st-connect-btn').addEventListener('click', () => connectStudio($('st-token').value, $('st-api-base').value));
  $('st-disconnect-btn').addEventListener('click', () => {
    studioConnected = false;
    studioToken = '';
    $('st-token').value = '';
    $('st-disconnect-btn').hidden = true;
    $('st-conn-badge').dataset.state = 'local';
    $('st-conn-badge').textContent = 'حالت محلی';
    $('st-auth-status').textContent = 'اتصال قطع شد.';
    try { sessionStorage.removeItem(STORAGE_TOKEN); } catch {}
  });

  $('st-copy-quick-url')?.addEventListener('click', async () => {
    const clean = $('st-api-base').value.trim().replace(/\/+$/, '') || apiBase;
    await navigator.clipboard.writeText(`${clean}/cue/`).catch(() => {});
    showToast('لینک سادهٔ انتشار (با رمز) کپی شد.');
  });
  $('st-copy-setup-md').addEventListener('click', async () => {
    const clean = $('st-api-base').value.trim().replace(/\/+$/, '') || apiBase;
    await navigator.clipboard.writeText(`${clean}/blog/cue-setup.md`).catch(() => {});
    showToast('لینک ستاپ خودکار Cue (Markdown) کپی شد.');
  });
  $('st-copy-setup-json').addEventListener('click', async () => {
    const clean = $('st-api-base').value.trim().replace(/\/+$/, '') || apiBase;
    await navigator.clipboard.writeText(`${clean}/api/blog/cue-setup`).catch(() => {});
    showToast('لینک ستاپ خودکار Cue (JSON) کپی شد.');
  });
  $('st-copy-cue-url').addEventListener('click', async () => {
    const clean = $('st-api-base').value.trim().replace(/\/+$/, '') || apiBase;
    await navigator.clipboard.writeText(`${clean}/blog/studio/#token=<YOUR_CUE_STUDIO_TOKEN>`).catch(() => {});
    showToast('الگوی لینک اختصاصی Cue کپی شد.');
  });
  $('st-copy-cue-api').addEventListener('click', async () => {
    const clean = $('st-api-base').value.trim().replace(/\/+$/, '') || apiBase;
    const doc = `Setup Guide: ${clean}/blog/cue-setup.md\nSetup JSON: ${clean}/api/blog/cue-setup\nStudio GUI: ${clean}/blog/studio/#token=<CUE_STUDIO_TOKEN>\nStatus: GET ${clean}/api/blog/cue-studio/status\nPublish/Update: POST ${clean}/api/blog/cue-studio/publish (mode: "publish" | "draft-pr" | "kv")\nHeader: Authorization: Bearer <CUE_STUDIO_TOKEN>`;
    await navigator.clipboard.writeText(doc).catch(() => {});
    showToast('مشخصات API برای Cue کپی شد.');
  });

  $('st-publish-main').addEventListener('click', () => publishViaApi('publish'));
  $('st-submit-pr').addEventListener('click', () => publishViaApi('draft-pr'));
  $('st-save-kv').addEventListener('click', () => publishViaApi('kv'));

  $('st-dl-pair').addEventListener('click', () => {
    const slug = $('st-slug').value.trim() || 'untitled-article';
    downloadText(`en-${slug}.md`, buildFrontmatterMd('en'));
    window.setTimeout(() => downloadText(`fa-${slug}.md`, buildFrontmatterMd('fa')), 250);
    showToast('هر دو فایل Markdown آمادهٔ قرارگیری در content/blog دانلود شدند.');
  });

  $('st-copy-json').addEventListener('click', async () => {
    await navigator.clipboard.writeText(JSON.stringify(buildPayload('draft-pr'), null, 2)).catch(() => {});
    showToast('خروجی JSON دوزبانه برای ارسال توسط Cue کپی شد.');
  });

  $('st-clear-all').addEventListener('click', () => {
    $('st-slug').value = '';
    $('st-featured').checked = false;
    selectedGames = [];
    ['en', 'fa'].forEach((l) => ['title', 'category', 'tags', 'description', 'excerpt', 'takeaway', 'markdown'].forEach((k) => { $(`${l}-${k}`).value = ''; }));
    try { localStorage.removeItem(STORAGE_DRAFT); } catch {}
    renderGames();
    updateAll();
    showToast('فرم پاک شد.');
  });

  // ---- Boot: load catalog + index + handle #token= fragment safely ----
  (async function init() {
    $('st-api-base').value = apiBase;
    try {
      const [gRes, bRes] = await Promise.all([fetch('../../data/games.json'), fetch('../../data/blog-index.json')]);
      if (gRes.ok) {
        allGames = (await gRes.json()).games || [];
        gameMap = new Map(allGames.map((g) => [g.id, g]));
      }
      if (bRes.ok) {
        blogIndex = await bRes.json();
        gapIds = new Set((blogIndex.topicGaps || []).map((x) => x.id));
      }
    } catch {}

    restoreLocalDraft();
    renderGames();
    renderStaticLibrary();
    updateAll();

    // Check URL fragment #token=... (never sent to server logs!) and strip it immediately
    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
    const hashToken = hashParams.get('token');
    if (hashToken) {
      history.replaceState(null, '', location.pathname + location.search);
      $('st-token').value = hashToken;
      $('st-auth-panel').hidden = false;
      connectStudio(hashToken, apiBase);
      return;
    }

    try {
      const savedApi = sessionStorage.getItem(STORAGE_API);
      const savedTok = sessionStorage.getItem(STORAGE_TOKEN);
      if (savedApi) $('st-api-base').value = savedApi;
      if (savedTok) {
        $('st-token').value = savedTok;
        connectStudio(savedTok, savedApi || apiBase);
      }
    } catch {}
  })();
})();

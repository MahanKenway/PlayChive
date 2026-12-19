// Progressive enhancement for PLAYCHIVE Journal (zero external dependencies)
(function () {
  // 1. Theme toggle synced with PLAYCHIVE hub
  const themeBtn = document.getElementById('blog-theme-toggle');
  const syncThemeLabel = (theme) => {
    const lbl = themeBtn?.querySelector('.b-theme-label');
    if (lbl) lbl.textContent = theme === 'dark' ? lbl.dataset.labelDark : lbl.dataset.labelLight;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f130e' : '#e7e6e0');
  };
  syncThemeLabel(document.documentElement.dataset.theme || 'light');
  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try { localStorage.setItem('retroplay:theme', next); } catch {}
    syncThemeLabel(next);
  });

  // 2. Reading font scale toggle (A- / A / A+) persisted in localStorage
  const SCALES = [0.92, 1, 1.12, 1.22];
  const applyScale = (val) => {
    const clamped = SCALES.includes(val) ? val : 1;
    document.documentElement.style.setProperty('--prose-scale', String(clamped));
    try { localStorage.setItem('playchive:blog-scale', String(clamped)); } catch {}
  };
  try {
    const saved = Number(localStorage.getItem('playchive:blog-scale'));
    if (saved) applyScale(saved);
  } catch {}
  document.querySelectorAll('[data-scale-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = Number(getComputedStyle(document.documentElement).getPropertyValue('--prose-scale')) || 1;
      const step = btn.getAttribute('data-scale-step');
      if (step === 'reset') return applyScale(1);
      let idx = SCALES.findIndex((s) => Math.abs(s - current) < 0.02);
      if (idx < 0) idx = 1;
      const next = step === 'up' ? Math.min(SCALES.length - 1, idx + 1) : Math.max(0, idx - 1);
      applyScale(SCALES[next]);
    });
  });

  // 3. Reading progress bar + remaining time indicator
  const bar = document.getElementById('blog-progress-bar');
  const leftEl = document.getElementById('blog-read-left');
  if (bar) {
    const totalMin = Number(leftEl?.dataset.totalMinutes || 0);
    const isFa = document.documentElement.lang === 'fa';
    const toFa = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
    const updateProgress = () => {
      const doc = document.documentElement;
      const total = Math.max(1, doc.scrollHeight - doc.clientHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / total));
      bar.style.width = `${(ratio * 100).toFixed(1)}%`;
      if (leftEl && totalMin > 0) {
        const rem = Math.max(0, Math.ceil(totalMin * (1 - ratio)));
        if (rem === 0) {
          leftEl.textContent = isFa ? 'تمام شد' : 'Done';
        } else {
          leftEl.textContent = isFa ? `${toFa(rem)} دقیقه باقی` : `${rem} min left`;
        }
      }
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // 4. Copy article URL + print buttons
  document.querySelectorAll('.b-copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const url = btn.getAttribute('data-copy-url') || location.href;
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(url);
        btn.textContent = btn.getAttribute('data-copied-text') || 'Copied!';
        window.setTimeout(() => { btn.textContent = orig; }, 1800);
      } catch {}
    });
  });
  document.querySelectorAll('.b-print-btn').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });

  // 5. TOC active scroll-spy
  const tocLinks = [...document.querySelectorAll('.b-toc a')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const map = new Map();
    tocLinks.forEach((a) => {
      const id = decodeURIComponent((a.getAttribute('href') || '').slice(1));
      const el = document.getElementById(id);
      if (el) map.set(el, a);
    });
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            tocLinks.forEach((l) => l.classList.remove('is-active'));
            map.get(entry.target)?.classList.add('is-active');
          }
        });
      },
      { rootMargin: '-18% 0px -70% 0px' },
    );
    map.forEach((_, el) => observer.observe(el));
  }

  // 6. Instant search + category filter (zero-dependency Pagefind-style)
  const searchInput = document.getElementById('blog-search-input');
  const filterBtns = [...document.querySelectorAll('.b-filter-btn')];
  const cards = [...document.querySelectorAll('.b-lead-spread, .b-post-card')];
  const emptyMsg = document.getElementById('blog-empty');
  if (!cards.length) return;

  let activeCat = 'all';
  let searchDocs = null;

  const loadSearchIndex = async () => {
    if (searchDocs || !searchInput) return searchDocs;
    const url = searchInput.dataset.searchIndex;
    if (!url) return null;
    try {
      const res = await fetch(url);
      if (res.ok) searchDocs = await res.json();
    } catch {}
    return searchDocs;
  };

  const applyFilters = () => {
    const q = (searchInput?.value || '').trim().toLowerCase();
    let matchedSlugs = null;
    if (q && searchDocs) {
      matchedSlugs = new Set(
        searchDocs
          .filter((d) => `${d.title} ${d.category} ${d.tags.join(' ')} ${d.excerpt} ${d.text}`.toLowerCase().includes(q))
          .map((d) => d.slug),
      );
    }
    let visible = 0;
    cards.forEach((card) => {
      const catOk = activeCat === 'all' || card.dataset.category === activeCat;
      const slug = card.dataset.slug || '';
      const qOk = !q || (matchedSlugs ? matchedSlugs.has(slug) : card.textContent.toLowerCase().includes(q));
      const show = catOk && qOk;
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (emptyMsg) emptyMsg.hidden = visible > 0;
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCat = btn.dataset.filter || 'all';
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('focus', () => { loadSearchIndex(); }, { once: true });
    searchInput.addEventListener('input', async () => {
      if (!searchDocs) await loadSearchIndex();
      applyFilters();
    });
  }
})();

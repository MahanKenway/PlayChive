import { faDigits, getLang, onLangChange, t } from './i18n.js';

const LOCAL_A2A_URL = '/a2a';
const IKOL_A2A_URL = 'https://ikol.mahankenway.workers.dev/a2a';
const A2A_VERSION = '1.0';
const MAX_PROMPT_LENGTH = 500;

const QUICK_PROMPTS = [
  'Show me the best racing games',
  'Tell me about Mard-e Ankabooti',
  'What can I play offline?',
  'Which games have touch controls?',
  'Show me recent blog guides',
];

const isSafeUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

const displayUrl = (value) => {
  try { return new URL(value, window.location.href).href; } catch { return ''; }
};

const textNode = (tag, text, className = '') => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text ?? '';
  return node;
};

function extractReply(payload) {
  const result = payload?.result;
  // Support both direct A2A v1.0 message responses and Arcane Dice Task responses (result.status.message).
  const message = result?.status?.message ?? result?.message ?? result;
  const parts = Array.isArray(message?.parts) ? message.parts : [];
  const text = parts.map((part) => typeof part?.text === 'string' ? part.text : '').filter(Boolean).join('\n').trim();
  const data = parts.find((part) => part?.data && typeof part.data === 'object')?.data ?? null;
  const meta = result?.metadata && typeof result.metadata === 'object' ? result.metadata : null;
  return { text, data, meta };
}

function createGameCard(game) {
  const isFa = getLang() === 'fa';
  const card = document.createElement('article');
  card.className = 'ikol-result-card';
  const titleText = isFa && game.titleFa ? `${game.titleFa} (${game.name})` : (game.name ?? game.title ?? t('PLAYCHIVE game'));
  const title = textNode('h4', titleText);
  const genre = isFa && game.genreFa ? game.genreFa : (game.genre ? t(game.genre) : '');
  const avail = t(game.playable === false ? 'Catalog entry' : 'Playable in browser');
  const meta = textNode('p', [genre, avail].filter(Boolean).join(' · '), 'ikol-result-meta');
  const rawDesc = isFa && game.descriptionFa ? game.descriptionFa : (game.description ? t(game.description) : '');
  const description = textNode('p', rawDesc, 'ikol-result-description');
  card.append(title, meta, description);

  const url = game.playUrl ?? game.url;
  if (isSafeUrl(url)) {
    const link = document.createElement('a');
    link.href = displayUrl(url);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'ikol-result-link';
    link.textContent = t(game.playable === false ? 'Open catalog link ↗' : 'Open on PLAYCHIVE ↗');
    card.append(link);
  }
  return card;
}

function createPostCard(post) {
  const card = document.createElement('article');
  card.className = 'ikol-result-card';
  const title = textNode('h4', post.title ?? '');
  const meta = textNode('p', [post.category, post.date].filter(Boolean).join(' · '), 'ikol-result-meta');
  const description = textNode('p', post.description ?? post.excerpt ?? '', 'ikol-result-description');
  card.append(title, meta, description);
  if (isSafeUrl(post.url)) {
    const link = document.createElement('a');
    link.href = displayUrl(post.url);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.className = 'ikol-result-link';
    link.textContent = t('Read article ↗');
    card.append(link);
  }
  return card;
}

export function initIkolUI() {
  const dialog = document.getElementById('ikol-dialog');
  const form = document.getElementById('ikol-form');
  const input = document.getElementById('ikol-input');
  const output = document.getElementById('ikol-output');
  const status = document.getElementById('ikol-status');
  const close = document.getElementById('ikol-close');
  const trigger = document.getElementById('ikol-trigger');
  const promptDeck = document.getElementById('ikol-prompts');
  let requestController = null;
  let requestId = 0;
  let statusKey = 'READY / READ-ONLY';
  let statusState = '';

  if (!dialog || !form || !input || !output || !status) return { open: () => {} };

  const setStatus = (messageKey, state = '') => {
    statusKey = messageKey;
    statusState = state;
    status.textContent = t(messageKey);
    status.dataset.state = state;
  };

  const clearOutput = () => {
    output.replaceChildren();
    output.dataset.state = 'empty';
  };

  const open = (prompt = '') => {
    if (prompt) input.value = prompt;
    if (!dialog.open) dialog.showModal();
    window.setTimeout(() => input.focus(), 0);
  };

  const renderReply = ({ text, data }) => {
    output.replaceChildren();
    output.dataset.state = 'ready';
    if (text) {
      const replyEl = textNode('p', text, 'ikol-reply-text');
      replyEl.dir = 'auto';
      output.append(replyEl);
    }
    const games = Array.isArray(data?.games) && data.games.length
      ? data.games
      : (Array.isArray(data?.suggestions) && data.suggestions.length ? data.suggestions : (data?.name ? [data] : []));
    if (games.length) {
      const countStr = String(games.length).padStart(2, '0');
      const labelKey = Array.isArray(data?.games) && data.games.length ? 'CATALOG MATCHES' : 'SUGGESTED GAMES';
      const heading = textNode('p', `${t(labelKey)} / ${getLang() === 'fa' ? faDigits(countStr) : countStr}`, 'ikol-results-label');
      const deck = document.createElement('div');
      deck.className = 'ikol-results';
      games.slice(0, 8).forEach((game) => deck.append(createGameCard(game)));
      output.append(heading, deck);
    }
    const posts = Array.isArray(data?.posts) ? data.posts : [];
    if (posts.length) {
      const countStr = String(posts.length).padStart(2, '0');
      const heading = textNode('p', `${t('JOURNAL ARTICLES')} / ${getLang() === 'fa' ? faDigits(countStr) : countStr}`, 'ikol-results-label');
      const deck = document.createElement('div');
      deck.className = 'ikol-results';
      posts.slice(0, 6).forEach((post) => deck.append(createPostCard(post)));
      output.append(heading, deck);
    }
    if (!text && !games.length && !posts.length) {
      output.dataset.state = 'empty';
      output.append(textNode('p', t('Ikol returned no readable result. Try a shorter question.'), 'ikol-empty'));
    }
  };

  const sendToEndpoint = async (url, cleanPrompt, lang, signal) => {
    const body = JSON.stringify({
      jsonrpc: '2.0',
      id: crypto.randomUUID?.() ?? String(Date.now()),
      method: 'SendMessage',
      params: {
        message: {
          role: 'ROLE_USER',
          parts: [{ text: cleanPrompt }],
          metadata: { lang },
        },
        metadata: { lang },
      },
    });
    return fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'A2A-Version': A2A_VERSION,
        'Accept-Language': lang,
      },
      body,
      signal,
    });
  };

  const ask = async (prompt) => {
    const cleanPrompt = String(prompt ?? '').trim().slice(0, MAX_PROMPT_LENGTH);
    if (!cleanPrompt) return;
    requestController?.abort();
    requestController = new AbortController();
    const currentRequest = ++requestId;
    const lang = getLang();
    clearOutput();
    setStatus('QUERYING IKOL…', 'loading');
    form.querySelector('button[type="submit"]')?.setAttribute('disabled', 'true');
    try {
      let response = await sendToEndpoint(LOCAL_A2A_URL, cleanPrompt, lang, requestController.signal);
      // Local static preview (server.js) does not host the Worker /a2a route; fall back directly to Ikol Worker there.
      if (response.status === 404 || response.status === 405) {
        response = await sendToEndpoint(IKOL_A2A_URL, cleanPrompt, lang, requestController.signal);
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = await response.json();
      if (currentRequest !== requestId) return;
      if (payload.error) throw new Error(payload.error.message || 'Ikol request failed');
      const reply = extractReply(payload);
      renderReply(reply);
      setStatus(reply.meta?.ikolBridged ? 'IKOL CONNECTED / A2A BRIDGE' : 'IKOL ONLINE / READ-ONLY', 'ready');
    } catch (error) {
      if (error?.name === 'AbortError' || currentRequest !== requestId) return;
      output.replaceChildren(textNode('p', t('Ikol is temporarily unavailable. You can still browse and launch every local game.'), 'ikol-error'));
      output.dataset.state = 'error';
      setStatus('CONNECTION UNAVAILABLE', 'error');
    } finally {
      if (currentRequest === requestId) form.querySelector('button[type="submit"]')?.removeAttribute('disabled');
    }
  };

  const renderPrompts = () => {
    if (!promptDeck) return;
    promptDeck.replaceChildren();
    QUICK_PROMPTS.forEach((prompt) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ikol-prompt';
      const localized = t(prompt);
      button.textContent = localized;
      button.addEventListener('click', () => { const text = t(prompt); input.value = text; ask(text); });
      promptDeck.append(button);
    });
  };
  renderPrompts();
  onLangChange(() => {
    renderPrompts();
    setStatus(statusKey, statusState);
  });

  trigger?.addEventListener('click', () => open());
  close?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', () => requestController?.abort());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  form.addEventListener('submit', (event) => { event.preventDefault(); ask(input.value); });

  return {
    openForGame(game) {
      const title = game?.title ?? (getLang() === 'fa' ? 'این بازی' : 'this game');
      const prompt = getLang() === 'fa'
        ? `دربارهٔ ${title} بیشتر توضیح بده؛ سبک بازی، کنترل‌ها و اینکه روی PLAYCHIVE محلی اجرا می‌شود یا نه.`
        : `Tell me more about ${title}. Include how it plays, controls, and whether it runs locally on PLAYCHIVE.`;
      open(prompt);
    },
    open,
    ask,
  };
}

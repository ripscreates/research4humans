(() => {
  'use strict';

  const root = document.documentElement;
  const THEME_KEY = 'bcilab_theme_v1';
  const EXPLAIN_KEY = 'bcilab_explain_v1';
  const systemTheme = window.matchMedia('(prefers-color-scheme: light)');

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch (_) {}
  }

  let themeOverride = safeGet(THEME_KEY);
  if (themeOverride !== 'light' && themeOverride !== 'dark') themeOverride = null;

  const savedExplain = safeGet(EXPLAIN_KEY);
  if (savedExplain === 'simple' || savedExplain === 'regular') {
    root.dataset.explanations = savedExplain;
  }

  let staticSimpleNodes = [];
  let liveTimer = null;

  function isSimple() {
    return root.dataset.explanations === 'simple';
  }

  function announce(msg, delay = 0) {
    const appLive = document.getElementById('app-live');
    if (!appLive) return;
    clearTimeout(liveTimer);
    if (!delay) { appLive.textContent = msg; return; }
    liveTimer = setTimeout(() => { appLive.textContent = msg; }, delay);
  }

  function applyTheme() {
    const theme = themeOverride || (systemTheme.matches ? 'light' : 'dark');
    root.dataset.theme = theme;
    const themeButton = document.getElementById('theme-toggle');
    if (themeButton) {
      themeButton.textContent = theme === 'dark' ? 'Use light theme' : 'Use dark theme';
      themeButton.setAttribute('aria-label', `${theme === 'dark' ? 'Use light' : 'Use dark'} theme`);
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#0b1220' : '#f3f6fa';
    document.dispatchEvent(new Event('bcilab-themechange'));
  }

  function applyExplanations() {
    const simple = isSimple();
    const explainButton = document.getElementById('explain-toggle');
    const explainStatus = document.getElementById('explain-status');
    if (explainButton) explainButton.setAttribute('aria-pressed', String(simple));
    if (explainStatus) {
      explainStatus.textContent = simple
        ? 'Simple explanations are on. All signals remain pretend teaching models.'
        : 'Explanations are in regular language. All signals remain synthetic teaching models.';
    }
    for (const item of staticSimpleNodes) {
      item.node.textContent = simple ? item.node.dataset.simple : item.regular;
    }
    document.dispatchEvent(new Event('bcilab-explanationschange'));
  }

  function chartToken(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function setupCanvas(canvas, minH = 96) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const w = Math.max(250, rect.width);
    const h = Math.max(minH, rect.height);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function gaussian(t, center, width) {
    const z = (t - center) / width;
    return Math.exp(-0.5 * z * z);
  }

  function initCore() {
    staticSimpleNodes = [...document.querySelectorAll('[data-simple]')].map(node => ({
      node,
      regular: node.textContent
    }));

    const themeButton = document.getElementById('theme-toggle');
    const explainButton = document.getElementById('explain-toggle');

    if (themeButton) {
      themeButton.addEventListener('click', () => {
        const current = root.dataset.theme || (systemTheme.matches ? 'light' : 'dark');
        themeOverride = current === 'dark' ? 'light' : 'dark';
        safeSet(THEME_KEY, themeOverride);
        applyTheme();
      });
    }

    if (explainButton) {
      explainButton.addEventListener('click', () => {
        const next = isSimple() ? 'regular' : 'simple';
        root.dataset.explanations = next;
        safeSet(EXPLAIN_KEY, next);
        applyExplanations();
      });
    }

    systemTheme.addEventListener?.('change', () => {
      if (!themeOverride) applyTheme();
    });

    applyTheme();
    applyExplanations();
  }

  window.BCILab = {
    isSimple,
    announce,
    chartToken,
    setupCanvas,
    gaussian,
    applyTheme,
    applyExplanations
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCore);
  } else {
    initCore();
  }
})();

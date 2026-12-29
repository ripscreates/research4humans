(() => {
  'use strict';

  const THEME_KEY = 'r4h_soundlab_scheme_v1';
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch (_) {}
  }
  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch (_) {}
  }

  function getSchemeMeta() {
    let meta = document.querySelector('meta[name="color-scheme"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'color-scheme';
      meta.content = 'light dark';
      document.head.appendChild(meta);
    }
    return meta;
  }

  function currentRenderedScheme() {
    const stored = safeGet(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    return prefersDark.matches ? 'dark' : 'light';
  }

  function syncThemeUI() {
    const stored = safeGet(THEME_KEY);
    const meta = getSchemeMeta();
    meta.content = (stored === 'light' || stored === 'dark') ? stored : 'light dark';

    const rendered = currentRenderedScheme();
    document.documentElement.dataset.theme = rendered;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.content = rendered === 'dark' ? '#14191f' : '#f8f4ee';
    }

    const btn = document.getElementById('theme-toggle');
    if (btn) {
      const target = rendered === 'dark' ? 'light' : 'dark';
      const icon = btn.querySelector('.theme-icon');
      const label = btn.querySelector('.theme-label');
      if (icon) icon.textContent = rendered === 'dark' ? '\u2600' : '\u263E';
      if (label) label.textContent = target === 'dark' ? 'Dark mode' : 'Light mode';
      btn.setAttribute('aria-label', `Switch to ${target} theme`);
    }
  }

  function toggleTheme() {
    const rendered = currentRenderedScheme();
    const target = rendered === 'dark' ? 'light' : 'dark';
    const sys = prefersDark.matches ? 'dark' : 'light';
    if (target === sys) {
      safeRemove(THEME_KEY);
    } else {
      safeSet(THEME_KEY, target);
    }
    syncThemeUI();
  }

  function syncExplainToggleButton() {
    const btn = document.getElementById('explain-toggle');
    if (!btn || !window.R4HMode) return;
    const isEli5 = window.R4HMode.get() === 'eli5';
    btn.setAttribute('aria-pressed', String(isEli5));
  }

  function init() {
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    // Bridge the single Playground-style "Explain it like I'm 5" pill button to R4HMode
    const explainBtn = document.getElementById('explain-toggle');
    if (explainBtn) {
      explainBtn.addEventListener('click', () => {
        if (!window.R4HMode) return;
        const next = window.R4HMode.get() === 'eli5' ? 'academic' : 'eli5';
        window.R4HMode.set(next);
      });
    }

    window.addEventListener('r4h:modechange', syncExplainToggleButton);
    prefersDark.addEventListener?.('change', syncThemeUI);
    window.addEventListener('storage', (e) => {
      if (e.key === THEME_KEY) syncThemeUI();
    });

    syncThemeUI();
    syncExplainToggleButton();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

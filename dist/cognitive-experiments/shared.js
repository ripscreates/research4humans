(() => {
  'use strict';
  const body = document.body;
  const experiment = body.dataset.experiment;
  // Strict allow-list: hooks never contain answers, scores, times or identifiers.
  function emit(name, extra = {}) {
    const allowed = ['page_view', 'tile_impression', 'tile_open', 'demo_start', 'demo_complete', 'demo_exit'];
    if (!allowed.includes(name)) return;
    const payload = { event: 'cog_engagement', event_name: name };
    if (extra.experiment_id) payload.experiment_id = extra.experiment_id;
    if (extra.page_id) payload.page_id = extra.page_id;
    if (Number.isInteger(extra.tile_position)) payload.tile_position = extra.tile_position;
    if (extra.experiment_id === 'schema-recall' && ['standard', 'extended'].includes(extra.mode)) payload.mode = extra.mode;
    window.dispatchEvent(new CustomEvent('cog:analytics', { detail: payload }));
    if (Array.isArray(window.dataLayer)) window.dataLayer.push(payload);
  }
  let active = false;
  let activeMode = null;
  window.CogLab = {
    start(options = {}) { active = true; activeMode = options.mode; emit('demo_start', {experiment_id: experiment, mode: activeMode}); },
    complete() { if (active) emit('demo_complete', {experiment_id: experiment, mode: activeMode}); active = false; activeMode = null; },
    exit() { if (active) emit('demo_exit', {experiment_id: experiment, mode: activeMode}); active = false; activeMode = null; },
  };
  window.addEventListener('pagehide', () => window.CogLab.exit());
  emit('page_view', experiment ? {page_id: experiment} : {page_id: 'cognitive_experiments'});
  const tiles = [...document.querySelectorAll('[data-study]')];
  tiles.forEach(tile => tile.addEventListener('click', () => emit('tile_open', {experiment_id: tile.dataset.study})));
  if ('IntersectionObserver' in window) {
    const seen = new Set();
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      const tile = entry.target;
      if (entry.isIntersecting && !seen.has(tile)) { seen.add(tile); emit('tile_impression', {experiment_id: tile.dataset.study, tile_position: tiles.indexOf(tile) + 1}); }
    }), {threshold: .55});
    tiles.forEach(tile => observer.observe(tile));
  }
  const toggle = document.getElementById('theme-toggle');
  const meta = document.querySelector('meta[name="theme-color"]');
  function setTheme(theme) {
    const light = theme === 'light';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    const label = light ? 'Light mode' : 'Dark mode';
    toggle.setAttribute('aria-pressed', String(!light));
    toggle.setAttribute('aria-label', label);
    toggle.querySelector('.theme-toggle-label').textContent = label;
    toggle.querySelector('.theme-toggle-icon').textContent = light ? '☼' : '☾';
    if (meta) meta.content = light ? '#d8bced' : '#35134b';
  }
  let saved = null; try { saved = localStorage.getItem('cog-experiments-theme'); } catch (_) {}
  setTheme(saved === 'light' ? 'light' : 'dark');
  toggle.addEventListener('click', () => { const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; setTheme(theme); try {localStorage.setItem('cog-experiments-theme', theme);} catch (_) {} });
})();

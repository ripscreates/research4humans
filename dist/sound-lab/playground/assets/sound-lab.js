(() => {
  'use strict';

  const THEME_KEY = 'r4h_soundlab_scheme_v1';
  const MODE_KEY = 'r4h_soundlab_explain_v1';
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
    document.dispatchEvent(new Event('soundlab-themechange'));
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

  /* Explain it like I'm 5 toggle */
  let simpleNodes = [];
  let isSimpleMode = safeGet(MODE_KEY) === 'simple';

  function isSimple() {
    return isSimpleMode;
  }

  function syncModeUI() {
    document.documentElement.dataset.explainMode = isSimpleMode ? 'simple' : 'regular';
    const btn = document.getElementById('explain-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(isSimpleMode));
    }
    const status = document.getElementById('mode-status');
    if (status) {
      status.textContent = isSimpleMode
        ? 'Simple explanations are on. Audio stays in your browser.'
        : 'Standard explanations are on. Audio stays in your browser.';
    }
    for (const item of simpleNodes) {
      item.node.textContent = isSimpleMode ? item.node.dataset.simple : item.regular;
    }
    document.dispatchEvent(new Event('soundlab-modechange'));
  }

  function toggleMode() {
    isSimpleMode = !isSimpleMode;
    safeSet(MODE_KEY, isSimpleMode ? 'simple' : 'regular');
    syncModeUI();
  }

  /* Debounced centralized ARIA live announcer */
  let announceTimer = null;
  function announce(message, urgent = false) {
    const live = document.getElementById(urgent ? 'app-alert' : 'app-live');
    if (!live) return;
    if (announceTimer) clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      live.textContent = '';
      requestAnimationFrame(() => { live.textContent = message; });
    }, 60);
  }

  /* Sync native range slider CSS fill variables */
  function bindRangeSlider(slider) {
    if (!slider) return;
    const sync = () => {
      slider.style.setProperty('--attr-min', slider.min || '0');
      slider.style.setProperty('--attr-max', slider.max || '100');
      slider.style.setProperty('--control-value', slider.value || '0');
    };
    sync();
    slider.addEventListener('input', sync);
    slider.addEventListener('change', sync);
    return sync;
  }

  /* Bold R4H Sound-Lab Stick-Figure SVG Library (chunky stroke-width 8, round caps) */
  function figWrap(body, label, viewBox = '0 0 280 190') {
    return `<svg viewBox="${viewBox}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }

  const FLOOR = `<line x1="24" y1="172" x2="256" y2="172" stroke="var(--fig-floor)" stroke-width="3" stroke-linecap="round"/>`;

  const SoundFigures = {
    heroSoundDial() {
      const body = `
        <line x1="18" y1="194" x2="304" y2="194" stroke="var(--fig-floor)" stroke-width="3" stroke-linecap="round"/>
        <circle class="fig-pulse" cx="96" cy="108" r="64" fill="var(--fig-aura-2)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <!-- Headphones band -->
          <path d="M68 64 C68 32, 124 32, 124 64" stroke="var(--berry)" stroke-width="5.5"/>
          <rect x="61" y="58" width="11" height="22" rx="5" fill="var(--berry)" stroke="none"/>
          <rect x="120" y="58" width="11" height="22" rx="5" fill="var(--berry)" stroke="none"/>
          <!-- Head & friendly expression -->
          <circle cx="96" cy="68" r="23" fill="var(--fig-head)"/>
          <path d="M86 65 Q90 60 94 65 M100 65 Q104 60 108 65" stroke-width="3.4"/>
          <path d="M89 77 Q96 84 103 77" stroke="var(--accent)" stroke-width="3.6"/>
          <!-- Body -->
          <path d="M96 91 Q99 124 94 150"/>
          <path d="M96 110 Q72 120 60 112"/>
          <path d="M96 110 Q122 104 142 94"/>
          <path d="M94 150 L76 192"/>
          <path d="M94 150 L114 192"/>
        </g>
        <!-- Sound wave arcs moving toward the 2D dial -->
        <g class="fig-pulse" fill="none" stroke="var(--accent)" stroke-width="3.2" stroke-linecap="round">
          <path d="M138 66 Q146 76 138 86"/>
          <path d="M150 58 Q162 76 150 94" opacity="0.72"/>
        </g>
        <!-- Mini 2D Valence-Arousal Dial -->
        <g transform="translate(230, 96)">
          <circle cx="0" cy="0" r="56" fill="var(--surface)" stroke="var(--rule-strong)" stroke-width="2.5"/>
          <path d="M0 0 L0 -54 A54 54 0 0 1 54 0 Z" fill="var(--dial-q1)"/>
          <path d="M0 0 L-54 0 A54 54 0 0 1 0 -54 Z" fill="var(--dial-q2)"/>
          <path d="M0 0 L0 54 A54 54 0 0 1 -54 0 Z" fill="var(--dial-q3)"/>
          <path d="M0 0 L54 0 A54 54 0 0 1 0 54 Z" fill="var(--dial-q4)"/>
          <line x1="-52" y1="0" x2="52" y2="0" stroke="var(--rule-strong)" stroke-width="1.4"/>
          <line x1="0" y1="-52" x2="0" y2="52" stroke="var(--rule-strong)" stroke-width="1.4"/>
          <circle cx="0" cy="0" r="28" fill="none" stroke="var(--rule-strong)" stroke-width="1.2" stroke-dasharray="3 3"/>
          <path d="M-12 18 Q6 8 24 -18" fill="none" stroke="var(--coral)" stroke-width="3" stroke-dasharray="4 4" stroke-linecap="round"/>
          <circle class="fig-pulse" cx="24" cy="-18" r="10" fill="var(--coral)" opacity="0.28"/>
          <circle cx="24" cy="-18" r="6" fill="var(--coral)" stroke="var(--surface)" stroke-width="2"/>
          <text x="0" y="72" text-anchor="middle" fill="var(--muted)" font-size="10" font-weight="700" font-family="ui-monospace, monospace">2D AFFECT MAP</text>
        </g>
      `;
      return figWrap(body, 'Bold stick figure wearing headphones listening as sound waves trace a moving path on a two-axis vocal affect dial', '0 0 320 212');
    },

    affectDial() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="102" cy="96" r="58" fill="var(--fig-aura-2)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="94" cy="62" r="21" fill="var(--fig-head)"/>
          <circle cx="89" cy="60" r="2.6" fill="var(--fig-ink)" stroke="none"/>
          <circle cx="101" cy="60" r="2.6" fill="var(--fig-ink)" stroke="none"/>
          <path d="M88 71 Q95 76 102 71" stroke="var(--accent)" stroke-width="3.2"/>
          <path d="M94 83 L94 132"/>
          <path d="M94 102 L74 126"/>
          <path d="M94 102 L126 94"/>
          <path d="M94 132 L78 170"/>
          <path d="M94 132 L110 170"/>
        </g>
        <g transform="translate(198, 92)">
          <circle cx="0" cy="0" r="50" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.6"/>
          <path d="M0 0 L0 -48 A48 48 0 0 1 48 0 Z" fill="var(--dial-q1)"/>
          <path d="M0 0 L-48 0 A48 48 0 0 1 0 -48 Z" fill="var(--dial-q2)"/>
          <line x1="-46" y1="0" x2="46" y2="0" stroke="var(--rule-strong)" stroke-width="1.3"/>
          <line x1="0" y1="-46" x2="0" y2="46" stroke="var(--rule-strong)" stroke-width="1.3"/>
          <path d="M-16 14 Q4 12 20 -16" fill="none" stroke="var(--coral)" stroke-width="3" stroke-linecap="round"/>
          <circle cx="20" cy="-16" r="7" fill="var(--coral)" stroke="var(--surface)" stroke-width="2"/>
        </g>
      `;
      return figWrap(body, 'Stick figure pointing toward a two-axis vocal affect dial with a live trail');
    },

    sameWords() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="84" cy="100" r="46" fill="var(--fig-aura-4)"/>
        <circle class="fig-pulse" cx="196" cy="100" r="46" fill="var(--fig-aura-3)"/>
        <!-- Left calm speaker -->
        <g stroke="var(--fig-ink)" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="84" cy="70" r="19" fill="var(--fig-head)"/>
          <path d="M76 68 Q80 64 84 68 M86 68 Q90 64 94 68" stroke-width="3"/>
          <path d="M78 77 Q84 82 90 77" stroke="var(--sage)" stroke-width="3.2"/>
          <path d="M84 89 L84 134"/>
          <path d="M84 106 L66 126 M84 106 L102 126"/>
          <path d="M84 134 L70 170 M84 134 L98 170"/>
        </g>
        <!-- Right lively speaker -->
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="196" cy="68" r="19" fill="var(--fig-head)"/>
          <circle cx="190" cy="65" r="2.6" fill="var(--fig-ink)" stroke="none"/>
          <circle cx="202" cy="65" r="2.6" fill="var(--fig-ink)" stroke="none"/>
          <ellipse cx="196" cy="76" rx="5.5" ry="4" stroke="var(--coral)" stroke-width="3.2"/>
          <path d="M196 87 L196 134"/>
          <path d="M196 105 L174 88 M196 105 L218 86"/>
          <path d="M196 134 L182 170 M196 134 L210 170"/>
        </g>
        <!-- Smooth vs lively wave lines above heads -->
        <path d="M46 36 Q65 28 84 36 T122 36" fill="none" stroke="var(--sage)" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M158 36 L168 18 L178 46 L188 16 L198 48 L208 20 L218 44 L228 32" fill="none" stroke="var(--coral)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
      `;
      return figWrap(body, 'Two bold stick figures speaking the same words, one with a calm gentle wave and the other with a wide energetic wave');
    },

    silenceGate() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="110" cy="96" r="56" fill="var(--fig-aura-1)"/>
        <g stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="110" cy="62" r="22" fill="var(--fig-head)"/>
          <circle cx="103" cy="59" r="2.7" fill="var(--fig-ink)" stroke="none"/>
          <circle cx="117" cy="59" r="2.7" fill="var(--fig-ink)" stroke="none"/>
          <circle cx="110" cy="72" r="3" fill="var(--fig-ink)" stroke="none"/>
          <path d="M110 84 L110 134"/>
          <path d="M110 104 L88 124"/>
          <!-- Finger to lips shh gesture -->
          <path d="M110 104 L126 94 L113 76"/>
          <path d="M110 134 L94 170 M110 134 L126 170"/>
        </g>
        <!-- Flatline signal badge -->
        <rect x="160" y="54" width="96" height="62" rx="14" fill="var(--surface)" stroke="var(--rule-strong)" stroke-width="2.6"/>
        <path d="M172 86 L184 72 L192 98 L200 86 L244 86" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="208" y="108" text-anchor="middle" fill="var(--muted)" font-size="9.5" font-weight="800" font-family="ui-monospace, monospace">NO ESTIMATE</text>
      `;
      return figWrap(body, 'Stick figure holding a finger to its lips beside a quiet flatline wave labeled No Estimate');
    },

    cuesVsLabels() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="96" r="62" fill="var(--fig-aura-5)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="140" cy="64" r="22" fill="var(--fig-head)"/>
          <circle cx="133" cy="61" r="2.6" fill="var(--fig-ink)" stroke="none"/>
          <circle cx="147" cy="61" r="2.6" fill="var(--fig-ink)" stroke="none"/>
          <path d="M133 74 Q140 70 147 74" stroke="var(--berry)" stroke-width="3.2"/>
          <path d="M140 86 L140 134"/>
          <path d="M140 104 L106 94"/>
          <path d="M140 104 L174 94"/>
          <path d="M140 134 L122 170 M140 134 L158 170"/>
        </g>
        <rect x="22" y="64" width="76" height="34" rx="12" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.6"/>
        <text x="60" y="85" text-anchor="middle" fill="var(--accent)" font-size="10.5" font-weight="800" font-family="ui-monospace, monospace">EXCITED?</text>
        <rect x="182" y="64" width="76" height="34" rx="12" fill="var(--surface)" stroke="var(--coral)" stroke-width="2.6"/>
        <text x="220" y="85" text-anchor="middle" fill="var(--coral)" font-size="10.5" font-weight="800" font-family="ui-monospace, monospace">TENSE?</text>
        <text x="140" y="28" text-anchor="middle" fill="var(--berry-ink)" font-size="11" font-weight="800" font-family="ui-monospace, monospace">SAME LOUDNESS</text>
      `;
      return figWrap(body, 'Thoughtful stick figure holding two opposite emotion cards labeled Excited and Tense under Same Loudness');
    },

    listeningHeadphones() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="96" r="60" fill="var(--fig-aura-2)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <path d="M113 60 C113 28, 167 28, 167 60" stroke="var(--berry)" stroke-width="5.5"/>
          <rect x="106" y="54" width="11" height="22" rx="5" fill="var(--berry)" stroke="none"/>
          <rect x="163" y="54" width="11" height="22" rx="5" fill="var(--berry)" stroke="none"/>
          <circle cx="140" cy="64" r="22" fill="var(--fig-head)"/>
          <path d="M131 62 Q135 57 139 62 M143 62 Q147 57 151 62" stroke-width="3.4"/>
          <path d="M133 74 Q140 80 147 74" stroke="var(--accent)" stroke-width="3.5"/>
          <path d="M140 86 L140 134"/>
          <path d="M140 104 L112 118"/>
          <path d="M140 104 L168 118"/>
          <path d="M140 134 L122 170 M140 134 L158 170"/>
        </g>
        <path class="fig-pulse" d="M74 62 Q64 72 74 82 M206 62 Q216 72 206 82" fill="none" stroke="var(--accent)" stroke-width="3.4" stroke-linecap="round"/>
      `;
      return figWrap(body, 'Smiling stick figure wearing headphones with soft acoustic arcs on both sides');
    },

    clippedStatic() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="96" r="60" fill="var(--fig-aura-3)"/>
        <g stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="140" cy="64" r="22" fill="var(--fig-head)"/>
          <path d="M128 58 L137 63 L128 67 M152 58 L143 63 L152 67" stroke="var(--coral)" stroke-width="3.5"/>
          <path d="M131 76 L136 73 L140 77 L144 73 L149 76" stroke="var(--coral)" stroke-width="3.2"/>
          <path d="M140 86 L140 134"/>
          <path d="M140 104 L114 90 L116 66"/>
          <path d="M140 104 L166 90 L164 66"/>
          <path d="M140 134 L122 170 M140 134 L158 170"/>
        </g>
        <path d="M46 66 L58 46 L76 46 L86 86 L100 86 M182 86 L196 86 L206 46 L224 46 L236 66" fill="none" stroke="var(--coral)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      `;
      return figWrap(body, 'Stick figure covering its ears beside flat-topped clipped distortion waves');
    },

    celebrate() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="96" r="64" fill="var(--fig-aura-4)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="140" cy="60" r="23" fill="var(--fig-head)"/>
          <path d="M130 57 Q134 52 138 57 M143 57 Q147 52 151 57" stroke-width="3.6"/>
          <path d="M130 69 Q140 78 150 69" stroke="var(--accent)" stroke-width="3.8"/>
          <path d="M140 83 L140 132"/>
          <path d="M140 102 L106 72"/>
          <path d="M140 102 L174 72"/>
          <path d="M140 132 L120 170 M140 132 L160 170"/>
        </g>
        <text x="82" y="48" fill="var(--berry)" font-size="22" font-weight="800">*</text>
        <text x="192" y="48" fill="var(--accent)" font-size="22" font-weight="800">*</text>
      `;
      return figWrap(body, 'Cheerful stick figure raising both arms in celebration');
    }
  };

  function init() {
    simpleNodes = [...document.querySelectorAll('[data-simple]')].map((node) => ({
      node,
      regular: node.textContent
    }));

    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);

    const explainBtn = document.getElementById('explain-toggle');
    if (explainBtn) explainBtn.addEventListener('click', toggleMode);

    prefersDark.addEventListener?.('change', syncThemeUI);
    window.addEventListener('storage', (e) => {
      if (e.key === THEME_KEY) syncThemeUI();
      if (e.key === MODE_KEY) {
        isSimpleMode = safeGet(MODE_KEY) === 'simple';
        syncModeUI();
      }
    });

    syncThemeUI();
    syncModeUI();
  }

  window.SoundLab = { isSimple, announce, toggleTheme, toggleMode, bindRangeSlider };
  window.SoundFigures = SoundFigures;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

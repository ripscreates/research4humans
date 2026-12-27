(() => {
  'use strict';

  const THEME_KEY = 'r4h_bcilab_scheme_v1';
  const MODE_KEY = 'r4h_bcilab_explain_v1';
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
      themeColor.content = rendered === 'dark' ? '#141f22' : '#f3f7f5';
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
    document.dispatchEvent(new Event('bcilab-themechange'));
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

  /* Explain it like I'm 5 mode */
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
        ? 'Simple explanations are on. All signals are synthetic teaching models.'
        : 'Standard explanations are on. All signals are synthetic teaching models.';
    }
    for (const item of simpleNodes) {
      item.node.textContent = isSimpleMode ? item.node.dataset.simple : item.regular;
    }
    document.dispatchEvent(new Event('bcilab-modechange'));
  }

  function toggleMode() {
    isSimpleMode = !isSimpleMode;
    safeSet(MODE_KEY, isSimpleMode ? 'simple' : 'regular');
    syncModeUI();
  }

  function announce(message) {
    const live = document.getElementById('app-live');
    if (!live) return;
    live.textContent = '';
    requestAnimationFrame(() => { live.textContent = message; });
  }

  /* Bold R4H Stick-Figure SVG Library (chunky stroke-width 7.5-8, round caps, warm humor) */
  function figWrap(body, label, viewBox = '0 0 280 190') {
    return `<svg viewBox="${viewBox}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }

  const FLOOR = `<line x1="26" y1="172" x2="254" y2="172" stroke="var(--fig-floor)" stroke-width="3" stroke-linecap="round"/>`;

  const BCIFigures = {
    quietCursor() {
      const body = `
        <line x1="20" y1="190" x2="300" y2="190" stroke="var(--fig-floor)" stroke-width="3" stroke-linecap="round"/>
        <circle class="fig-pulse" cx="105" cy="105" r="68" fill="var(--fig-aura-5)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="105" cy="64" r="24" fill="var(--fig-head)"/>
          <path d="M95 62 Q99 57 103 62" stroke-width="3.6"/>
          <path d="M109 62 Q113 57 117 62" stroke-width="3.6"/>
          <path d="M97 73 Q105 80 113 73" stroke="var(--accent)" stroke-width="3.8"/>
          <path d="M105 88 Q108 122 103 148"/>
          <path d="M105 108 Q80 120 68 112"/>
          <path d="M105 108 Q128 118 144 108"/>
          <path d="M103 148 L84 188"/>
          <path d="M103 148 L124 188"/>
        </g>
        <g class="fig-pulse" fill="none" stroke="var(--accent)" stroke-width="3.5" stroke-linecap="round">
          <path d="M84 32 Q105 18 126 32"/>
          <path d="M74 21 Q105 4 136 21" opacity="0.65"/>
        </g>
        <path d="M150 76 Q190 52 232 76" fill="none" stroke="var(--berry)" stroke-width="3" stroke-dasharray="5 6" stroke-linecap="round"/>
        <g class="fig-bob">
          <circle cx="246" cy="78" r="22" fill="var(--fig-aura-1)"/>
          <circle cx="246" cy="78" r="10" fill="var(--berry)"/>
        </g>
        <text x="246" y="122" text-anchor="middle" fill="var(--muted)" font-size="11" font-weight="700" font-family="ui-monospace, monospace">QUIET SIGNAL</text>
      `;
      return figWrap(body, 'A bold stick figure calmly guiding a floating dot with soft wave ripples above its head', '0 0 320 210');
    },

    eyesClosed() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="96" r="64" fill="var(--fig-aura-3)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="140" cy="60" r="23" fill="var(--fig-head)"/>
          <path d="M128 60 Q133 66 138 60" stroke-width="3.6"/>
          <path d="M142 60 Q147 66 152 60" stroke-width="3.6"/>
          <path d="M133 72 Q140 77 147 72" stroke="var(--violet)" stroke-width="3.5"/>
          <path d="M140 83 L140 132"/>
          <path d="M140 100 Q116 116 112 132"/>
          <path d="M140 100 Q164 116 168 132"/>
          <path d="M140 132 L122 170"/>
          <path d="M140 132 L158 170"/>
        </g>
        <path class="fig-pulse" d="M74 39 Q86 27 98 39 T122 39 T146 39 T170 39 T194 39 T206 39" fill="none" stroke="var(--violet)" stroke-width="3.5" stroke-linecap="round"/>
      `;
      return figWrap(body, 'Stick figure resting with closed eyes and smooth rhythmic waves floating above');
    },

    eyeBlink() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="96" r="64" fill="var(--fig-aura-4)"/>
        <g stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="140" cy="62" r="23" fill="var(--fig-head)"/>
          <path d="M127 56 L137 61 L127 66" stroke="var(--coral)" stroke-width="3.8"/>
          <path d="M153 56 L143 61 L153 66" stroke="var(--coral)" stroke-width="3.8"/>
          <circle cx="140" cy="74" r="3" fill="var(--fig-ink)" stroke="none"/>
          <path d="M140 85 L140 133"/>
          <path d="M140 102 Q112 96 98 84"/>
          <path d="M140 102 Q168 96 182 84"/>
          <path d="M140 133 L122 170"/>
          <path d="M140 133 L158 170"/>
        </g>
        <path d="M112 40 L102 30 M168 40 L178 30 M140 28 L140 16" stroke="var(--coral)" stroke-width="3.6" stroke-linecap="round"/>
      `;
      return figWrap(body, 'Stick figure squeezing eyes shut in a big blink with sudden sparks around its eyes');
    },

    jawClench() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="96" r="64" fill="var(--fig-aura-1)"/>
        <g stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="140" cy="62" r="23" fill="var(--fig-head)"/>
          <line x1="128" y1="53" x2="137" y2="57" stroke-width="3.8"/>
          <line x1="152" y1="53" x2="143" y2="57" stroke-width="3.8"/>
          <circle cx="133" cy="61" r="2.8" fill="var(--fig-ink)" stroke="none"/>
          <circle cx="147" cy="61" r="2.8" fill="var(--fig-ink)" stroke="none"/>
          <path d="M128 73 L133 70 L137 74 L141 70 L145 74 L152 71" stroke="var(--coral)" stroke-width="3.4"/>
          <path d="M140 85 L140 133"/>
          <path d="M140 103 L112 115 L120 130"/>
          <path d="M140 103 L168 115 L160 130"/>
          <path d="M140 133 L122 170"/>
          <path d="M140 133 L158 170"/>
        </g>
        <path d="M84 64 L92 52 L98 72 L106 54 L112 66 M168 66 L174 54 L182 72 L188 52 L196 64" fill="none" stroke="var(--gold)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      `;
      return figWrap(body, 'Stick figure clenching its jaw with jagged muscle-noise zigzags beside its cheeks');
    },

    imaginedMove() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="104" cy="100" r="56" fill="var(--fig-aura-5)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="104" cy="64" r="22" fill="var(--fig-head)"/>
          <circle cx="98" cy="61" r="2.8" fill="var(--fig-ink)" stroke="none"/>
          <circle cx="110" cy="61" r="2.8" fill="var(--fig-ink)" stroke="none"/>
          <path d="M97 73 Q104 78 111 73" stroke="var(--accent)" stroke-width="3.4"/>
          <path d="M104 86 L104 134"/>
          <path d="M104 102 L90 130"/>
          <path d="M104 102 L118 130"/>
          <path d="M104 134 L88 170"/>
          <path d="M104 134 L120 170"/>
        </g>
        <circle cx="144" cy="58" r="4.5" fill="var(--accent)"/>
        <circle cx="158" cy="48" r="6.5" fill="var(--accent)"/>
        <rect x="172" y="20" width="84" height="62" rx="22" fill="var(--surface)" stroke="var(--accent)" stroke-width="3.2"/>
        <g stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <path d="M214 68 L214 48"/>
          <path d="M214 54 L200 40"/>
          <path d="M214 54 L228 38"/>
          <circle cx="214" cy="34" r="7" fill="var(--fig-aura-5)" stroke-width="3.5"/>
        </g>
      `;
      return figWrap(body, 'Stick figure keeping both hands still while picturing raising a hand inside a thought bubble');
    },

    focusedMath() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="122" cy="98" r="60" fill="var(--fig-aura-2)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="122" cy="62" r="22" fill="var(--fig-head)"/>
          <line x1="112" y1="54" x2="120" y2="57" stroke-width="3.4"/>
          <line x1="132" y1="54" x2="124" y2="57" stroke-width="3.4"/>
          <circle cx="116" cy="62" r="2.7" fill="var(--fig-ink)" stroke="none"/>
          <circle cx="128" cy="62" r="2.7" fill="var(--fig-ink)" stroke="none"/>
          <line x1="116" y1="73" x2="128" y2="73" stroke="var(--accent)" stroke-width="3.5"/>
          <path d="M122 84 Q127 112 120 134"/>
          <path d="M123 102 L100 116 L114 96"/>
          <path d="M123 102 L148 112 L158 98"/>
          <path d="M120 134 L104 170"/>
          <path d="M120 134 L138 170"/>
        </g>
        <rect x="174" y="34" width="76" height="44" rx="14" fill="var(--surface)" stroke="var(--accent)" stroke-width="3"/>
        <text x="212" y="62" text-anchor="middle" fill="var(--ink)" font-size="18" font-weight="800" font-family="ui-monospace, monospace">17 x 6</text>
      `;
      return figWrap(body, 'Stick figure concentrating hard on a mental math card floating nearby');
    },

    deepSleep() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="136" cy="112" r="60" fill="var(--fig-aura-2)"/>
        <g stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="88" cy="134" r="21" fill="var(--fig-head)"/>
          <path d="M80 133 Q84 138 88 133 M91 133 Q95 138 99 133" stroke-width="3.2"/>
          <path d="M109 138 Q144 134 178 144"/>
          <path d="M126 138 Q134 154 120 162"/>
          <path d="M178 144 L214 150"/>
          <path d="M178 144 L208 164"/>
        </g>
        <text class="fig-bob" x="128" y="88" fill="var(--accent)" font-size="22" font-weight="800" font-family="Georgia, serif">z</text>
        <text class="fig-bob" x="150" y="66" fill="var(--accent)" font-size="28" font-weight="800" font-family="Georgia, serif" opacity="0.8">Z</text>
        <path d="M176 92 Q202 52 228 92 T262 92" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/>
      `;
      return figWrap(body, 'Stick figure curled up in deep sleep under slow rolling delta waves');
    },

    drowsy() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="100" r="60" fill="var(--fig-aura-1)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="146" cy="70" r="22" fill="var(--fig-head)"/>
          <line x1="135" y1="67" x2="143" y2="69" stroke-width="3.6"/>
          <line x1="149" y1="69" x2="157" y2="67" stroke-width="3.6"/>
          <ellipse cx="146" cy="80" rx="5" ry="4" stroke="var(--gold)" stroke-width="3.2"/>
          <path d="M142 92 Q134 114 136 136"/>
          <path d="M138 108 L112 126"/>
          <path d="M138 108 L162 128"/>
          <path d="M136 136 L122 170"/>
          <path d="M136 136 L154 170"/>
        </g>
        <path d="M68 48 Q84 36 100 48 T132 48" fill="none" stroke="var(--gold)" stroke-width="3.6" stroke-linecap="round"/>
      `;
      return figWrap(body, 'Drowsy stick figure drooping slightly with soft drifting theta waves');
    },

    oneSwitch() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="96" cy="100" r="56" fill="var(--fig-aura-5)"/>
        <g stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="96" cy="64" r="22" fill="var(--fig-head)"/>
          <circle cx="91" cy="61" r="2.8" fill="var(--fig-ink)" stroke="none"/>
          <circle cx="103" cy="61" r="2.8" fill="var(--fig-ink)" stroke="none"/>
          <path d="M90 73 Q97 79 104 73" stroke="var(--accent)" stroke-width="3.4"/>
          <path d="M96 86 L96 134"/>
          <path d="M96 104 L82 132"/>
          <path d="M96 104 L110 132"/>
          <path d="M96 134 L82 170"/>
          <path d="M96 134 L112 170"/>
        </g>
        <rect x="154" y="42" width="96" height="92" rx="14" fill="var(--surface)" stroke="var(--rule-strong)" stroke-width="3"/>
        <rect x="164" y="54" width="76" height="28" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.5"/>
        <text x="202" y="73" text-anchor="middle" fill="var(--accent)" font-size="13" font-weight="800" font-family="ui-sans-serif, sans-serif">YES</text>
        <rect x="164" y="92" width="76" height="28" rx="8" fill="var(--surface-soft)" stroke="var(--rule)" stroke-width="2"/>
        <text x="202" y="111" text-anchor="middle" fill="var(--muted)" font-size="13" font-weight="700" font-family="ui-sans-serif, sans-serif">WATER</text>
        <path d="M122 66 L148 66" stroke="var(--berry)" stroke-width="3" stroke-dasharray="4 4" stroke-linecap="round"/>
      `;
      return figWrap(body, 'Stick figure selecting a highlighted word tile on a communication board without moving its hands');
    },

    twoCues() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="98" r="64" fill="var(--fig-aura-2)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="140" cy="64" r="22" fill="var(--fig-head)"/>
          <path d="M130 61 Q134 56 138 61 M143 61 Q147 56 151 61" stroke-width="3.4"/>
          <path d="M131 73 Q140 81 149 73" stroke="var(--accent)" stroke-width="3.6"/>
          <path d="M140 86 L140 134"/>
          <path d="M140 104 L108 94"/>
          <path d="M140 104 L172 94"/>
          <path d="M140 134 L122 170"/>
          <path d="M140 134 L158 170"/>
        </g>
        <rect x="30" y="66" width="66" height="32" rx="12" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.6"/>
        <text x="63" y="86" text-anchor="middle" fill="var(--accent)" font-size="11.5" font-weight="800" font-family="ui-monospace, monospace">CUE 1</text>
        <rect x="184" y="66" width="66" height="32" rx="12" fill="var(--surface)" stroke="var(--berry)" stroke-width="2.6"/>
        <text x="217" y="86" text-anchor="middle" fill="var(--berry-ink)" font-size="11.5" font-weight="800" font-family="ui-monospace, monospace">CUE 2</text>
      `;
      return figWrap(body, 'Smiling stick figure holding up two matching signal badges, Cue 1 and Cue 2');
    },

    celebrate() {
      const body = `
        ${FLOOR}
        <circle class="fig-pulse" cx="140" cy="96" r="66" fill="var(--fig-aura-5)"/>
        <g class="fig-bob" stroke="var(--fig-ink)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="140" cy="60" r="23" fill="var(--fig-head)"/>
          <path d="M130 57 Q134 52 138 57 M143 57 Q147 52 151 57" stroke-width="3.6"/>
          <path d="M130 69 Q140 78 150 69" stroke="var(--accent)" stroke-width="3.8"/>
          <path d="M140 83 L140 132"/>
          <path d="M140 102 L106 72"/>
          <path d="M140 102 L174 72"/>
          <path d="M140 132 L120 170"/>
          <path d="M140 132 L160 170"/>
        </g>
        <text x="84" y="48" fill="var(--berry)" font-size="22" font-weight="800">*</text>
        <text x="192" y="48" fill="var(--accent)" font-size="22" font-weight="800">*</text>
      `;
      return figWrap(body, 'Cheerful stick figure raising both arms in celebration');
    }
  };

  /* Clean Editorial Synthetic Wave SVG Renderer */
  function sampleTrace(kind, seed = 1) {
    const N = 140;
    const main = [];
    const ref = [];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      const jitter = Math.sin(t * 59 + seed * 2.1) * 0.06 + Math.sin(t * 97 + seed) * 0.04;
      let y = 0;
      let r = Math.sin(t * 43 + seed) * 0.04;

      if (kind === 'alpha') {
        y = Math.sin(t * Math.PI * 18 + seed) * 0.62 + jitter;
      } else if (kind === 'blink') {
        const b1 = Math.exp(-Math.pow((t - 0.34) / 0.045, 2)) * 1.15;
        const b2 = Math.exp(-Math.pow((t - 0.72) / 0.045, 2)) * 1.02;
        y = Math.sin(t * Math.PI * 14) * 0.16 - b1 - b2 + jitter;
        r = -b1 * 0.95 - b2 * 0.9 + Math.sin(t * 25) * 0.03;
      } else if (kind === 'jaw') {
        const burst = (t > 0.32 && t < 0.72) ? Math.exp(-Math.pow((t - 0.52) / 0.16, 2)) : 0;
        const buzz = Math.sin(t * Math.PI * 76) * 0.72 + Math.sin(t * Math.PI * 112 + 1) * 0.48;
        y = Math.sin(t * Math.PI * 14) * 0.16 + burst * buzz + jitter;
        r = burst * buzz * 0.92;
      } else if (kind === 'imagery') {
        const env = (t > 0.28 && t < 0.72) ? 0.30 : 0.72;
        y = Math.sin(t * Math.PI * 22 + seed) * env + jitter;
      } else if (kind === 'delta') {
        y = Math.sin(t * Math.PI * 4.2 + seed * 0.7) * 0.85 + Math.sin(t * Math.PI * 10) * 0.12;
      } else if (kind === 'theta') {
        y = Math.sin(t * Math.PI * 10.5 + seed) * 0.62 + Math.sin(t * Math.PI * 20) * 0.18 + jitter;
      } else if (kind === 'beta') {
        y = Math.sin(t * Math.PI * 34 + seed) * 0.36 + Math.sin(t * Math.PI * 48) * 0.18 + jitter;
      } else {
        y = Math.sin(t * Math.PI * 16) * 0.4 + jitter;
      }
      main.push(y);
      ref.push(r);
    }
    return { main, ref };
  }

  function toPath(values, x0, x1, midY, ampY) {
    return values.map((v, i) => {
      const x = x0 + (i / (values.length - 1)) * (x1 - x0);
      const y = midY - v * ampY;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
  }

  const BCIWave = {
    render(kind, opts = {}) {
      const showRef = Boolean(opts.showRef);
      const refLabel = opts.refLabel || 'Body sensor (eye / jaw)';
      const mainLabel = opts.mainLabel || 'Scalp signal (synthetic)';
      const seed = opts.seed || 1;
      const aria = opts.ariaLabel || `Synthetic wave trace showing a ${kind} pattern`;
      const { main, ref } = sampleTrace(kind, seed);

      const h = showRef ? 186 : 128;
      const mainPath = toPath(main, 16, 464, 68, 34);
      const refBlock = showRef ? `
        <line x1="16" y1="118" x2="464" y2="118" stroke="var(--rule)" stroke-width="1" stroke-dasharray="4 4"/>
        <text x="16" y="133" fill="var(--coral)" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace">${refLabel}</text>
        <path d="${toPath(ref, 16, 464, 156, 22)}" fill="none" stroke="var(--fig-wave-ref)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      ` : '';

      return `<svg class="wave-svg" viewBox="0 0 480 ${h}" role="img" aria-label="${aria}" xmlns="http://www.w3.org/2000/svg">
        <line x1="16" y1="68" x2="464" y2="68" stroke="var(--fig-wave-grid)" stroke-width="1.2"/>
        <line x1="128" y1="26" x2="128" y2="110" stroke="var(--fig-wave-grid)" stroke-width="1"/>
        <line x1="240" y1="26" x2="240" y2="110" stroke="var(--fig-wave-grid)" stroke-width="1"/>
        <line x1="352" y1="26" x2="352" y2="110" stroke="var(--fig-wave-grid)" stroke-width="1"/>
        <text x="16" y="20" fill="var(--muted)" font-size="10.5" font-weight="700" font-family="ui-monospace, monospace">${mainLabel}</text>
        <text x="464" y="20" text-anchor="end" fill="var(--muted)" font-size="10" font-family="ui-monospace, monospace">2 seconds</text>
        <path d="${mainPath}" fill="none" stroke="var(--fig-wave-main)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        ${refBlock}
      </svg>`;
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

  window.BCILab = { isSimple, announce, toggleTheme, toggleMode };
  window.BCIFigures = BCIFigures;
  window.BCIWave = BCIWave;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

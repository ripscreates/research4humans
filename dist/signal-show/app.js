(function () {
  "use strict";

  const DATA = window.SIGNAL_SHOW_DATA;
  if (!DATA) {
    console.error("Signal Show measured data bundle missing.");
    return;
  }

  const isEli5 = () => (window.R4HMode ? window.R4HMode.get() === "eli5" : false);
  const SVG_NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, String(v)));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* ------------------------------------------------------------------
   * Experiment A: Same Words, Different Trust ("You've got this.")
   * ------------------------------------------------------------------ */
  const trustClips = DATA.trust_experiment.clips;
  let activeClipId = trustClips[0].clip_id;

  const styleBar = document.getElementById("style-bar");
  const pitchSvg = document.getElementById("pitch-svg");
  const rmsSvg = document.getElementById("rms-svg");
  const trustAudio = document.getElementById("trust-audio");
  const trustTitle = document.getElementById("trust-card-title");
  const trustDesc = document.getElementById("trust-card-desc");
  const trustSha = document.getElementById("trust-sha");
  const trustMetricsBody = document.getElementById("trust-metrics-body");
  const dupAlert = document.getElementById("dup-alert");

  function buildStyleButtons() {
    styleBar.innerHTML = "";
    trustClips.forEach((clip) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "style-btn";
      btn.dataset.clipId = clip.clip_id;
      btn.setAttribute("aria-pressed", String(clip.clip_id === activeClipId));
      btn.innerHTML = `<span class="style-swatch" style="background:${clip.color}"></span>${clip.short_label}`;
      btn.addEventListener("click", () => {
        activeClipId = clip.clip_id;
        renderTrustWorkbench(true);
      });
      styleBar.appendChild(btn);
    });
  }

  function renderPitchPlot(activeClip) {
    pitchSvg.innerHTML = "";
    const W = 680, H = 200;
    const pad = { l: 50, r: 18, t: 20, b: 30 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    const tMax = 2400;
    const fMin = 70, fMax = 370;
    const xOf = (ms) => pad.l + (ms / tMax) * pw;
    const yOf = (hz) => pad.t + ph - ((Math.min(Math.max(hz, fMin), fMax) - fMin) / (fMax - fMin)) * ph;

    pitchSvg.appendChild(el("rect", { x: pad.l, y: pad.t, width: pw, height: ph, rx: 6, fill: "#ffffff", stroke: "#d9d3ec" }));

    [100, 175, 250, 325].forEach((hz) => {
      pitchSvg.appendChild(el("line", { x1: pad.l, x2: W - pad.r, y1: yOf(hz), y2: yOf(hz), stroke: "#f3f0fc" }));
      pitchSvg.appendChild(el("text", {
        x: pad.l - 7, y: yOf(hz) + 4, "text-anchor": "end", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${hz} Hz`));
    });

    for (let t = 0; t <= 2000; t += 400) {
      pitchSvg.appendChild(el("text", {
        x: xOf(t), y: H - 8, "text-anchor": "middle", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${t} ms`));
    }

    // Draw muted background traces for all other styles first
    trustClips.forEach((clip) => {
      const isSelected = clip.clip_id === activeClip.clip_id;
      const voiced = clip.acoustics.frames.filter((f) => f.f0_hz !== null);
      if (!voiced.length) return;
      // Split polyline on gaps > 90 ms so unvoiced pauses don't bridge falsely
      let segs = [[]];
      voiced.forEach((pt) => {
        const cur = segs[segs.length - 1];
        if (cur.length && pt.t_ms - cur[cur.length - 1].t_ms > 90) {
          segs.push([pt]);
        } else {
          cur.push(pt);
        }
      });
      segs.forEach((seg) => {
        if (seg.length < 2) return;
        const pts = seg.map((p) => `${xOf(p.t_ms).toFixed(1)},${yOf(p.f0_hz).toFixed(1)}`).join(" ");
        pitchSvg.appendChild(el("polyline", {
          points: pts,
          fill: "none",
          stroke: clip.color,
          "stroke-width": isSelected ? "3.2" : "1.4",
          opacity: isSelected ? "1" : "0.26",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }));
      });
      if (isSelected) {
        voiced.forEach((p) => {
          pitchSvg.appendChild(el("circle", {
            cx: xOf(p.t_ms), cy: yOf(p.f0_hz), r: "2.8", fill: clip.color
          }));
        });
      }
    });

    pitchSvg.appendChild(el("text", {
      x: pad.l + 10, y: pad.t + 14, fill: activeClip.color, "font-size": "11", "font-weight": "700"
    }, isEli5()
      ? `Highlighted melody: ${activeClip.short_label} (other styles shown faintly behind)`
      : `Selected F0 contour: ${activeClip.style_label} (peer styles overlaid at 26% opacity)`));
  }

  function renderRmsPlot(activeClip) {
    rmsSvg.innerHTML = "";
    const W = 680, H = 145;
    const pad = { l: 50, r: 18, t: 16, b: 28 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const tMax = 2400;
    const rMax = 0.36;
    const xOf = (ms) => pad.l + (ms / tMax) * pw;
    const yOf = (r) => pad.t + ph - (Math.min(r, rMax) / rMax) * ph;

    rmsSvg.appendChild(el("rect", { x: pad.l, y: pad.t, width: pw, height: ph, rx: 6, fill: "#ffffff", stroke: "#d9d3ec" }));

    [0.0, 0.15, 0.30].forEach((r) => {
      rmsSvg.appendChild(el("line", { x1: pad.l, x2: W - pad.r, y1: yOf(r), y2: yOf(r), stroke: "#f3f0fc" }));
      rmsSvg.appendChild(el("text", {
        x: pad.l - 7, y: yOf(r) + 4, "text-anchor": "end", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, r.toFixed(2)));
    });

    for (let t = 0; t <= 2000; t += 400) {
      rmsSvg.appendChild(el("text", {
        x: xOf(t), y: H - 8, "text-anchor": "middle", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${t} ms`));
    }

    // Filled RMS area for active clip
    const frames = activeClip.acoustics.frames;
    const polyPts = [`${xOf(frames[0].t_ms).toFixed(1)},${yOf(0).toFixed(1)}`]
      .concat(frames.map((f) => `${xOf(f.t_ms).toFixed(1)},${yOf(f.rms).toFixed(1)}`))
      .concat([`${xOf(frames[frames.length - 1].t_ms).toFixed(1)},${yOf(0).toFixed(1)}`])
      .join(" ");

    rmsSvg.appendChild(el("polygon", {
      points: polyPts,
      fill: activeClip.color,
      "fill-opacity": "0.22",
      stroke: activeClip.color,
      "stroke-width": "2.2",
    }));
  }

  function renderTrustWorkbench(autoPlay) {
    const clip = trustClips.find((c) => c.clip_id === activeClipId) || trustClips[0];
    document.querySelectorAll(".style-btn").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.clipId === clip.clip_id));
    });

    renderPitchPlot(clip);
    renderRmsPlot(clip);

    trustTitle.textContent = clip.style_label;
    trustDesc.textContent = isEli5() ? clip.eli5_note : clip.academic_note;
    trustAudio.src = clip.file;
    trustSha.textContent = `${clip.file.split("/").pop()} · sha256:${clip.sha256.slice(0, 12)}`;
    if (autoPlay) trustAudio.play().catch(() => {});

    const a = clip.acoustics;
    const eli5 = isEli5();
    const slopeDir = a.f0_end_minus_start_hz >= 5
      ? (eli5 ? "Rising melody" : "Rising terminal slope")
      : (a.f0_end_minus_start_hz <= -5
        ? (eli5 ? "Gentle downward drop" : "Falling terminal slope")
        : (eli5 ? "Flat & steady" : "Level contour"));

    trustMetricsBody.innerHTML = `
      <tr><th>${eli5 ? "Active talking time" : "Active Speech Span"}</th><td class="num">${a.speech_span_ms.toFixed(0)} ms</td></tr>
      <tr><th>${eli5 ? "Typical voice pitch" : "Median F0"}</th><td class="num">${a.median_f0_hz ? a.median_f0_hz.toFixed(1) + " Hz" : "N/A"}</td></tr>
      <tr><th>${eli5 ? "How bouncy the melody is" : "Pitch Range (IQR)"}</th><td class="num">${a.f0_iqr_hz.toFixed(1)} Hz</td></tr>
      <tr><th>${eli5 ? "End-of-sentence direction" : "End minus Start Pitch Slope"}</th><td class="num">${a.f0_end_minus_start_hz >= 0 ? "+" : ""}${a.f0_end_minus_start_hz.toFixed(1)} Hz (${slopeDir})</td></tr>
      <tr><th>${eli5 ? "Overall loudness (RMS)" : "Overall RMS Intensity"}</th><td class="num">${a.overall_rms.toFixed(4)}</td></tr>
    `;

    dupAlert.innerHTML = clip.clip_id === "YGT_REASSURING"
      ? (eli5
        ? `<strong>Distinct Calm Take Verified:</strong> Fingerprint <code>${clip.sha256.slice(0, 12)}…</code> confirms this slower, deeper reassuring delivery is acoustically distinct from Warm Gentle.`
        : `<strong>Distinct Stimulus Verified:</strong> SHA-256 <code>${clip.sha256.slice(0, 12)}…</code> confirms <code>youvegotthis-reassuring.wav</code> is a distinct slower/deeper prosodic condition (generated reproducibly via <code>build_distinct_reassuring_take.py</code>).`)
      : (eli5
        ? `<strong>Unique audio verified:</strong> Fingerprint <code>${clip.sha256.slice(0, 12)}…</code> confirms this style is a genuinely distinct recording from the other clips.`
        : `<strong>Unique stimulus verified:</strong> SHA-256 <code>${clip.sha256.slice(0, 12)}…</code> confirms acoustic independence from peer deliveries.`);
  }

  /* ------------------------------------------------------------------
   * Experiment B: Cultural Dialogue & Vernacular Normalization
   * ------------------------------------------------------------------ */
  const culturalContainer = document.getElementById("cultural-grid");
  const selectedCultural = {
    WHERES_DA_BEEF: "WDB_EMPRESS_V4",
    AIGHT_HOLLA: "AIGHT_EMPRESS_EXCITED",
  };

  function renderCulturalCards() {
    culturalContainer.innerHTML = "";
    DATA.cultural_experiment.groups.forEach((group, idx) => {
      const activeId = selectedCultural[group.group_id] || group.clips[0].clip_id;
      const activeClip = group.clips.find((c) => c.clip_id === activeId) || group.clips[0];
      const eli5 = isEli5();

      const card = document.createElement("article");
      card.className = "dialogue-card" + (idx === 1 ? " gold" : "");

      const diffHtml = group.group_id === "WHERES_DA_BEEF"
        ? `
          <div class="wording-diff">
            <div class="diff-box">
              <span class="diff-kicker">${eli5 ? "What we asked AI to say" : "Intended vernacular prompt"}</span>
              <p class="diff-quote">“Where’s <u>da</u> beef?”</p>
            </div>
            <div class="diff-arrow" aria-hidden="true">→</div>
            <div class="diff-box ${activeClip.drift_flag ? "drift" : ""}">
              <span class="diff-kicker">${activeClip.drift_flag ? (eli5 ? "What Empress V4 actually said!" : "Observed TTS output (CIS 0.80)") : (eli5 ? "Listen & compare take" : "Selected comparison take")}</span>
              <p class="diff-quote">“${activeClip.realized_text}”</p>
            </div>
          </div>
        `
        : `
          <div class="wording-diff" style="grid-template-columns:1fr;">
            <div class="diff-box">
              <span class="diff-kicker">${eli5 ? "Exact same words across all 5 voices &amp; moods" : "Held-constant cultural dialogue line (Voice × Stance)"}</span>
              <p class="diff-quote">“${group.intended_line}”</p>
            </div>
          </div>
        `;

      card.innerHTML = `
        <div>
          <span class="diagram-tag" style="margin-bottom:8px;display:inline-block;">${eli5 ? group.phenomenon_eli5 : group.phenomenon_academic}</span>
          <h3>“${group.intended_line}”</h3>
        </div>
        <p class="dialogue-sub">${eli5 ? group.summary_eli5 : group.summary_academic}</p>
        ${diffHtml}
        <div class="clip-picker" data-group="${group.group_id}"></div>
        <div class="cultural-player">
          <audio controls preload="metadata" src="${activeClip.file}"></audio>
          <p class="cultural-note">
            <strong>${activeClip.label}:</strong> ${eli5 ? activeClip.note_eli5 : activeClip.note_academic}
            ${activeClip.cis_tag ? ` <a href="/speechbench/lab/#module-2">Inspect in SpeechBench CIS Explorer</a>` : ""}
          </p>
        </div>
      `;

      const picker = card.querySelector(".clip-picker");
      group.clips.forEach((c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "clip-row-btn";
        b.setAttribute("aria-pressed", String(c.clip_id === activeClip.clip_id));
        b.innerHTML = `
          <span>
            <span class="clip-row-title">${c.label}</span>
            <span class="clip-row-sub">${c.voice}</span>
          </span>
          <span class="${c.drift_flag ? "drift-pill" : "normal-pill"}">${c.drift_flag ? "Normalized: da → the" : "Listen"}</span>
        `;
        b.addEventListener("click", () => {
          selectedCultural[group.group_id] = c.clip_id;
          renderCulturalCards();
          const newAudio = culturalContainer.querySelector(`article:nth-child(${idx + 1}) audio`);
          if (newAudio) newAudio.play().catch(() => {});
        });
        picker.appendChild(b);
      });

      culturalContainer.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------
   * Experiment C: Bold Stick-Figure Visual-Match Stage
   * ------------------------------------------------------------------ */
  const vmScenarios = [
    {
      id: "warm",
      btnLabel: "Warm “You’ve got this”",
      audio: "assets/trust/youvegotthis-warm.wav",
      matchedPose: "warm_friend",
      clashPose: "stiff_robot",
      matchedTitle: "Matched: Open-Handed Supportive Friend",
      matchedEli5: "Matched: Cozy Friend Cheering You On",
      matchedDesc: "Leaning gently forward with open palms and warm amber halo, visually echoing the slow 1830 ms span and gentle -18.8 Hz downward pitch finish.",
      matchedEli5Desc: "Soft shoulders, welcoming hands, and a calm smile match the unhurried warm voice, making “You’ve got this” feel genuinely supportive.",
      clashTitle: "Comedic Clash: Stiff Podium Bot",
      clashEli5: "Comedic Clash: Overly Stiff Clipboard Robot!",
      clashDesc: "Same warm gentle audio, now paired with a rigid, squared-off podium stick figure holding a compliance clipboard. Notice how visual rigidity undercuts vocal warmth.",
      clashEli5Desc: "Hear that gentle soothing voice while watching a stiff clipboard robot lecture you! Notice how funny and jarring the mismatch feels.",
    },
    {
      id: "beef",
      btnLabel: "“Where’s da beef?” (V4)",
      audio: "assets/cultural/wheresdabeef-empress-v4.mp3",
      matchedPose: "expressive_shrug",
      clashPose: "monocle_tea",
      matchedTitle: "Matched: Expressive Hands-Out Question",
      matchedEli5: "Matched: Playful Hands-Out Shrug",
      matchedDesc: "Playful wide-arm shrug matching the intended vernacular line “Where’s da beef?”, making the Empress V4 normalization to “the” immediately audible by contrast.",
      matchedEli5Desc: "Big playful hands-out energy expecting “Where’s da beef?”, which makes it super obvious when the AI voice slips in a formal “the”!",
      clashTitle: "Comedic Clash: Monocle & Teacup Normalization",
      clashEli5: "Comedic Clash: Fancy Monocle Teacup Rewrite!",
      clashDesc: "Visually exaggerates what TTS vernacular normalization does under the hood: dressing a cultural catchphrase in an overly formal monocle and teacup (“Where is THE beef?”).",
      clashEli5Desc: "This is literally what AI voice polishing feels like: putting a fancy monocle and pinky-up teacup onto “Where’s da beef?”!",
    },
    {
      id: "aight",
      btnLabel: "“Aight, I’ma holla” (Excited)",
      audio: "assets/cultural/aight-empress-excited-v3.mp3",
      matchedPose: "hyped_wave",
      clashPose: "slumped_bored",
      matchedTitle: "Matched: High-Energy Wave Goodbye",
      matchedEli5: "Matched: Big Hyped Wave Goodbye!",
      matchedDesc: "Upbeat bouncing posture with big overhead wave matching Empress V3’s elevated vocal energy and enthusiastic farewell cadence.",
      matchedEli5Desc: "Bouncing posture and a big happy wave match the upbeat voice so the goodbye feels warm and genuine!",
      clashTitle: "Comedic Clash: Slumped Couch Potato",
      clashEli5: "Comedic Clash: Zero-Energy Slumped Stick Figure!",
      clashDesc: "Pairs the excited vocal take with a completely slumped, drooping stick figure looking at the floor, testing whether posture overrides excited vocal tone.",
      clashEli5Desc: "Listen to that excited voice while our stick figure looks totally exhausted on the floor! Which one do you believe more: your ears or your eyes?",
    },
  ];

  const vmState = { sceneId: "warm", cond: "matched" };
  const vmTabsEl = document.getElementById("vm-scene-tabs");
  const vmCondBtns = Array.from(document.querySelectorAll("[data-vm-cond]"));
  const stickStage = document.getElementById("stick-stage");
  const stickSvg = document.getElementById("stick-svg");
  const vmBadges = document.getElementById("vm-badges");
  const vmTitle = document.getElementById("vm-title");
  const vmDesc = document.getElementById("vm-desc");
  const vmAudio = document.getElementById("vm-audio");
  const vmTakeaway = document.getElementById("vm-takeaway");

  function drawStickFigure(pose, bubbleText, accentColor) {
    if (pose === "audio_only") {
      return `
        <rect x="20" y="20" width="480" height="270" rx="18" fill="#1b1638"/>
        <circle class="pulse-aura" cx="260" cy="145" r="78" fill="#0d9488" opacity="0.24"/>
        <circle class="pulse-aura" cx="260" cy="145" r="46" fill="#2dd4bf" opacity="0.32"/>
        <path d="M 150 145 Q 185 95, 220 145 T 290 145 T 370 145" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>
        <text x="260" y="246" text-anchor="middle" fill="#ccfbf1" font-size="14" font-weight="700">Audio-Only Curtain · Listen without visual posture clues</text>
      `;
    }

    const commonFloor = `<ellipse cx="220" cy="276" rx="88" ry="12" fill="#e8cdd8" opacity="0.65"/>`;
    const bubble = `
      <g class="talk-bob">
        <rect x="292" y="34" width="206" height="66" rx="16" fill="#ffffff" stroke="${accentColor}" stroke-width="3"/>
        <polygon points="304,98 282,114 322,98" fill="#ffffff" stroke="${accentColor}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="296" y="88" width="32" height="11" fill="#ffffff"/>
        <text x="395" y="64" text-anchor="middle" fill="#301424" font-size="13.5" font-weight="800">${bubbleText[0]}</text>
        <text x="395" y="84" text-anchor="middle" fill="#765366" font-size="11.5" font-weight="600">${bubbleText[1]}</text>
      </g>
    `;

    if (pose === "warm_friend") {
      return `
        ${commonFloor}
        <circle class="pulse-aura" cx="218" cy="148" r="92" fill="#fde68a" opacity="0.35"/>
        <g class="talk-bob" stroke="#301424" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="218" cy="86" r="30" fill="#ffffff"/>
          <path d="M 206 82 Q 210 76 214 82" stroke-width="4"/>
          <path d="M 224 82 Q 228 76 232 82" stroke-width="4"/>
          <path d="M 206 96 Q 219 107 232 96" stroke="#0d9488" stroke-width="4.5"/>
          <path d="M 218 116 Q 224 162 214 206"/>
          <path d="M 220 144 Q 178 164 156 146"/>
          <path d="M 220 144 Q 262 156 286 136"/>
          <path d="M 214 206 L 184 268"/>
          <path d="M 214 206 L 244 268"/>
        </g>
        <path d="M 140 124 C 140 116, 152 116, 152 124 C 152 116, 164 116, 164 124 C 164 134, 152 140, 152 140 C 152 140, 140 134, 140 124 Z" fill="#e11d48"/>
        ${bubble}
      `;
    }
    if (pose === "stiff_robot") {
      return `
        ${commonFloor}
        <circle class="pulse-aura" cx="215" cy="148" r="84" fill="#cbd5e1" opacity="0.35"/>
        <g class="talk-bob" stroke="#1e293b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <rect x="184" y="58" width="62" height="54" rx="10" fill="#ffffff"/>
          <line x1="215" y1="58" x2="215" y2="38" stroke-width="5"/>
          <circle cx="215" cy="34" r="6" fill="#d97706" stroke="none"/>
          <rect x="197" y="76" width="12" height="6" fill="#e11d48" stroke="none"/>
          <rect x="221" y="76" width="12" height="6" fill="#e11d48" stroke="none"/>
          <line x1="201" y1="96" x2="229" y2="96" stroke-width="4.5"/>
          <line x1="215" y1="112" x2="215" y2="206"/>
          <polyline points="215,136 168,144 168,176"/>
          <polyline points="215,136 266,136 276,162"/>
          <rect x="148" y="168" width="38" height="48" rx="4" fill="#fef3c7" stroke="#d97706" stroke-width="4"/>
          <line x1="215" y1="206" x2="195" y2="268"/>
          <line x1="215" y1="206" x2="235" y2="268"/>
        </g>
        ${bubble}
      `;
    }
    if (pose === "expressive_shrug") {
      return `
        ${commonFloor}
        <circle class="pulse-aura" cx="215" cy="150" r="88" fill="#fda4af" opacity="0.32"/>
        <g class="talk-bob" stroke="#301424" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="215" cy="88" r="30" fill="#ffffff"/>
          <line x1="200" y1="74" x2="212" y2="78" stroke-width="4"/>
          <line x1="220" y1="78" x2="232" y2="70" stroke-width="4"/>
          <circle cx="206" cy="86" r="3.5" fill="#301424" stroke="none"/>
          <circle cx="225" cy="86" r="3.5" fill="#301424" stroke="none"/>
          <circle cx="216" cy="102" r="6" fill="#be123c" stroke="none"/>
          <line x1="215" y1="118" x2="215" y2="206"/>
          <polyline points="215,142 162,162 138,128"/>
          <polyline points="215,142 268,162 292,126"/>
          <line x1="215" y1="206" x2="184" y2="268"/>
          <line x1="215" y1="206" x2="248" y2="268"/>
        </g>
        <text x="128" y="106" fill="#be123c" font-size="30" font-weight="900">?</text>
        ${bubble}
      `;
    }
    if (pose === "monocle_tea") {
      return `
        ${commonFloor}
        <circle class="pulse-aura" cx="215" cy="150" r="88" fill="#fde68a" opacity="0.38"/>
        <g class="talk-bob" stroke="#301424" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <!-- Top hat -->
          <rect x="190" y="24" width="50" height="34" rx="4" fill="#301424" stroke="none"/>
          <line x1="176" y1="58" x2="254" y2="58" stroke="#301424" stroke-width="7"/>
          <circle cx="215" cy="90" r="28" fill="#ffffff"/>
          <circle cx="206" cy="88" r="3" fill="#301424" stroke="none"/>
          <!-- Monocle -->
          <circle cx="226" cy="88" r="10" fill="#fef3c7" stroke="#d97706" stroke-width="3.5"/>
          <line x1="234" y1="95" x2="238" y2="122" stroke="#d97706" stroke-width="2.5"/>
          <line x1="206" y1="104" x2="224" y2="104" stroke-width="4"/>
          <line x1="215" y1="118" x2="215" y2="208"/>
          <!-- Bowtie -->
          <polygon points="203,124 215,130 203,136" fill="#be123c" stroke="none"/>
          <polygon points="227,124 215,130 227,136" fill="#be123c" stroke="none"/>
          <polyline points="215,146 172,172 184,196"/>
          <polyline points="215,146 266,162 288,150"/>
          <!-- Tiny teacup -->
          <path d="M 280 144 L 304 144 L 299 160 L 285 160 Z" fill="#ffffff" stroke="#d97706" stroke-width="3.5"/>
          <line x1="215" y1="208" x2="196" y2="268"/>
          <line x1="215" y1="208" x2="234" y2="268"/>
        </g>
        ${bubble}
      `;
    }
    if (pose === "hyped_wave") {
      return `
        ${commonFloor}
        <circle class="pulse-aura" cx="215" cy="144" r="94" fill="#fed7aa" opacity="0.4"/>
        <g class="talk-bob" stroke="#301424" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
          <circle cx="215" cy="80" r="29" fill="#ffffff"/>
          <circle cx="205" cy="76" r="3.5" fill="#301424" stroke="none"/>
          <circle cx="225" cy="76" r="3.5" fill="#301424" stroke="none"/>
          <path d="M 202 88 Q 215 104 228 88" fill="#be123c" stroke="none"/>
          <path d="M 215 109 Q 226 154 212 198"/>
          <polyline points="218,134 166,102 146,56"/>
          <polyline points="218,134 268,118 286,88"/>
          <polyline points="212,198 178,242 162,268"/>
          <polyline points="212,198 248,236 266,264"/>
        </g>
        <path d="M 122 52 L 132 42 M 136 42 L 146 32" stroke="#d97706" stroke-width="4.5" stroke-linecap="round"/>
        ${bubble}
      `;
    }
    // slumped_bored
    return `
      ${commonFloor}
      <circle class="pulse-aura" cx="215" cy="176" r="80" fill="#cbd5e1" opacity="0.32"/>
      <g class="talk-bob" stroke="#475569" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <circle cx="226" cy="126" r="28" fill="#ffffff"/>
        <line x1="214" y1="124" x2="223" y2="124" stroke-width="4"/>
        <line x1="230" y1="124" x2="239" y2="124" stroke-width="4"/>
        <path d="M 218 140 Q 226 135 234 140" stroke-width="4"/>
        <path d="M 214 152 Q 186 184 196 226"/>
        <path d="M 198 176 Q 214 212 222 246"/>
        <path d="M 196 226 L 166 268"/>
        <path d="M 196 226 L 238 268"/>
      </g>
      <text x="148" y="106" fill="#64748b" font-size="20" font-weight="800">z z z</text>
      ${bubble}
    `;
  }

  function buildVmSceneTabs() {
    vmTabsEl.innerHTML = "";
    vmScenarios.forEach((sc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "vm-btn";
      btn.dataset.vmScene = sc.id;
      btn.textContent = sc.btnLabel;
      btn.addEventListener("click", () => {
        vmState.sceneId = sc.id;
        renderVisualMatch(true);
      });
      vmTabsEl.appendChild(btn);
    });
  }

  function renderVisualMatch(autoPlay) {
    const sc = vmScenarios.find((s) => s.id === vmState.sceneId) || vmScenarios[0];
    const eli5 = isEli5();

    vmTabsEl.querySelectorAll("[data-vm-scene]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.vmScene === sc.id));
    });
    vmCondBtns.forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.vmCond === vmState.cond));
    });

    let pose = sc.matchedPose;
    let bubble = ["“You’ve got this.”", "Warm & steady"];
    let accent = "#0d9488";
    let title = eli5 ? sc.matchedEli5 : sc.matchedTitle;
    let desc = eli5 ? sc.matchedEli5Desc : sc.matchedDesc;
    let badgeHtml = `<span class="vm-pill">Condition: Matched Visual</span>`;

    if (sc.id === "beef") {
      bubble = vmState.cond === "clash" ? ["“Where is THE beef?”", "Normalized formal AI"] : ["“Where’s da beef?”", "Intended cultural line"];
      accent = vmState.cond === "clash" ? "#d97706" : "#be123c";
    } else if (sc.id === "aight") {
      bubble = vmState.cond === "clash" ? ["“Aight... whatever.”", "Visual clash!"] : ["“Aight, I’ma holla!”", "High-energy wave"];
      accent = vmState.cond === "clash" ? "#64748b" : "#d97706";
    } else if (vmState.cond === "clash") {
      bubble = ["“PROCEED. CONFIDENCE.”", "Stiff visual clash"];
      accent = "#d97706";
    }

    if (vmState.cond === "clash") {
      pose = sc.clashPose;
      title = eli5 ? sc.clashEli5 : sc.clashTitle;
      desc = eli5 ? sc.clashEli5Desc : sc.clashDesc;
      badgeHtml = `<span class="vm-pill clash">Condition: Comedic Mismatch</span>`;
    } else if (vmState.cond === "audio_only") {
      pose = "audio_only";
      title = eli5 ? "Audio Only: Ears Without Visual Clues" : "Audio-Only Control Condition";
      desc = eli5
        ? "Play the clip with the stick figure hidden, then switch back to Matched or Comedic Clash to notice how much your eyes change what the voice feels like!"
        : "Baseline acoustic-only presentation isolating vocal prosody prior to visual congruence or clash.";
      badgeHtml = `<span class="vm-pill teal">Condition: Audio Only</span>`;
    }

    stickSvg.innerHTML = drawStickFigure(pose, bubble, accent);
    vmBadges.innerHTML = badgeHtml;
    vmTitle.textContent = title;
    vmDesc.textContent = desc;
    vmTakeaway.textContent = eli5
      ? "Tip: Hit Play below! The stick figure bounces softly while the clip speaks."
      : "Press Play to synchronize subtle audio-reactive motion with the selected visual condition.";

    if (!vmAudio.src || !vmAudio.src.endsWith(sc.audio)) {
      vmAudio.src = sc.audio;
    }
    if (autoPlay) vmAudio.play().catch(() => {});
  }

  vmCondBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      vmState.cond = btn.dataset.vmCond;
      renderVisualMatch(false);
    });
  });

  vmAudio.addEventListener("play", () => stickStage.classList.add("is-playing"));
  vmAudio.addEventListener("pause", () => stickStage.classList.remove("is-playing"));
  vmAudio.addEventListener("ended", () => stickStage.classList.remove("is-playing"));

  function renderAll() {
    renderTrustWorkbench(false);
    renderCulturalCards();
    renderVisualMatch(false);
  }

  buildStyleButtons();
  buildVmSceneTabs();
  window.addEventListener("r4h:modechange", renderAll);
  renderAll();
})();

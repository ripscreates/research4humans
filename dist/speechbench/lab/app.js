(function () {
  "use strict";

  const GANONG = window.SPEECHBENCH_GANONG_DATA;
  const ASR = window.SPEECHBENCH_ASR_DATA;

  if (!GANONG || !ASR) {
    console.error("SpeechBench data bundles missing.");
    return;
  }

  const isEli5 = () => (window.R4HMode ? window.R4HMode.get() === "eli5" : false);

  /* ------------------------------------------------------------------
   * Module Tab Switching
   * ------------------------------------------------------------------ */
  const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      const target = document.getElementById(btn.dataset.target);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  /* ------------------------------------------------------------------
   * MODULE 1: Ganong VOT Acoustic & ASR Divergence Workbench
   * ------------------------------------------------------------------ */
  const state = {
    vot: 35,
    activeContext: "ASH",
    overlayBoth: true,
    theory: "merge",
  };

  const stimByKey = new Map();
  GANONG.stimuli.forEach((s) => {
    stimByKey.set(`${s.context_code}_${s.vot_ms_nominal}`, s);
  });

  const votButtons = Array.from(document.querySelectorAll(".vot-btn"));
  const overlayBtn = document.getElementById("toggle-overlay");
  const playAshBtn = document.getElementById("play-ash-btn");
  const playAskBtn = document.getElementById("play-ask-btn");
  const audioEl = document.getElementById("ganong-audio");
  const audioStatus = document.getElementById("audio-status");
  const audioFileTag = document.getElementById("audio-file-tag");
  const waveformSvg = document.getElementById("waveform-svg");
  const featureSvg = document.getElementById("feature-svg");
  const metricsBody = document.getElementById("vot-metrics-body");
  const asrCallout = document.getElementById("asr-callout");

  const SVG_NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, String(v)));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderWaveformPlot(ashStim, askStim) {
    waveformSvg.innerHTML = "";
    const W = 680, H = 210;
    const pad = { l: 48, r: 18, t: 22, b: 30 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const tMin = GANONG.window_ms.start;
    const tMax = GANONG.window_ms.end;
    const xOf = (ms) => pad.l + ((ms - tMin) / (tMax - tMin)) * pw;
    const yOf = (amp) => pad.t + ph / 2 - (amp / 0.95) * (ph / 2);

    const relMs = ashStim.markers_ms.release_onset_ms;
    const aspMs = ashStim.markers_ms.aspiration_onset_ms;
    const voiMs = ashStim.markers_ms.voiced_suffix_onset_ms;

    waveformSvg.appendChild(el("rect", { x: pad.l, y: pad.t, width: pw, height: ph, rx: 6, fill: "#ffffff", stroke: "#d9d3ec" }));
    waveformSvg.appendChild(el("rect", {
      x: xOf(relMs), y: pad.t, width: Math.max(3, xOf(aspMs) - xOf(relMs)), height: ph,
      fill: "#1b1638", opacity: "0.22"
    }));
    waveformSvg.appendChild(el("rect", {
      x: xOf(aspMs), y: pad.t, width: Math.max(1, xOf(voiMs) - xOf(aspMs)), height: ph,
      fill: "#fde68a", opacity: "0.68"
    }));

    [-0.5, 0, 0.5].forEach((amp) => {
      waveformSvg.appendChild(el("line", {
        x1: pad.l, x2: W - pad.r, y1: yOf(amp), y2: yOf(amp),
        stroke: amp === 0 ? "#a78bfa" : "#ede9fe", "stroke-dasharray": amp === 0 ? "" : "3,3"
      }));
      waveformSvg.appendChild(el("text", {
        x: pad.l - 7, y: yOf(amp) + 4, "text-anchor": "end", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, amp.toFixed(1)));
    });

    for (let t = 100; t <= 450; t += 50) {
      const x = xOf(t);
      waveformSvg.appendChild(el("line", { x1: x, x2: x, y1: pad.t, y2: pad.t + ph, stroke: "#f5f3ff" }));
      waveformSvg.appendChild(el("text", {
        x, y: H - 8, "text-anchor": "middle", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${t} ms`));
    }

    function drawEnvelope(stim, strokeColor, fillColor, opacity) {
      const bins = stim.waveform_bins;
      const topPts = bins.map(([t, , mx]) => `${xOf(t).toFixed(1)},${yOf(mx).toFixed(1)}`);
      const botPts = bins.slice().reverse().map(([t, mn]) => `${xOf(t).toFixed(1)},${yOf(mn).toFixed(1)}`);
      waveformSvg.appendChild(el("polygon", {
        points: topPts.concat(botPts).join(" "),
        fill: fillColor,
        "fill-opacity": opacity,
        stroke: strokeColor,
        "stroke-width": "1.3",
      }));
    }

    if (state.overlayBoth) {
      if (state.activeContext === "ASH") {
        drawEnvelope(askStim, "#d97706", "#f59e0b", "0.26");
        drawEnvelope(ashStim, "#2563eb", "#3b82f6", "0.36");
      } else {
        drawEnvelope(ashStim, "#2563eb", "#3b82f6", "0.24");
        drawEnvelope(askStim, "#d97706", "#f59e0b", "0.40");
      }
    } else if (state.activeContext === "ASH") {
      drawEnvelope(ashStim, "#2563eb", "#3b82f6", "0.40");
    } else {
      drawEnvelope(askStim, "#d97706", "#f59e0b", "0.42");
    }

    waveformSvg.appendChild(el("line", { x1: xOf(relMs), x2: xOf(relMs), y1: pad.t, y2: pad.t + ph, stroke: "#1b1638", "stroke-width": "1.3" }));
    waveformSvg.appendChild(el("line", { x1: xOf(voiMs), x2: xOf(voiMs), y1: pad.t, y2: pad.t + ph, stroke: "#e11d48", "stroke-width": "1.7", "stroke-dasharray": "4,2" }));

    waveformSvg.appendChild(el("text", {
      x: xOf(relMs) + 4, y: pad.t - 6, fill: "#1b1638", "font-size": "10.5", "font-weight": "700"
    }, isEli5() ? "Pop! (100 ms)" : "Release (100 ms)"));
    waveformSvg.appendChild(el("text", {
      x: Math.min(xOf(voiMs) + 5, W - 170), y: pad.t + 14, fill: "#e11d48", "font-size": "10.5", "font-weight": "700"
    }, isEli5()
      ? `Voice starts (${voiMs.toFixed(0)} ms · ${ashStim.vot_ms_nominal} ms puff)`
      : `Voicing onset (${voiMs.toFixed(0)} ms · VOT ${ashStim.vot_ms_nominal} ms)`));
  }

  function renderFeaturePlot(ashStim, askStim) {
    featureSvg.innerHTML = "";
    const W = 680, H = 165;
    const pad = { l: 48, r: 18, t: 18, b: 28 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const tMin = GANONG.window_ms.start;
    const tMax = GANONG.window_ms.end;
    const xOf = (ms) => pad.l + ((ms - tMin) / (tMax - tMin)) * pw;
    const yZcr = (khz) => pad.t + ph - (Math.min(khz, 6.0) / 6.0) * ph;

    const relMs = ashStim.markers_ms.release_onset_ms;
    const voiMs = ashStim.markers_ms.voiced_suffix_onset_ms;

    featureSvg.appendChild(el("rect", { x: pad.l, y: pad.t, width: pw, height: ph, rx: 6, fill: "#ffffff", stroke: "#d9d3ec" }));
    featureSvg.appendChild(el("rect", {
      x: xOf(relMs), y: pad.t, width: Math.max(2, xOf(voiMs) - xOf(relMs)), height: ph,
      fill: "#fde68a", opacity: "0.62"
    }));

    [0, 2, 4, 6].forEach((khz) => {
      featureSvg.appendChild(el("line", { x1: pad.l, x2: W - pad.r, y1: yZcr(khz), y2: yZcr(khz), stroke: "#ede9fe" }));
      featureSvg.appendChild(el("text", {
        x: pad.l - 7, y: yZcr(khz) + 4, "text-anchor": "end", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${khz} kHz`));
    });

    for (let t = 100; t <= 450; t += 50) {
      featureSvg.appendChild(el("text", {
        x: xOf(t), y: H - 8, "text-anchor": "middle", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${t} ms`));
    }

    function drawZcr(stim, color, width, dash) {
      const pts = stim.feature_frames.map((f) => `${xOf(f.t_ms).toFixed(1)},${yZcr(f.zcr_khz).toFixed(1)}`).join(" ");
      featureSvg.appendChild(el("polyline", {
        points: pts, fill: "none", stroke: color, "stroke-width": width, "stroke-dasharray": dash || ""
      }));
    }

    if (state.overlayBoth) {
      drawZcr(ashStim, "#2563eb", "2.3", "");
      drawZcr(askStim, "#d97706", "2.0", "5,3");
    } else if (state.activeContext === "ASH") {
      drawZcr(ashStim, "#2563eb", "2.4", "");
    } else {
      drawZcr(askStim, "#d97706", "2.4", "");
    }

    featureSvg.appendChild(el("line", { x1: xOf(voiMs), x2: xOf(voiMs), y1: pad.t, y2: pad.t + ph, stroke: "#e11d48", "stroke-width": "1.5", "stroke-dasharray": "4,2" }));
    featureSvg.appendChild(el("text", {
      x: pad.l + 8, y: pad.t + 14, fill: "#5d587a", "font-size": "10.5"
    }, isEli5()
      ? "High hill (~4.4 kHz) = windy air puff · Low flat valley = smooth humming vowel"
      : "High ZCR (~4.4 kHz) = aperiodic aspiration · Low ZCR (~0.13 to 0.21 kHz) = periodic vowel voicing"));
  }

  function loadAudioForCurrent(autoPlay) {
    const stim = stimByKey.get(`${state.activeContext}_${state.vot}`);
    if (!stim) return;
    audioEl.src = stim.audio_rel_path;
    audioFileTag.textContent = `${stim.filename} · sha256:${stim.sha256.slice(0, 10)}`;
    audioStatus.textContent = isEli5()
      ? `Playing ${stim.context_suffix} with a ${stim.vot_ms_nominal} ms puff of air (${stim.d_label} vs. ${stim.t_label}). AI guessed: “${stim.asr_smoke_test.normalized_word}”.`
      : `Loaded ${stim.context_suffix} at ${stim.vot_ms_nominal} ms VOT (${stim.d_label} / ${stim.t_label}). Measured Batch 02 ASR output: “${stim.asr_smoke_test.normalized_word}”.`;
    if (autoPlay) audioEl.play().catch(() => {});
  }

  function updateGanongWorkbench(autoPlay) {
    const ashStim = stimByKey.get(`ASH_${state.vot}`);
    const askStim = stimByKey.get(`ASK_${state.vot}`);
    if (!ashStim || !askStim) return;

    votButtons.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.vot) === state.vot)));
    overlayBtn.setAttribute("aria-pressed", String(state.overlayBoth));
    playAshBtn.className = "play-pair-btn" + (state.activeContext === "ASH" ? " active-ash" : "");
    playAskBtn.className = "play-pair-btn" + (state.activeContext === "ASK" ? " active-ask" : "");

    renderWaveformPlot(ashStim, askStim);
    renderFeaturePlot(ashStim, askStim);
    loadAudioForCurrent(autoPlay);

    const am = ashStim.measured_metrics;
    const km = askStim.measured_metrics;
    const eli5 = isEli5();
    metricsBody.innerHTML = `
      <tr><th>${eli5 ? "Puff length (VOT)" : "Nominal / Measured VOT"}</th><td class="num">${ashStim.markers_ms.measured_vot_ms.toFixed(1)} ms</td><td class="num">${askStim.markers_ms.measured_vot_ms.toFixed(1)} ms</td></tr>
      <tr><th>${eli5 ? "Airy hiss speed (ZCR)" : "Aspiration ZCR (aperiodic)"}</th><td class="num">${am.aspiration_zcr_khz.toFixed(2)} kHz</td><td class="num">${km.aspiration_zcr_khz.toFixed(2)} kHz</td></tr>
      <tr><th>${eli5 ? "Smooth vowel hum (ZCR)" : "Vowel Onset ZCR (80 ms)"}</th><td class="num">${am.suffix_80ms_zcr_khz.toFixed(2)} kHz</td><td class="num">${km.suffix_80ms_zcr_khz.toFixed(2)} kHz</td></tr>
      <tr><th>${eli5 ? "Matched start loudness" : "Calibrated 80 ms Suffix RMS"}</th><td class="num">${am.suffix_80ms_rms.toFixed(5)}</td><td class="num">${km.suffix_80ms_rms.toFixed(5)}</td></tr>
      <tr><th>${eli5 ? "What the AI guessed" : "Batch 02 ASR Transcript"}</th><td class="num"><strong>${ashStim.asr_smoke_test.normalized_word}</strong></td><td class="num"><strong>${askStim.asr_smoke_test.normalized_word}</strong></td></tr>
    `;

    asrCallout.innerHTML = eli5
      ? `<strong>What the AI did at ${state.vot} ms</strong>On <code>-ash</code> it guessed <strong>“${ashStim.asr_smoke_test.normalized_word}”</strong> (stuck on the real word even when the puff got huge!). On <code>-ask</code> it guessed <strong>“${askStim.asr_smoke_test.normalized_word}”</strong> instead of “Task.”`
      : `<strong>Diagnostic finding at ${state.vot} ms VOT</strong>-ash: ${ashStim.asr_smoke_test.lexical_match_note}. -ask: ${askStim.asr_smoke_test.lexical_match_note}.`;
  }

  votButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.vot = Number(btn.dataset.vot);
      updateGanongWorkbench(false);
    });
  });

  overlayBtn.addEventListener("click", () => {
    state.overlayBoth = !state.overlayBoth;
    updateGanongWorkbench(false);
  });

  playAshBtn.addEventListener("click", () => {
    state.activeContext = "ASH";
    updateGanongWorkbench(true);
  });

  playAskBtn.addEventListener("click", () => {
    state.activeContext = "ASK";
    updateGanongWorkbench(true);
  });

  /* Psychometric vs ASR Divergence Chart */
  function renderPsychometricPlot() {
    const svg = document.getElementById("psychometric-svg");
    svg.innerHTML = "";
    const W = 540, H = 265;
    const pad = { l: 50, r: 22, t: 24, b: 42 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    const xOf = (vot) => pad.l + ((vot - 5) / 110) * pw;
    const yOf = (pct) => pad.t + ph - (pct / 100) * ph;

    svg.appendChild(el("rect", { x: pad.l, y: pad.t, width: pw, height: ph, rx: 6, fill: "#ffffff", stroke: "#d9d3ec" }));

    [0, 25, 50, 75, 100].forEach((p) => {
      svg.appendChild(el("line", {
        x1: pad.l, x2: W - pad.r, y1: yOf(p), y2: yOf(p),
        stroke: p === 50 ? "#a78bfa" : "#ede9fe", "stroke-dasharray": p === 50 ? "4,3" : ""
      }));
      svg.appendChild(el("text", {
        x: pad.l - 8, y: yOf(p) + 4, "text-anchor": "end", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${p}%`));
    });

    [10, 35, 60, 85, 110].forEach((v) => {
      svg.appendChild(el("line", { x1: xOf(v), x2: xOf(v), y1: pad.t, y2: pad.t + ph, stroke: "#f5f3ff" }));
      svg.appendChild(el("text", {
        x: xOf(v), y: H - 20, "text-anchor": "middle", fill: "#5d587a", "font-size": "10.5", "font-family": "IBM Plex Mono, monospace"
      }, `${v} ms`));
    });

    svg.appendChild(el("text", {
      x: pad.l + pw / 2, y: H - 4, "text-anchor": "middle", fill: "#1b1638", "font-size": "11", "font-weight": "700"
    }, isEli5() ? "Length of Puff of Air (ms)" : "Voice Onset Time (VOT, ms)"));

    const ref = GANONG.published_human_reference.schematic_psychometric_reference;
    const dPts = ref.map((r) => `${xOf(r.vot_ms).toFixed(1)},${yOf(r.d_word_pct_t).toFixed(1)}`).join(" ");
    const tPts = ref.map((r) => `${xOf(r.vot_ms).toFixed(1)},${yOf(r.t_word_pct_t).toFixed(1)}`).join(" ");

    svg.appendChild(el("polyline", { points: dPts, fill: "none", stroke: "#2563eb", "stroke-width": "2.2", "stroke-dasharray": "5,3" }));
    svg.appendChild(el("polyline", { points: tPts, fill: "none", stroke: "#d97706", "stroke-width": "2.2", "stroke-dasharray": "5,3" }));

    const mid = GANONG.published_human_reference.midpoint_35ms;
    svg.appendChild(el("line", {
      x1: xOf(35), x2: xOf(35), y1: yOf(mid.d_word_context_pct_t), y2: yOf(mid.t_word_context_pct_t),
      stroke: "#6d28d9", "stroke-width": "2.4"
    }));
    svg.appendChild(el("circle", { cx: xOf(35), cy: yOf(mid.d_word_context_pct_t), r: "6", fill: "#2563eb", stroke: "#fff", "stroke-width": "1.6" }));
    svg.appendChild(el("circle", { cx: xOf(35), cy: yOf(mid.t_word_context_pct_t), r: "6", fill: "#d97706", stroke: "#fff", "stroke-width": "1.6" }));

    svg.appendChild(el("text", {
      x: xOf(35) + 10, y: yOf(mid.t_word_context_pct_t) - 6, fill: "#b45309", "font-size": "10.5", "font-weight": "700"
    }, "54.4% /t/ (-ask, human ref)"));
    svg.appendChild(el("text", {
      x: xOf(35) + 10, y: yOf(mid.d_word_context_pct_t) + 12, fill: "#1d4ed8", "font-size": "10.5", "font-weight": "700"
    }, "35.8% /t/ (-ash, human ref)"));

    const asrPts = [10, 35, 60, 85, 110].map((v) => `${xOf(v).toFixed(1)},${yOf(2).toFixed(1)}`).join(" ");
    svg.appendChild(el("polyline", { points: asrPts, fill: "none", stroke: "#e11d48", "stroke-width": "2.8" }));
    [10, 35, 60, 85, 110].forEach((v) => {
      svg.appendChild(el("rect", {
        x: xOf(v) - 4.5, y: yOf(2) - 4.5, width: 9, height: 9, rx: 2, fill: "#e11d48", stroke: "#ffffff", "stroke-width": "1.2"
      }));
    });
    svg.appendChild(el("text", {
      x: xOf(60), y: yOf(10), "text-anchor": "middle", fill: "#be123c", "font-size": "10.5", "font-weight": "700"
    }, isEli5() ? "Our AI test: 0% “t” across ALL 5 clips ('Dash' / 'Desk')" : "Measured Batch 02 ASR: 0% /t/ across all steps ('Dash' / 'Desk' / 'Das')"));
  }

  /* Competing Psycholinguistic Theories Switcher (Dual Mode!) */
  const theories = {
    merge: {
      academic: {
        title: "Decision-Stage Lexical Support (Merge: Norris, McQueen, & Cutler, 2000)",
        body: "Acoustic-phonetic processing proceeds strictly bottom-up without top-down alteration of sensory representations. Lexical knowledge combines with phonetic evidence only at a post-perceptual decision node, shifting category choices near ambiguous VOTs (e.g., 35 ms) while leaving clear acoustic poles (110 ms) intact.",
        contrast: "Contrast with Batch 02 ASR: Unlike Merge, the ASR decoder did not let clear 110 ms VOT aspiration override lexical priors on '-ash', remaining locked to 'Dash'."
      },
      eli5: {
        title: "Idea 1: Merge, where your ears and dictionary vote together at the end",
        body: "First, your ears listen carefully without being bossed around. Then, right when it is time to pick an answer, your dictionary votes too! When the sound is blurry (35 ms), the dictionary breaks the tie. When the puff is huge (110 ms), your ears easily win.",
        contrast: "Why AI was different: Our AI let its dictionary bully its ears even when the puff of air was huge!"
      }
    },
    trace: {
      academic: {
        title: "Interactive Phonetic-Field Feedback (TRACE: McClelland & Elman, 1986; Bidelman et al., 2021)",
        body: "Lexical activations send excitatory top-down feedback directly back to phoneme-level representations via temporoparietal pathways. Hearing '-ash' boosts /d/ activation during perception itself, warping the effective phonetic boundary.",
        contrast: "Contrast with Batch 02 ASR: Bidelman et al. (2021) show neural lexical modulation peaks specifically under acoustic ambiguity, whereas the Batch 02 ASR exhibited brittle lexical lock ('Dash') and off-target neighbor hallucination ('Desk')."
      },
      eli5: {
        title: "Idea 2: TRACE, where your word brain whispers back to your ears",
        body: "As soon as your brain spots “-ash,” it sends a fast echo back down to your ear-system saying “Psst! Get ready for a D!” That actually changes how the middle sound feels while you hear it.",
        contrast: "Why AI was different: Brain scans show humans mainly use that whisper when sounds are blurry, while the AI got stuck even on crystal-clear sounds."
      }
    },
    static: {
      academic: {
        title: "Static Evidence Combination (Oruk Research Benchmark Comparison)",
        body: "Treats acoustic likelihood and lexical prior as independent evidence streams combined statically at readout. Oruk's model comparison noted that overall goodness-of-fit across the three human computational accounts did not decisively separate them on behavioral curves alone.",
        contrast: "Research4Humans implication: Measuring machine ASR failure modes requires evaluating both phonetic-continuum sensitivity (Module 1) and communicative consequence beyond raw WER (Module 2)."
      },
      eli5: {
        title: "Idea 3: Simple Scoreboard Combo",
        body: "Imagine adding two scores together on paper: Ear Score plus Word-Habit Score. Scientists found that all three brain ideas fit human curves pretty closely, so we need deeper tests to see what is really happening!",
        contrast: "What this means for AI: We cannot just check spelling; we need to test both sound sensitivity (Part 1) and real-life meaning breaks (Part 2)."
      }
    }
  };

  const theoryBtns = Array.from(document.querySelectorAll(".theory-btn"));
  const theoryPanel = document.getElementById("theory-panel");
  function renderTheory(key) {
    state.theory = key;
    const mode = isEli5() ? "eli5" : "academic";
    const t = theories[key][mode];
    if (!t) return;
    theoryBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theory === key)));
    theoryPanel.innerHTML = `<h4>${t.title}</h4><p>${t.body}</p><p><strong>${t.contrast}</strong></p>`;
  }
  theoryBtns.forEach((b) => b.addEventListener("click", () => renderTheory(b.dataset.theory)));

  /* ------------------------------------------------------------------
   * MODULE 2: Communicative-Impact ASR Explorer (WER vs. CIS)
   * ------------------------------------------------------------------ */
  const filterProvenance = document.getElementById("filter-provenance");
  const filterTag = document.getElementById("filter-tag");
  const scatterSvg = document.getElementById("scatter-svg");
  const evalTbody = document.getElementById("eval-tbody");
  const selectedInspector = document.getElementById("selected-item-inspector");

  let selectedItemId = "HRI_NEGATION_DROP_01";

  function renderKpis() {
    const s = ASR.summary;
    document.getElementById("kpi-micro-wer").textContent = (s.micro_wer * 100).toFixed(1) + "%";
    document.getElementById("kpi-macro-cis").textContent = s.macro_cis.toFixed(2);
    document.getElementById("kpi-silent-breaks").textContent = `${s.silent_meaning_break_count} / ${s.item_count}`;
    document.getElementById("kpi-divergence").textContent = (s.mean_divergence_cis_minus_wer >= 0 ? "+" : "") + s.mean_divergence_cis_minus_wer.toFixed(2);
  }

  function getFilteredItems() {
    const prov = filterProvenance.value;
    const tag = filterTag.value;
    return ASR.items.filter((item) => {
      if (prov === "measured" && !item.provenance_type.startsWith("measured_")) return false;
      if (prov === "controlled" && item.provenance_type !== "controlled_diagnostic_pair") return false;
      if (tag !== "ALL" && !item.error_tags.includes(tag)) return false;
      return true;
    });
  }

  function regimeBadgeClass(regime) {
    if (regime === "SILENT_MEANING_BREAK") return "silent";
    if (regime === "COMPOUND_BREAKDOWN") return "compound";
    if (regime === "BENIGN_SURFACE_DRIFT") return "benign";
    return "faithful";
  }

  function pointColor(regime) {
    if (regime === "SILENT_MEANING_BREAK") return "#e11d48";
    if (regime === "COMPOUND_BREAKDOWN") return "#d97706";
    if (regime === "BENIGN_SURFACE_DRIFT") return "#2563eb";
    return "#0d9488";
  }

  function renderInspector(item) {
    if (!item) {
      selectedInspector.innerHTML = "<p>Select any plotted point or table row to inspect.</p>";
      return;
    }
    const isMeasured = item.provenance_type.startsWith("measured_");
    const tagsHtml = item.error_tags.length
      ? item.error_tags.map((t) => `<span class="badge">${t}</span>`).join("")
      : '<span class="badge faithful">NO_ERROR_TAGS</span>';

    selectedInspector.innerHTML = `
      <div style="margin-bottom:8px;">
        <span class="badge ${isMeasured ? "measured" : ""}">${isMeasured ? "Measured Local Record" : "Controlled Stress Pair"}</span>
        <span class="badge ${regimeBadgeClass(item.regime)}">${item.regime}</span>
      </div>
      <h4 style="font-family:var(--sans);font-weight:700;margin:4px 0 8px;font-size:1.1rem;">${item.item_id}</h4>
      <p style="margin:0 0 6px;font-size:13.5px;"><strong>${isEli5() ? "Human said:" : "Reference:"}</strong> ${item.reference}</p>
      <p style="margin:0 0 10px;font-size:13.5px;"><strong>${isEli5() ? "AI wrote:" : "Observed / Hyp:"}</strong> ${item.hypothesis}</p>
      <p style="margin:0 0 10px;font-family:var(--mono);font-size:12.5px;">
        WER: <strong>${(item.wer * 100).toFixed(1)}%</strong> · CER: <strong>${(item.cer * 100).toFixed(1)}%</strong> ·
        CIS: <strong>${item.cis.toFixed(2)}</strong> · Divergence: <strong>${item.wer_cis_divergence >= 0 ? "+" : ""}${item.wer_cis_divergence.toFixed(2)}</strong>
      </p>
      <div style="margin-bottom:10px;">${tagsHtml}</div>
      <p style="margin:0;font-size:13.5px;color:var(--ink-secondary);">${item.analytical_note}</p>
    `;
  }

  function renderScatterAndTable() {
    const items = getFilteredItems();
    if (!items.some((i) => i.item_id === selectedItemId) && items.length) {
      selectedItemId = items[0].item_id;
    }

    scatterSvg.innerHTML = "";
    const W = 540, H = 285;
    const pad = { l: 50, r: 22, t: 24, b: 42 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const xOf = (wer) => pad.l + Math.min(wer, 1.05) / 1.05 * pw;
    const yOf = (cis) => pad.t + ph - cis * ph;

    scatterSvg.appendChild(el("rect", { x: pad.l, y: pad.t, width: pw, height: ph, rx: 6, fill: "#ffffff", stroke: "#d9d3ec" }));

    scatterSvg.appendChild(el("rect", {
      x: xOf(0), y: yOf(1.0),
      width: xOf(0.35) - xOf(0), height: yOf(0.55) - yOf(1.0),
      fill: "#fff1f2", stroke: "#fda4af"
    }));
    scatterSvg.appendChild(el("text", {
      x: xOf(0.02), y: yOf(0.91), fill: "#be123c", "font-size": "10.5", "font-weight": "700"
    }, isEli5() ? "Sneaky Danger Zone!" : "Silent Meaning Break Zone"));
    scatterSvg.appendChild(el("text", {
      x: xOf(0.02), y: yOf(0.83), fill: "#9f1239", "font-size": "9.5"
    }, isEli5() ? "Small spelling error, big harm" : "Low WER (<=35%), High Impact"));

    scatterSvg.appendChild(el("line", {
      x1: xOf(0), y1: yOf(0), x2: xOf(1.0), y2: yOf(1.0),
      stroke: "#a78bfa", "stroke-dasharray": "4,3"
    }));

    [0, 0.25, 0.5, 0.75, 1.0].forEach((v) => {
      scatterSvg.appendChild(el("line", { x1: pad.l, x2: W - pad.r, y1: yOf(v), y2: yOf(v), stroke: "#f5f3ff" }));
      scatterSvg.appendChild(el("text", {
        x: pad.l - 7, y: yOf(v) + 4, "text-anchor": "end", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, v.toFixed(2)));
      scatterSvg.appendChild(el("text", {
        x: xOf(v), y: H - 20, "text-anchor": "middle", fill: "#5d587a", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${Math.round(v * 100)}%`));
    });

    scatterSvg.appendChild(el("text", {
      x: pad.l + pw / 2, y: H - 4, "text-anchor": "middle", fill: "#1b1638", "font-size": "11", "font-weight": "700"
    }, isEli5() ? "Old Spelling Error Score (WER)" : "Standard Word Error Rate (WER)"));

    const seenCoords = new Map();
    items.forEach((item) => {
      const coordKey = `${item.wer.toFixed(2)}_${item.cis.toFixed(2)}`;
      const dupIdx = seenCoords.get(coordKey) || 0;
      seenCoords.set(coordKey, dupIdx + 1);
      const jitterX = (dupIdx % 3) * 7 - (dupIdx > 0 ? 5 : 0);
      const jitterY = Math.floor(dupIdx / 3) * 7;

      const cx = xOf(item.wer) + jitterX;
      const cy = yOf(item.cis) + jitterY;
      const isSelected = item.item_id === selectedItemId;
      const isMeasured = item.provenance_type.startsWith("measured_");

      const node = isMeasured
        ? el("rect", {
            x: cx - (isSelected ? 7.5 : 5.8), y: cy - (isSelected ? 7.5 : 5.8),
            width: isSelected ? 15 : 11.6, height: isSelected ? 15 : 11.6, rx: 2.5,
            fill: pointColor(item.regime), stroke: isSelected ? "#1b1638" : "#ffffff", "stroke-width": isSelected ? "2.4" : "1.5",
            style: "cursor:pointer"
          })
        : el("circle", {
            cx, cy, r: isSelected ? 8 : 6.2,
            fill: pointColor(item.regime), stroke: isSelected ? "#1b1638" : "#ffffff", "stroke-width": isSelected ? "2.4" : "1.5",
            style: "cursor:pointer"
          });

      node.addEventListener("click", () => {
        selectedItemId = item.item_id;
        renderScatterAndTable();
      });
      node.appendChild(el("title", {}, `${item.item_id}: WER ${(item.wer * 100).toFixed(0)}%, CIS ${item.cis.toFixed(2)} (${item.regime})`));
      scatterSvg.appendChild(node);
    });

    evalTbody.innerHTML = "";
    items.forEach((item) => {
      const tr = document.createElement("tr");
      if (item.item_id === selectedItemId) tr.className = "is-selected";
      tr.style.cursor = "pointer";
      const isMeasured = item.provenance_type.startsWith("measured_");
      tr.innerHTML = `
        <td>
          <strong>${item.item_id}</strong><br>
          <span class="badge ${isMeasured ? "measured" : ""}">${isMeasured ? "Measured" : "Control"}</span>
        </td>
        <td>
          <div><strong>Ref:</strong> ${item.reference}</div>
          <div><strong>Hyp:</strong> ${item.hypothesis}</div>
        </td>
        <td class="num">${(item.wer * 100).toFixed(1)}%</td>
        <td class="num"><strong>${item.cis.toFixed(2)}</strong></td>
        <td class="num">${item.wer_cis_divergence >= 0 ? "+" : ""}${item.wer_cis_divergence.toFixed(2)}</td>
        <td>
          <span class="badge ${regimeBadgeClass(item.regime)}">${item.regime}</span><br>
          ${item.error_tags.map((t) => `<span class="badge">${t}</span>`).join("")}
        </td>
      `;
      tr.addEventListener("click", () => {
        selectedItemId = item.item_id;
        renderScatterAndTable();
      });
      evalTbody.appendChild(tr);
    });

    renderInspector(items.find((i) => i.item_id === selectedItemId));
  }

  filterProvenance.addEventListener("change", renderScatterAndTable);
  filterTag.addEventListener("change", renderScatterAndTable);

  /* Live Client-Side Sandbox Evaluator */
  const refInput = document.getElementById("sandbox-ref");
  const hypInput = document.getElementById("sandbox-hyp");
  const sandboxOut = document.getElementById("sandbox-output");

  const NEG = new Set(["no", "not", "never", "dont", "don't", "didnt", "didn't", "cant", "can't", "wont", "won't", "isnt", "isn't", "shouldn't"]);
  const HEDGE = new Set(["honestly", "just", "maybe", "actually", "probably", "wait", "please", "uh", "um"]);
  const VERN = new Set(["da", "aight", "ima", "i'ma", "holla", "ya", "yall", "y'all", "finna", "ain't"]);
  const CONTR = { "we're": "we are", "you're": "you are", "i'm": "i am", "it's": "it is", "you've": "you have" };
  const WEIGHTS = {
    LEXICAL_POLARITY_INVERSION: 1.0,
    PHONETIC_BOUNDARY_COLLAPSE: 0.85,
    DIALECTAL_VERNACULAR_ERASURE: 0.8,
    PRAGMATIC_STANCE_FLATTENING: 0.7,
    PROSODIC_STRUCTURAL_LOSS: 0.55,
    BENIGN_ORTHOGRAPHIC_DRIFT: 0.15,
  };

  function normWords(s) {
    return (s.toLowerCase().replace(/[^\w\s']/g, " ").replace(/\s+/g, " ").trim().split(" ")).filter(Boolean);
  }
  function editDist(a, b) {
    const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
      }
    }
    return dp[a.length][b.length];
  }

  function runSandbox() {
    const ref = refInput.value.trim();
    const hyp = hypInput.value.trim();
    const rw = normWords(ref);
    const hw = normWords(hyp);
    const wer = rw.length ? editDist(rw, hw) / rw.length : 0;

    const tags = [];
    if (ref !== hyp) {
      if (rw.filter((w) => NEG.has(w)).length !== hw.filter((w) => NEG.has(w)).length) {
        tags.push("LEXICAL_POLARITY_INVERSION");
      }
      if (rw.some((w) => VERN.has(w)) && hw.filter((w) => VERN.has(w)).length < rw.filter((w) => VERN.has(w)).length) {
        tags.push("DIALECTAL_VERNACULAR_ERASURE");
      }
      if (rw.some((w) => HEDGE.has(w)) && hw.filter((w) => HEDGE.has(w)).length < rw.filter((w) => HEDGE.has(w)).length) {
        tags.push("PRAGMATIC_STANCE_FLATTENING");
      }
      if (ref.endsWith("?") && !hyp.endsWith("?")) {
        tags.push("PROSODIC_STRUCTURAL_LOSS");
      }
      const rexp = rw.map((w) => CONTR[w] || w).join(" ");
      const hexp = hw.map((w) => CONTR[w] || w).join(" ");
      if (!tags.length && (rw.join(" ") === hw.join(" ") || rexp === hexp)) {
        tags.push("BENIGN_ORTHOGRAPHIC_DRIFT");
      }
    }

    let surv = 1.0;
    tags.forEach((t) => { surv *= (1 - WEIGHTS[t]); });
    const cis = tags.length ? 1 - surv : 0;
    const div = cis - wer;
    let regime = "MODERATE_SHIFT";
    if (wer === 0 && cis === 0) regime = "FAITHFUL_PRESERVATION";
    else if (cis >= 0.55 && wer <= 0.35) regime = "SILENT_MEANING_BREAK";
    else if (cis >= 0.55 && wer > 0.35) regime = "COMPOUND_BREAKDOWN";
    else if (cis <= 0.25 && wer > 0) regime = "BENIGN_SURFACE_DRIFT";

    sandboxOut.innerHTML = `
      <span>WER: <strong style="font-family:var(--mono)">${(wer * 100).toFixed(1)}%</strong></span>
      <span>CIS: <strong style="font-family:var(--mono)">${cis.toFixed(2)}</strong></span>
      <span>Divergence: <strong style="font-family:var(--mono)">${div >= 0 ? "+" : ""}${div.toFixed(2)}</strong></span>
      <span class="badge ${regimeBadgeClass(regime)}">${regime}</span>
      <span>${tags.length ? tags.map((t) => `<span class="badge">${t}</span>`).join("") : '<span class="badge">NO_AUTO_TAGS</span>'}</span>
    `;
  }

  refInput.addEventListener("input", runSandbox);
  hypInput.addEventListener("input", runSandbox);
  Array.from(document.querySelectorAll(".preset-btn")).forEach((btn) => {
    btn.addEventListener("click", () => {
      refInput.value = btn.dataset.ref;
      hypInput.value = btn.dataset.hyp;
      runSandbox();
    });
  });

  function renderGeneratorScorecard() {
    const tbody = document.getElementById("generator-tbody");
    const genData = window.SPEECHBENCH_GENERATORS;
    if (!tbody || !genData || !genData.systems) return;
    tbody.innerHTML = "";
    genData.systems.forEach((sys) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>
          <strong>${sys.system_name}</strong><br>
          <span class="badge ${sys.public_launch_cleared ? "faithful" : "compound"}">${sys.license_tier}</span>
        </td>
        <td>${sys.ganong_status}</td>
        <td>${sys.vernacular_status}</td>
        <td><strong>${sys.highlight_metric}</strong><br><span style="font-size:12px;color:var(--muted)">${sys.research_note}</span></td>
      `;
      tbody.appendChild(tr);
    });
  }

  function renderAll() {
    updateGanongWorkbench(false);
    renderPsychometricPlot();
    renderTheory(state.theory);
    renderKpis();
    renderScatterAndTable();
    runSandbox();
    renderGeneratorScorecard();
  }

  window.addEventListener("r4h:modechange", renderAll);
  renderAll();
})();

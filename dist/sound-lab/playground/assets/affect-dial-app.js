import {
  AffectSmoother,
  BoundedAudioRingBuffer,
  DEFAULT_HOP_SEC,
  DialRenderer,
  REDUCED_HOP_SEC,
  TARGET_SR,
  WINDOW_SEC,
  decodeClipTo16kMono,
  drawWaveform,
  formatTime,
  sliceWindowAtTime,
  validateLocalAudioFile
} from './audio-engine.js';

const els = {
  clipList: document.getElementById('clip-list'),
  localFileZone: document.getElementById('local-file-zone'),
  localFileInput: document.getElementById('local-file-input'),
  clearLocalBtn: document.getElementById('clear-local-btn'),
  localFileMeta: document.getElementById('local-file-meta'),
  localFileError: document.getElementById('local-file-error'),
  modeButtons: [...document.querySelectorAll('[data-analysis-mode]')],
  signalBadge: document.getElementById('signal-badge'),
  signalShape: document.getElementById('signal-shape'),
  signalBadgeText: document.getElementById('signal-badge-text'),
  truthLabel: document.getElementById('truth-label'),
  cadenceToggle: document.getElementById('cadence-toggle'),
  progressRow: document.getElementById('model-progress-row'),
  progressText: document.getElementById('model-progress-text'),
  progressBar: document.getElementById('model-progress-bar'),
  dialCanvas: document.getElementById('dial-canvas'),
  dialSrCaption: document.getElementById('dial-sr-caption'),
  readoutHeading: document.getElementById('readout-heading'),
  quadrantPill: document.getElementById('quadrant-pill'),
  axisXLabel: document.getElementById('axis-x-label'),
  axisYLabel: document.getElementById('axis-y-label'),
  axisXVal: document.getElementById('axis-x-val'),
  axisYVal: document.getElementById('axis-y-val'),
  axisXBar: document.getElementById('axis-x-bar'),
  axisYBar: document.getElementById('axis-y-bar'),
  windowTimeNote: document.getElementById('window-time-note'),
  metricRms: document.getElementById('metric-rms'),
  metricVad: document.getElementById('metric-vad'),
  metricF0: document.getElementById('metric-f0'),
  metricProvider: document.getElementById('metric-provider'),
  metricClasses: document.getElementById('metric-classes'),
  clearTrailBtn: document.getElementById('clear-trail-btn'),
  btnPlay: document.getElementById('btn-play'),
  playIcon: document.getElementById('play-icon'),
  playLabel: document.getElementById('play-label'),
  btnReplay: document.getElementById('btn-replay'),
  waveformCanvas: document.getElementById('waveform-canvas'),
  scrubber: document.getElementById('scrubber'),
  timeCurrent: document.getElementById('time-current'),
  timeTotal: document.getElementById('time-total'),
  activeClipName: document.getElementById('active-clip-name'),
  volumeSlider: document.getElementById('volume-slider'),
  audioEl: document.getElementById('audio-el'),
  clipDeliveryNote: document.getElementById('clip-delivery-note'),
  clipTranscript: document.getElementById('clip-transcript'),
  clipProvenance: document.getElementById('clip-provenance'),
  traceBody: document.getElementById('accessible-trace-body'),
  modelCardDetails: document.getElementById('model-card-details')
};

const state = {
  manifest: null,
  activeClip: null,
  activeClipPcm16k: null,
  localFile: null, // { objectUrl, durationSec, sizeMb, mimeType }
  analysisMode: 'sample-trace', // 'sample-trace' | 'reduced-acoustic' | 'live-model'
  reducedCadence: false,
  modelLoaded: false,
  modelProvider: null,
  modelDtype: null,
  lastHopTime: -999,
  requestCounter: 0,
  rafId: null,
  ringBuffer: new BoundedAudioRingBuffer(WINDOW_SEC, TARGET_SR),
  captureCtx: null,
  mediaSource: null,
  captureNode: null,
  localWaveformPeaks: new Array(120).fill(0.18),
  syncScrubber: null,
  syncVolume: null
};

const smoother = new AffectSmoother(0.38, 16);
const dial = new DialRenderer(els.dialCanvas);
const worker = new Worker(new URL('./affect-worker.js', import.meta.url), { type: 'module' });

function setSignalBadge(status, labelOverride = null) {
  els.signalBadge.dataset.state = status;
  const shapes = {
    ready: '<circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/>',
    usable: '<circle cx="6" cy="6" r="5" fill="currentColor"/>',
    silence: '<line x1="1.5" y1="6" x2="10.5" y2="6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    low_signal: '<polygon points="6,1.5 10.5,6 6,10.5 1.5,6" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    clipping: '<polygon points="6,1.5 11,10.5 1,10.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    loading: '<circle cx="6" cy="6" r="4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="14 6"/>',
    error: '<path d="M2.5 2.5 L9.5 9.5 M9.5 2.5 L2.5 9.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
  };
  els.signalShape.innerHTML = shapes[status] || shapes.ready;
  const labels = {
    ready: 'Ready',
    usable: 'Estimate available',
    silence: 'Silence: no estimate',
    low_signal: 'Low signal: no estimate',
    clipping: 'Clipping: no estimate',
    loading: 'Model loading...',
    error: 'Model unavailable'
  };
  els.signalBadgeText.textContent = labelOverride || labels[status] || 'Ready';
}

function updateMeterBar(barEl, value) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    barEl.style.left = '50%';
    barEl.style.width = '0%';
    return;
  }
  const clamped = Math.max(-1, Math.min(1, value));
  if (clamped >= 0) {
    barEl.style.left = '50%';
    barEl.style.width = `${(clamped * 50).toFixed(1)}%`;
  } else {
    const w = Math.abs(clamped) * 50;
    barEl.style.left = `${(50 - w).toFixed(1)}%`;
    barEl.style.width = `${w.toFixed(1)}%`;
  }
}

function describePosition(x, y, mode) {
  if (x === null || y === null) return 'No usable estimate';
  if (mode === 'reduced-acoustic') {
    const act = y > 0.2 ? 'Higher activation' : y < -0.2 ? 'Lower activation' : 'Moderate activation';
    const pitch = x > 0.2 ? 'wider pitch movement' : x < -0.2 ? 'steady pitch' : 'mid pitch variation';
    return `${act}, ${pitch}`;
  }
  if (Math.hypot(x, y) < 0.22) return 'Near neutral center';
  const v = x >= 0 ? 'More pleasant' : 'Less pleasant';
  const a = y >= 0 ? 'higher arousal' : 'lower arousal';
  return `${v}, ${a}`;
}

function updateTruthStrip() {
  const hop = state.reducedCadence ? REDUCED_HOP_SEC : DEFAULT_HOP_SEC;
  els.windowTimeNote.textContent = `Rolling window: ~${WINDOW_SEC.toFixed(1)} s, hop ${hop.toFixed(1)} s.`;

  if (state.analysisMode === 'sample-trace') {
    els.truthLabel.innerHTML = '<strong>Sample playback illustration:</strong> Precomputed from Wav2Vec2 ONNX on our cleared clip bank (zero download, instant).';
    els.axisXLabel.textContent = 'Valence (unpleasant to pleasant)';
    els.axisYLabel.textContent = 'Arousal (lower to higher)';
    els.readoutHeading.textContent = 'Precomputed Window Estimate';
  } else if (state.analysisMode === 'reduced-acoustic') {
    els.truthLabel.innerHTML = '<strong>Reduced acoustic mode (live DSP):</strong> Measures activation and pitch movement only. Valence is hidden because pitch and loudness alone cannot infer valence.';
    els.axisXLabel.textContent = 'Pitch movement (steady to wide)';
    els.axisYLabel.textContent = 'Acoustic activation (quiet to energetic)';
    els.readoutHeading.textContent = 'Live Acoustic Proxy (No Valence)';
  } else {
    const prov = state.modelLoaded
      ? `${String(state.modelProvider || 'WASM').toUpperCase()} / ${state.modelDtype || 'q8'}`
      : 'loads on demand (~63 to 90 MB, cached locally)';
    els.truthLabel.innerHTML = `<strong>Live browser model (Wav2Vec2 ONNX):</strong> Running locally in a Web Worker (${prov}). Audio never leaves your device.`;
    els.axisXLabel.textContent = 'Valence (unpleasant to pleasant)';
    els.axisYLabel.textContent = 'Arousal (lower to higher)';
    els.readoutHeading.textContent = 'Live Model Window Estimate';
  }
}

function updateReadout(result) {
  const isAcoustic = state.analysisMode === 'reduced-acoustic';
  const status = result.status || 'ready';

  if (status !== 'usable') {
    setSignalBadge(status);
    smoother.pushEstimate({ x: null, y: null, status, tMs: result.windowEndMs || 0 });
    dial.setState({ current: null, trail: smoother.trail, status });
    els.quadrantPill.textContent = status === 'silence'
      ? 'Silence detected: no estimate'
      : status === 'clipping'
        ? 'Clipping detected: no estimate'
        : status === 'low_signal'
          ? 'Weak signal: no estimate'
          : 'Waiting for playback';
    els.axisXVal.textContent = '--';
    els.axisYVal.textContent = '--';
    updateMeterBar(els.axisXBar, null);
    updateMeterBar(els.axisYBar, null);
  } else {
    const xVal = isAcoustic ? result.pitchMovement : result.valence;
    const yVal = isAcoustic ? result.activation : result.arousal;
    const smoothed = smoother.pushEstimate({
      x: xVal,
      y: yVal,
      status: 'usable',
      tMs: result.windowEndMs || 0
    });
    setSignalBadge('usable', isAcoustic ? 'Acoustic proxy active' : 'Estimate available');
    dial.setState(smoothed);

    const sx = smoothed.current ? smoothed.current.x : xVal;
    const sy = smoothed.current ? smoothed.current.y : yVal;
    const desc = describePosition(sx, sy, state.analysisMode);
    els.quadrantPill.textContent = desc;
    els.axisXVal.textContent = sx !== null ? `${sx >= 0 ? '+' : ''}${sx.toFixed(2)}` : '--';
    els.axisYVal.textContent = sy !== null ? `${sy >= 0 ? '+' : ''}${sy.toFixed(2)}` : '--';
    updateMeterBar(els.axisXBar, sx);
    updateMeterBar(els.axisYBar, sy);
    els.dialSrCaption.textContent = `${desc}. Window ${(result.windowStartMs / 1000).toFixed(1)} to ${(result.windowEndMs / 1000).toFixed(1)} seconds.`;
  }

  els.metricRms.textContent = Number.isFinite(result.rmsDb) ? `${result.rmsDb.toFixed(1)} dB` : '--';
  els.metricVad.textContent = Number.isFinite(result.speechRatio) ? `${Math.round(result.speechRatio * 100)}%` : '--';
  els.metricF0.textContent = result.f0Hz ? `${Math.round(result.f0Hz)} Hz` : 'Unvoiced';

  if (state.analysisMode === 'sample-trace') {
    els.metricProvider.textContent = 'Precomputed';
  } else if (state.analysisMode === 'reduced-acoustic') {
    els.metricProvider.textContent = 'Worker DSP';
  } else if (result.latencyMs) {
    els.metricProvider.textContent = `${String(result.provider || 'wasm').toUpperCase()} (${Math.round(result.latencyMs)} ms)`;
  } else {
    els.metricProvider.textContent = state.modelLoaded ? String(state.modelProvider || 'WASM').toUpperCase() : 'Loading';
  }

  if (!isAcoustic && Array.isArray(result.topClasses) && result.topClasses.length) {
    const summary = result.topClasses.map((c) => `${c.label} ${Math.round(c.prob * 100)}%`).join(' · ');
    els.metricClasses.textContent = `Top audio classes: ${summary}`;
  } else if (isAcoustic) {
    els.metricClasses.textContent = 'Valence omitted in acoustic-only mode (no pitch/loudness guesswork).';
  } else {
    els.metricClasses.textContent = status === 'usable' ? 'Provisional 2D projection active.' : 'No class estimate emitted for this window.';
  }
}

worker.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'model-status') {
    els.progressRow.hidden = false;
    els.progressText.textContent = data.message;
    setSignalBadge('loading');
  } else if (data.type === 'model-progress') {
    els.progressRow.hidden = false;
    els.progressBar.value = data.percent;
    els.progressText.textContent = `Downloading ${data.file} (${data.percent}%)...`;
  } else if (data.type === 'model-ready') {
    state.modelLoaded = true;
    state.modelProvider = data.provider;
    state.modelDtype = data.dtype;
    els.progressRow.hidden = true;
    updateTruthStrip();
    setSignalBadge('ready', `Model ready (${data.provider.toUpperCase()})`);
    window.SoundLab?.announce(`In-browser speech model loaded on ${data.provider.toUpperCase()}.`);
  } else if (data.type === 'model-error') {
    els.progressRow.hidden = true;
    setSignalBadge('error', 'Live model unavailable');
    window.SoundLab?.announce('In-browser model could not load. Switching to Reduced acoustic mode while keeping playback working.', true);
    setAnalysisMode('reduced-acoustic', false);
  } else if (data.type === 'window-result') {
    if (data.status === 'model_error') {
      setSignalBadge('error', 'Inference error; try Reduced acoustic');
      return;
    }
    updateReadout(data);
  }
});

function setAnalysisMode(mode, triggerLoad = true) {
  if (mode === 'sample-trace' && state.localFile) {
    window.SoundLab?.announce('Precomputed sample traces are only for bundled clips. Using Reduced acoustic or Live browser model for local files.');
    mode = 'reduced-acoustic';
  }
  state.analysisMode = mode;
  for (const btn of els.modeButtons) {
    const active = btn.dataset.analysisMode === mode;
    btn.setAttribute('aria-pressed', String(active));
    if (btn.dataset.analysisMode === 'sample-trace') {
      btn.disabled = Boolean(state.localFile);
    }
  }
  dial.setMode(mode);
  smoother.reset();
  dial.setState({ current: null, trail: [], status: 'ready' });
  state.lastHopTime = -999;
  setSignalBadge('ready');
  els.quadrantPill.textContent = 'Waiting for playback';
  els.axisXVal.textContent = '--';
  els.axisYVal.textContent = '--';
  updateMeterBar(els.axisXBar, null);
  updateMeterBar(els.axisYBar, null);
  els.metricRms.textContent = '--';
  els.metricVad.textContent = '--';
  els.metricF0.textContent = '--';
  els.metricProvider.textContent = mode === 'sample-trace'
    ? 'Precomputed'
    : mode === 'reduced-acoustic'
      ? 'Worker DSP'
      : state.modelLoaded
        ? String(state.modelProvider || 'WASM').toUpperCase()
        : 'On demand';
  els.metricClasses.textContent = mode === 'reduced-acoustic'
    ? 'Valence omitted in acoustic-only mode (no pitch/loudness guesswork).'
    : 'Top classes: press Play';
  updateTruthStrip();

  if (mode === 'live-model' && !state.modelLoaded && triggerLoad) {
    worker.postMessage({ type: 'init-model', preference: 'auto' });
  }
  if (state.activeClip) {
    renderAccessibleTraceTable(state.activeClip);
  }
}

function renderAccessibleTraceTable(clip) {
  if (!clip || !clip.sampleTrace) {
    els.traceBody.innerHTML = '<tr><td colspan="4">Local file analysis runs live in real time during playback; no trace is stored.</td></tr>';
    return;
  }
  const isAcoustic = state.analysisMode === 'reduced-acoustic';
  const rows = clip.sampleTrace.map((pt) => {
    const tLabel = `${(pt.windowStartMs / 1000).toFixed(1)}s - ${(pt.windowEndMs / 1000).toFixed(1)}s`;
    const xVal = isAcoustic ? pt.pitchMovement : pt.valence;
    const yVal = isAcoustic ? pt.activation : pt.arousal;
    const fmt = (v) => (pt.status === 'usable' && v !== null && v !== undefined) ? `${v >= 0 ? '+' : ''}${v.toFixed(2)}` : 'No est.';
    return `<tr><td>${tLabel}</td><td>${pt.status}</td><td>${fmt(xVal)}</td><td>${fmt(yVal)}</td></tr>`;
  }).join('');
  els.traceBody.innerHTML = rows;
}

function renderClipList(clips) {
  els.clipList.innerHTML = '';
  for (const clip of clips) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'clip-item-btn';
    btn.dataset.clipId = clip.id;
    btn.innerHTML = `
      <span class="clip-item-head">
        <span class="clip-item-title">${clip.title}</span>
        <span class="clip-item-dur">${formatTime(clip.durationSec)}</span>
      </span>
      <span class="clip-item-sub" data-simple="${clip.simpleNote}">${clip.deliveryNote}</span>
      <span class="clip-item-tag">${clip.matchedSet}</span>
    `;
    btn.addEventListener('click', () => selectBundledClip(clip.id));
    li.appendChild(btn);
    els.clipList.appendChild(li);
  }
}

function cleanupLocalFile() {
  if (state.localFile?.objectUrl) {
    URL.revokeObjectURL(state.localFile.objectUrl);
  }
  state.localFile = null;
  state.ringBuffer.clear();
  els.clearLocalBtn.hidden = true;
  els.localFileMeta.hidden = true;
  els.localFileMeta.textContent = '';
  els.localFileError.hidden = true;
  els.localFileError.textContent = '';
  els.localFileInput.value = '';
  for (const btn of els.modeButtons) {
    if (btn.dataset.analysisMode === 'sample-trace') btn.disabled = false;
  }
}

async function selectBundledClip(clipId) {
  const clip = state.manifest?.clips.find((c) => c.id === clipId);
  if (!clip) return;

  cleanupLocalFile();
  els.audioEl.pause();
  state.activeClip = clip;
  state.activeClipPcm16k = null;
  smoother.reset();
  state.lastHopTime = -999;

  for (const btn of els.clipList.querySelectorAll('.clip-item-btn')) {
    btn.setAttribute('aria-current', btn.dataset.clipId === clipId ? 'true' : 'false');
  }

  els.audioEl.src = clip.file;
  els.audioEl.load();
  els.activeClipName.textContent = clip.shortTitle;
  els.timeCurrent.textContent = '0:00';
  els.timeTotal.textContent = formatTime(clip.durationSec);
  els.scrubber.max = String(clip.durationSec);
  els.scrubber.value = '0';
  state.syncScrubber?.();

  els.clipDeliveryNote.textContent = window.SoundLab?.isSimple() ? clip.simpleNote : clip.deliveryNote;
  els.clipTranscript.textContent = `"${clip.transcript}"`;
  els.clipProvenance.textContent = `Source: ${clip.provenance.generator} (${clip.provenance.voice}) · License: ${clip.provenance.license} · SHA-256: ${clip.sha256.slice(0, 16)}...`;

  renderAccessibleTraceTable(clip);
  setSignalBadge('ready');
  dial.setState({ current: null, trail: [], status: 'ready' });
  drawWaveform(els.waveformCanvas, clip.waveformPeaks, 0, 0);
  updatePlayButton(false);

  // Decode preloaded short clip in background so switching to Reduced or Live Model works immediately
  decodeClipTo16kMono(clip.file)
    .then((pcm) => {
      if (state.activeClip?.id === clip.id) {
        state.activeClipPcm16k = pcm;
      }
    })
    .catch(() => {});
}

function ensureStreamingCapture() {
  if (state.captureCtx) {
    if (state.captureCtx.state === 'suspended') {
      state.captureCtx.resume().catch(() => {});
    }
    return;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  const src = ctx.createMediaElementSource(els.audioEl);
  const proc = ctx.createScriptProcessor(4096, 1, 1);

  proc.onaudioprocess = (ev) => {
    if (!state.localFile || els.audioEl.paused) return;
    const input = ev.inputBuffer.getChannelData(0);
    state.ringBuffer.pushResampled(input, ctx.sampleRate);

    // Update live waveform preview bin
    let peak = 0;
    for (let i = 0; i < input.length; i++) {
      const a = Math.abs(input[i]);
      if (a > peak) peak = a;
    }
    const dur = els.audioEl.duration || state.localFile.durationSec || 1;
    const bin = Math.min(119, Math.max(0, Math.floor((els.audioEl.currentTime / dur) * 120)));
    state.localWaveformPeaks[bin] = Math.max(state.localWaveformPeaks[bin] * 0.5, peak);
  };

  src.connect(proc);
  proc.connect(ctx.destination);
  src.connect(ctx.destination);

  state.captureCtx = ctx;
  state.mediaSource = src;
  state.captureNode = proc;
}

async function handleLocalFileSelection(file) {
  els.localFileError.hidden = true;
  els.localFileError.textContent = '';

  const check = await validateLocalAudioFile(file);
  if (!check.ok) {
    els.localFileError.textContent = check.error;
    els.localFileError.hidden = false;
    window.SoundLab?.announce(check.error, true);
    return;
  }

  cleanupLocalFile();
  els.audioEl.pause();
  state.activeClip = null;
  state.activeClipPcm16k = null;
  state.localFile = check;
  state.localWaveformPeaks = new Array(120).fill(0.14);
  state.ringBuffer.clear();
  smoother.reset();
  state.lastHopTime = -999;

  for (const btn of els.clipList.querySelectorAll('.clip-item-btn')) {
    btn.setAttribute('aria-current', 'false');
  }

  els.audioEl.src = check.objectUrl;
  els.audioEl.load();
  els.activeClipName.textContent = 'Local audio file';
  els.timeCurrent.textContent = '0:00';
  els.timeTotal.textContent = formatTime(check.durationSec);
  els.scrubber.max = String(check.durationSec);
  els.scrubber.value = '0';
  state.syncScrubber?.();

  // Do not display or log full filesystem paths; keep metadata minimal and local
  els.localFileMeta.textContent = `Local file ready (${formatTime(check.durationSec)}, ${check.sizeMb} MB). Stays in browser memory only.`;
  els.localFileMeta.hidden = false;
  els.clearLocalBtn.hidden = false;

  els.clipDeliveryNote.textContent = 'User-selected local audio file. Analyzed in a bounded rolling browser buffer with zero network upload.';
  els.clipTranscript.textContent = 'No transcript is generated or stored for local audio files.';
  els.clipProvenance.textContent = `Local temporary object URL · ${formatTime(check.durationSec)} · ${check.sizeMb} MB · Cleared on remove or page close.`;
  renderAccessibleTraceTable(null);

  if (state.analysisMode === 'sample-trace') {
    setAnalysisMode('reduced-acoustic', false);
  } else {
    setAnalysisMode(state.analysisMode, false);
  }
  drawWaveform(els.waveformCanvas, state.localWaveformPeaks, 0, 0);
  updatePlayButton(false);
  window.SoundLab?.announce(`Local audio file validated (${formatTime(check.durationSec)}). Press Play to analyze locally.`);
}

function updatePlayButton(playing) {
  els.playIcon.innerHTML = playing ? '&#10074;&#10074;' : '&#9654;';
  els.playLabel.textContent = playing ? 'Pause' : 'Play';
}

function dispatchAnalysisAtTime(currentTimeSec) {
  const hop = state.reducedCadence ? REDUCED_HOP_SEC : DEFAULT_HOP_SEC;
  if (Math.abs(currentTimeSec - state.lastHopTime) < hop * 0.92) return;
  state.lastHopTime = currentTimeSec;

  if (state.analysisMode === 'sample-trace' && state.activeClip) {
    const tMs = currentTimeSec * 1000;
    const trace = state.activeClip.sampleTrace;
    let best = trace[0];
    for (const pt of trace) {
      if (pt.tMs <= tMs + 150) best = pt;
    }
    if (best) updateReadout(best);
    return;
  }

  // Live Worker DSP or Live Browser ONNX Model
  let winSamples = null;
  let windowStartMs = Math.max(0, Math.round((currentTimeSec - WINDOW_SEC) * 1000));
  let windowEndMs = Math.round(currentTimeSec * 1000);

  if (state.localFile) {
    winSamples = state.ringBuffer.readWindow();
    if (winSamples.length < TARGET_SR * 0.4) {
      setSignalBadge('low_signal', 'Building 2s window...');
      return;
    }
  } else if (state.activeClipPcm16k) {
    const sliced = sliceWindowAtTime(state.activeClipPcm16k, currentTimeSec, WINDOW_SEC);
    winSamples = sliced.samples;
    windowStartMs = sliced.windowStartMs;
    windowEndMs = sliced.windowEndMs;
  }

  if (!winSamples || winSamples.length < 400) return;
  const reqId = ++state.requestCounter;
  worker.postMessage(
    {
      type: 'analyze-window',
      requestId: reqId,
      samples: winSamples,
      windowStartMs,
      windowEndMs,
      mode: state.analysisMode
    },
    [winSamples.buffer]
  );
}

function tickPlayback() {
  const el = els.audioEl;
  const dur = Number.isFinite(el.duration) && el.duration > 0
    ? el.duration
    : (state.activeClip?.durationSec || state.localFile?.durationSec || 1);
  const cur = el.currentTime || 0;
  const frac = Math.min(1, Math.max(0, cur / dur));

  els.timeCurrent.textContent = formatTime(cur);
  els.timeTotal.textContent = formatTime(dur);
  els.scrubber.max = String(dur);
  els.scrubber.value = String(cur);
  els.scrubber.setAttribute('aria-valuetext', `${formatTime(cur)} of ${formatTime(dur)}`);
  state.syncScrubber?.();

  const peaks = state.localFile ? state.localWaveformPeaks : (state.activeClip?.waveformPeaks || []);
  const winFrac = Math.min(1, WINDOW_SEC / dur);
  drawWaveform(els.waveformCanvas, peaks, frac, el.paused ? 0 : winFrac);

  if (!el.paused && !el.ended) {
    dispatchAnalysisAtTime(cur);
    state.rafId = requestAnimationFrame(tickPlayback);
  }
}

function renderModelCard(meta) {
  if (!meta) return;
  const anchorList = Object.entries(meta.circumplexProjection.anchors)
    .map(([k, [v, a]]) => `<code>${k}</code> (${v >= 0 ? '+' : ''}${v.toFixed(2)}, ${a >= 0 ? '+' : ''}${a.toFixed(2)})`)
    .join(', ');
  const limits = meta.knownLimitations.map((l) => `<li>${l}</li>`).join('');
  els.modelCardDetails.innerHTML = `
    <p><strong>Model ID:</strong> <code>${meta.modelId}</code> (${meta.license})</p>
    <p><strong>Base architecture:</strong> ${meta.baseModel}</p>
    <p><strong>Benchmarked quantized ONNX:</strong> <code>${meta.quantizedVariantBenchmarked}</code> (${meta.sizeMb} MB, SHA-256 <code>${meta.sha256.slice(0, 14)}...</code>, median CPU inference ${meta.benchmarkMedianLatencyMsCpu} ms per 2s window)</p>
    <p><strong>Audio input:</strong> ${meta.expectedSampleRateHz} Hz mono, ${meta.normalization}</p>
    <p><strong>Provisional circumplex anchors (valence, arousal):</strong> ${anchorList}</p>
    <ul style="margin:6px 0 0;padding-left:18px;">${limits}</ul>
  `;
}

async function init() {
  state.syncScrubber = window.SoundLab?.bindRangeSlider(els.scrubber);
  state.syncVolume = window.SoundLab?.bindRangeSlider(els.volumeSlider);

  // Bind analysis mode segmented buttons
  for (const btn of els.modeButtons) {
    btn.addEventListener('click', () => setAnalysisMode(btn.dataset.analysisMode, true));
  }

  els.cadenceToggle.addEventListener('click', () => {
    state.reducedCadence = !state.reducedCadence;
    els.cadenceToggle.setAttribute('aria-pressed', String(state.reducedCadence));
    updateTruthStrip();
  });

  els.clearTrailBtn.addEventListener('click', () => {
    smoother.reset();
    dial.setState({ current: null, trail: [], status: 'ready' });
  });

  els.btnPlay.addEventListener('click', async () => {
    if (!els.audioEl.src) return;
    if (els.audioEl.paused) {
      if (state.localFile) ensureStreamingCapture();
      if (state.analysisMode === 'live-model' && !state.modelLoaded) {
        worker.postMessage({ type: 'init-model', preference: 'auto' });
      }
      try {
        await els.audioEl.play();
      } catch (err) {
        setSignalBadge('error', 'Playback blocked by browser');
      }
    } else {
      els.audioEl.pause();
    }
  });

  els.btnReplay.addEventListener('click', async () => {
    if (!els.audioEl.src) return;
    els.audioEl.currentTime = 0;
    smoother.reset();
    state.ringBuffer.clear();
    state.lastHopTime = -999;
    if (state.localFile) ensureStreamingCapture();
    try {
      await els.audioEl.play();
    } catch (_) {}
  });

  els.audioEl.addEventListener('play', () => {
    updatePlayButton(true);
    state.lastHopTime = -999;
    cancelAnimationFrame(state.rafId);
    state.rafId = requestAnimationFrame(tickPlayback);
  });

  els.audioEl.addEventListener('pause', () => {
    updatePlayButton(false);
    cancelAnimationFrame(state.rafId);
  });

  els.audioEl.addEventListener('ended', () => {
    updatePlayButton(false);
    cancelAnimationFrame(state.rafId);
  });

  els.scrubber.addEventListener('input', () => {
    const t = Number(els.scrubber.value);
    if (Number.isFinite(t)) {
      els.audioEl.currentTime = t;
      // Per spec: after seek, clear stale marker and rebuild rolling window
      smoother.reset();
      state.ringBuffer.clear();
      state.lastHopTime = -999;
      dial.setState({ current: null, trail: [], status: 'ready' });
      const dur = Number(els.scrubber.max) || 1;
      const peaks = state.localFile ? state.localWaveformPeaks : (state.activeClip?.waveformPeaks || []);
      drawWaveform(els.waveformCanvas, peaks, t / dur, 0);
      els.timeCurrent.textContent = formatTime(t);
      if (state.analysisMode === 'sample-trace' && state.activeClip) {
        const tMs = t * 1000;
        let best = state.activeClip.sampleTrace[0];
        for (const pt of state.activeClip.sampleTrace) {
          if (pt.tMs <= tMs + 150) best = pt;
        }
        if (best) updateReadout(best);
      } else {
        setSignalBadge('ready', 'Seeked: press Play');
        els.quadrantPill.textContent = 'Seeked: press Play to rebuild window';
        els.axisXVal.textContent = '--';
        els.axisYVal.textContent = '--';
        updateMeterBar(els.axisXBar, null);
        updateMeterBar(els.axisYBar, null);
      }
    }
  });

  els.waveformCanvas.addEventListener('click', (ev) => {
    const rect = els.waveformCanvas.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const dur = els.audioEl.duration || state.activeClip?.durationSec || state.localFile?.durationSec || 0;
    if (dur > 0) {
      els.scrubber.value = String(frac * dur);
      els.scrubber.dispatchEvent(new Event('input'));
    }
  });

  els.volumeSlider.addEventListener('input', () => {
    const v = Number(els.volumeSlider.value);
    els.audioEl.volume = v;
    els.volumeSlider.setAttribute('aria-valuetext', `${Math.round(v * 100)} percent`);
  });

  // Local file picker & drag-drop (V2)
  els.localFileInput.addEventListener('change', (ev) => {
    const file = ev.target.files?.[0];
    if (file) handleLocalFileSelection(file);
  });

  els.localFileZone.addEventListener('dragover', (ev) => {
    ev.preventDefault();
    els.localFileZone.classList.add('is-dragover');
  });
  els.localFileZone.addEventListener('dragleave', () => {
    els.localFileZone.classList.remove('is-dragover');
  });
  els.localFileZone.addEventListener('drop', (ev) => {
    ev.preventDefault();
    els.localFileZone.classList.remove('is-dragover');
    const file = ev.dataTransfer?.files?.[0];
    if (file) handleLocalFileSelection(file);
  });

  els.clearLocalBtn.addEventListener('click', () => {
    cleanupLocalFile();
    if (state.manifest?.clips?.[0]) {
      selectBundledClip(state.manifest.clips[0].id);
    }
    window.SoundLab?.announce('Local audio file removed and temporary buffers cleared.');
  });

  window.addEventListener('pagehide', cleanupLocalFile);
  window.addEventListener('resize', () => {
    dial.resize();
    const peaks = state.localFile ? state.localWaveformPeaks : (state.activeClip?.waveformPeaks || []);
    const dur = els.audioEl.duration || state.activeClip?.durationSec || 1;
    drawWaveform(els.waveformCanvas, peaks, (els.audioEl.currentTime || 0) / dur, 0);
  });
  document.addEventListener('soundlab-themechange', () => {
    dial.draw();
    const peaks = state.localFile ? state.localWaveformPeaks : (state.activeClip?.waveformPeaks || []);
    const dur = els.audioEl.duration || state.activeClip?.durationSec || 1;
    drawWaveform(els.waveformCanvas, peaks, (els.audioEl.currentTime || 0) / dur, 0);
  });
  document.addEventListener('soundlab-modechange', () => {
    if (state.activeClip) {
      els.clipDeliveryNote.textContent = window.SoundLab?.isSimple()
        ? state.activeClip.simpleNote
        : state.activeClip.deliveryNote;
    }
  });

  // Load cleared clips manifest
  try {
    const res = await fetch('assets/clips/clips-manifest.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.manifest = await res.json();
    renderClipList(state.manifest.clips);
    renderModelCard(state.manifest.modelMetadata);
    updateTruthStrip();
    // Respect query param ?clip=... if linked from a companion demo
    const requested = new URLSearchParams(window.location.search).get('clip');
    const initial = state.manifest.clips.find((c) => c.id === requested) || state.manifest.clips[1] || state.manifest.clips[0];
    if (initial) await selectBundledClip(initial.id);
  } catch (err) {
    els.clipList.innerHTML = '<li><p class="file-error">Could not load clips manifest.</p></li>';
  }
}

init();

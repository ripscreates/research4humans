/**
 * Dedicated ES Module Web Worker for Sound Lab / Vocal Affect Dial.
 *
 * Keeps all acoustic DSP and optional ONNX neural inference off the main UI
 * thread and audio render thread.
 *
 * Model: onnx-community/Speech-Emotion-Classification-ONNX (Apache-2.0)
 * Base: prithivMLmods/Speech-Emotion-Classification (facebook/wav2vec2-base-960h)
 * Provider strategy (Modern Web Guidance custom-ml-model-inference):
 *   1. Check navigator.gpu.requestAdapter() and adapter.features.has('shader-f16').
 *   2. Prefer WebGPU ('q4f16' if shader-f16 else 'q4') when available and not forced to WASM.
 *   3. Automatically fall back to WASM/CPU ('q8') if WebGPU is absent or fails at load/runtime.
 *   4. Always run deterministic DSP signal-quality gate (silence / low_signal / clipping)
 *      before returning any affect coordinate.
 *   5. In Reduced Acoustic Mode, emit honest acoustic activation + pitch movement proxies
 *      ONLY (valence is explicitly null, never fabricated from loudness or pitch).
 */

const MODEL_ID = 'onnx-community/Speech-Emotion-Classification-ONNX';
const MODEL_VERSION = 'wav2vec2-base-ser-onnx@apache-2.0';
const TRANSFORMERS_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0/+esm';
const TARGET_SR = 16000;

// Documented provisional circumplex projection matching clips-manifest.json
const CIRCUMPLEX_ANCHORS = {
  ANG: [-0.75, 0.82],
  CAL: [0.55, -0.62],
  DIS: [-0.72, 0.18],
  FEA: [-0.68, 0.74],
  HAP: [0.85, 0.65],
  NEU: [0.00, -0.18],
  SAD: [-0.72, -0.66],
  SUR: [0.25, 0.88]
};

let pipe = null;
let activeProvider = null;
let activeDtype = null;
let loadingPromise = null;
let inferenceQueue = Promise.resolve();

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function estimateF0Autocorr(frame, sr = TARGET_SR) {
  let sumSq = 0;
  for (let i = 0; i < frame.length; i++) sumSq += frame[i] * frame[i];
  const rms = Math.sqrt(sumSq / frame.length);
  if (rms < 0.015) return null;

  const n = frame.length;
  const windowed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
    windowed[i] = frame[i] * w;
  }

  let r0 = 0;
  for (let i = 0; i < n; i++) r0 += windowed[i] * windowed[i];
  if (r0 <= 1e-9) return null;

  const minLag = Math.floor(sr / 380);
  const maxLag = Math.min(Math.floor(sr / 75), n - 1);
  if (maxLag <= minLag) return null;

  let bestLag = -1;
  let bestVal = 0;
  for (let lag = minLag; lag < maxLag; lag++) {
    let acc = 0;
    for (let i = 0; i < n - lag; i++) {
      acc += windowed[i] * windowed[i + lag];
    }
    const norm = acc / r0;
    if (norm > bestVal) {
      bestVal = norm;
      bestLag = lag;
    }
  }
  if (bestVal < 0.35 || bestLag <= 0) return null;
  return sr / bestLag;
}

function analyzeAcousticWindow(samples, sr = TARGET_SR) {
  const n = samples.length;
  if (!n) {
    return {
      rms: 0,
      rmsDb: -120,
      peak: 0,
      clipRatio: 0,
      speechRatio: 0,
      f0Hz: null,
      f0IqrHz: 0,
      activation: -1,
      pitchMovement: -1,
      status: 'silence'
    };
  }

  let sumSq = 0;
  let peak = 0;
  let clipped = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(samples[i]);
    sumSq += samples[i] * samples[i];
    if (a > peak) peak = a;
    if (a >= 0.985) clipped++;
  }
  const rms = Math.sqrt(sumSq / n);
  const rmsDb = 20 * Math.log10(Math.max(rms, 1e-7));
  const clipRatio = clipped / n;

  const frameLen = Math.floor(0.04 * sr);
  const hopLen = Math.floor(0.02 * sr);
  const f0Vals = [];
  const zcrVals = [];
  let activeFrames = 0;
  let totalFrames = 0;

  for (let start = 0; start + frameLen <= n; start += hopLen) {
    totalFrames++;
    let fSum = 0;
    for (let j = 0; j < frameLen; j++) {
      const s = samples[start + j];
      fSum += s * s;
    }
    const fRms = Math.sqrt(fSum / frameLen);
    if (fRms >= 0.015) {
      activeFrames++;
      const sub = samples.subarray(start, start + frameLen);
      const f0 = estimateF0Autocorr(sub, sr);
      if (f0 !== null) f0Vals.push(f0);

      let crossings = 0;
      for (let j = 1; j < frameLen; j++) {
        if ((sub[j] >= 0) !== (sub[j - 1] >= 0)) crossings++;
      }
      zcrVals.push(crossings / (frameLen - 1));
    }
  }

  const speechRatio = activeFrames / Math.max(1, totalFrames);
  f0Vals.sort((a, b) => a - b);
  const medianF0 = f0Vals.length ? f0Vals[Math.floor(f0Vals.length / 2)] : null;
  let f0Iqr = 0;
  if (f0Vals.length >= 4) {
    const q1 = f0Vals[Math.floor(f0Vals.length * 0.25)];
    const q3 = f0Vals[Math.floor(f0Vals.length * 0.75)];
    f0Iqr = q3 - q1;
  }
  const meanZcr = zcrVals.length
    ? zcrVals.reduce((acc, v) => acc + v, 0) / zcrVals.length
    : 0;

  let status = 'usable';
  if (rms < 0.008 || speechRatio < 0.14) {
    status = 'silence';
  } else if (clipRatio > 0.03) {
    status = 'clipping';
  } else if (rms < 0.018 || speechRatio < 0.25) {
    status = 'low_signal';
  }

  const activation = clamp((rmsDb + 25.0) / 13.0, -1.0, 1.0);
  const pitchMovement = clamp((f0Iqr / 35.0) - 0.5 + (meanZcr - 0.12) * 1.4, -1.0, 1.0);

  return {
    rms: Number(rms.toFixed(5)),
    rmsDb: Number(rmsDb.toFixed(1)),
    peak: Number(peak.toFixed(4)),
    clipRatio: Number(clipRatio.toFixed(5)),
    speechRatio: Number(speechRatio.toFixed(3)),
    f0Hz: medianF0 !== null ? Number(medianF0.toFixed(1)) : null,
    f0IqrHz: Number(f0Iqr.toFixed(1)),
    activation: Number(activation.toFixed(3)),
    pitchMovement: Number(pitchMovement.toFixed(3)),
    status
  };
}

async function detectWebGpuSupport() {
  if (!('gpu' in navigator)) return { available: false, supportsF16: false };
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return { available: false, supportsF16: false };
    return {
      available: true,
      supportsF16: adapter.features.has('shader-f16')
    };
  } catch {
    return { available: false, supportsF16: false };
  }
}

async function loadPipeline(preference = 'auto') {
  if (pipe) {
    return { pipe, provider: activeProvider, dtype: activeDtype };
  }
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    self.postMessage({
      type: 'model-status',
      state: 'loading',
      message: 'Loading Transformers.js runtime in background worker...'
    });

    const transformers = await import(TRANSFORMERS_CDN);
    const { pipeline, env } = transformers;
    env.allowLocalModels = false;
    env.useBrowserCache = true;

    const gpuInfo = preference === 'wasm'
      ? { available: false, supportsF16: false }
      : await detectWebGpuSupport();

    const candidates = [];
    if (gpuInfo.available && preference !== 'wasm') {
      candidates.push({
        device: 'webgpu',
        dtype: gpuInfo.supportsF16 ? 'q4f16' : 'q4'
      });
    }
    candidates.push({ device: 'wasm', dtype: 'q8' });

    let lastErr = null;
    for (const candidate of candidates) {
      try {
        self.postMessage({
          type: 'model-status',
          state: 'loading',
          message: `Downloading quantized model (${candidate.device.toUpperCase()} / ${candidate.dtype})...`
        });

        const loaded = await pipeline('audio-classification', MODEL_ID, {
          device: candidate.device,
          dtype: candidate.dtype,
          progress_callback: (info) => {
            if (info && typeof info.progress === 'number') {
              self.postMessage({
                type: 'model-progress',
                percent: Math.round(info.progress),
                file: info.file || 'model',
                status: info.status || 'downloading'
              });
            }
          }
        });

        pipe = loaded;
        activeProvider = candidate.device;
        activeDtype = candidate.dtype;
        self.postMessage({
          type: 'model-ready',
          modelId: MODEL_ID,
          modelVersion: MODEL_VERSION,
          provider: activeProvider,
          dtype: activeDtype
        });
        return { pipe, provider: activeProvider, dtype: activeDtype };
      } catch (err) {
        lastErr = err;
        self.postMessage({
          type: 'model-status',
          state: 'fallback',
          message: `${candidate.device.toUpperCase()} unavailable (${err.message || 'init failed'}), switching to WASM CPU fallback...`
        });
      }
    }

    loadingPromise = null;
    throw lastErr || new Error('Could not load browser speech-affect model.');
  })();

  return loadingPromise;
}

async function runNeuralInference(samples) {
  const { pipe: activePipe } = await loadPipeline('auto');
  const t0 = performance.now();
  let scores;
  try {
    scores = await activePipe(samples, { top_k: 8 });
  } catch (err) {
    // If WebGPU fails mid-session (e.g. device lost), transparently drop to WASM fallback.
    if (activeProvider === 'webgpu') {
      pipe = null;
      loadingPromise = null;
      const fallback = await loadPipeline('wasm');
      scores = await fallback.pipe(samples, { top_k: 8 });
    } else {
      throw err;
    }
  }
  const latencyMs = Number((performance.now() - t0).toFixed(1));

  let valence = 0;
  let arousal = 0;
  let totalProb = 0;
  const ranked = [];

  for (const item of scores) {
    const label = String(item.label || '').toUpperCase().slice(0, 3);
    const prob = Number(item.score || 0);
    ranked.push({ label, prob: Number(prob.toFixed(3)) });
    const anchor = CIRCUMPLEX_ANCHORS[label];
    if (anchor) {
      valence += prob * anchor[0];
      arousal += prob * anchor[1];
      totalProb += prob;
    }
  }
  if (totalProb > 0 && Math.abs(totalProb - 1) > 0.05) {
    valence /= totalProb;
    arousal /= totalProb;
  }

  return {
    valence: Number(clamp(valence, -1, 1).toFixed(3)),
    arousal: Number(clamp(arousal, -1, 1).toFixed(3)),
    topClasses: ranked.slice(0, 3),
    latencyMs,
    provider: activeProvider,
    dtype: activeDtype
  };
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || !data.type) return;

  if (data.type === 'init-model') {
    inferenceQueue = inferenceQueue.then(async () => {
      try {
        await loadPipeline(data.preference || 'auto');
      } catch (err) {
        self.postMessage({
          type: 'model-error',
          message: err?.message || 'Unable to load in-browser ONNX model.'
        });
      }
    });
    return;
  }

  if (data.type === 'analyze-window') {
    inferenceQueue = inferenceQueue.then(async () => {
      const { requestId, samples, windowStartMs, windowEndMs, mode } = data;
      const pcm = samples instanceof Float32Array ? samples : new Float32Array(samples);
      const dsp = analyzeAcousticWindow(pcm, TARGET_SR);

      const baseOutput = {
        type: 'window-result',
        requestId,
        windowStartMs,
        windowEndMs,
        status: dsp.status,
        rmsDb: dsp.rmsDb,
        speechRatio: dsp.speechRatio,
        clipRatio: dsp.clipRatio,
        f0Hz: dsp.f0Hz,
        f0IqrHz: dsp.f0IqrHz,
        activation: dsp.activation,
        pitchMovement: dsp.pitchMovement,
        valence: null,
        arousal: null,
        topClasses: [],
        modeUsed: mode,
        modelVersion: mode === 'live-model' ? MODEL_VERSION : 'acoustic-dsp-v1',
        provider: mode === 'live-model' ? (activeProvider || 'unloaded') : 'worker-dsp',
        latencyMs: 0
      };

      // UX-03: Silence, low_signal, or clipping must emit a no-estimate state.
      if (dsp.status !== 'usable') {
        self.postMessage(baseOutput);
        return;
      }

      // Reduced Acoustic Mode: emit activation & pitch movement proxies only, NEVER fake valence.
      if (mode !== 'live-model') {
        self.postMessage(baseOutput);
        return;
      }

      try {
        const res = await runNeuralInference(pcm);
        self.postMessage({
          ...baseOutput,
          valence: res.valence,
          arousal: res.arousal,
          topClasses: res.topClasses,
          provider: res.provider,
          dtype: res.dtype,
          latencyMs: res.latencyMs
        });
      } catch (err) {
        self.postMessage({
          ...baseOutput,
          status: 'model_error',
          errorMessage: err?.message || 'Model inference error'
        });
      }
    });
  }
});

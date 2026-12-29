/**
 * Modular Sound Lab Audio Engine, Local File Validator (V2), Smoother, and 2D Dial Renderer.
 *
 * Follows Section 5 of the Vocal Affect Dial specification:
 *   Clip/File Source -> Validator -> Playback Engine + Clock -> Rolling Window (2s, 0.5s hop)
 *   -> Worker Bridge -> Signal-Quality Gate + Smoother -> Dial Renderer.
 */

export const MAX_LOCAL_FILE_BYTES = 300 * 1024 * 1024; // 300 MB (Spec FILE-01)
export const MAX_LOCAL_DURATION_SEC = 5 * 60;          // 5:00 (Spec FILE-01)
export const TARGET_SR = 16000;
export const WINDOW_SEC = 2.0;
export const DEFAULT_HOP_SEC = 0.5;
export const REDUCED_HOP_SEC = 1.0;

const SUPPORTED_EXT_RE = /\.(wav|mp3|ogg|oga|m4a|aac|flac|webm|opus)$/i;

/**
 * Validate a user-selected local audio file entirely inside the browser.
 * Never uploads, never silently truncates, returns explicit error messages.
 */
export async function validateLocalAudioFile(file) {
  if (!file) {
    return { ok: false, error: 'No audio file was selected.' };
  }
  if (file.size === 0) {
    return { ok: false, error: 'This file is empty (0 bytes) and cannot be analyzed.' };
  }
  if (file.size > MAX_LOCAL_FILE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      error: `File size (${mb} MB) exceeds the 300 MB local browser safety limit. Choose a shorter or smaller file.`
    };
  }

  const looksAudio = (file.type && file.type.startsWith('audio/')) || SUPPORTED_EXT_RE.test(file.name || '');
  if (!looksAudio) {
    return {
      ok: false,
      error: 'Unsupported file type. Choose a standard audio file such as WAV, MP3, OGG, M4A, FLAC, or WebM.'
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const durationSec = await probeAudioDuration(objectUrl);
    if (!Number.isFinite(durationSec) || durationSec <= 0) {
      URL.revokeObjectURL(objectUrl);
      return {
        ok: false,
        error: 'This browser could not decode the audio codec in that file. Try WAV, MP3, or OGG.'
      };
    }
    if (durationSec > MAX_LOCAL_DURATION_SEC + 0.5) {
      URL.revokeObjectURL(objectUrl);
      return {
        ok: false,
        error: `Audio duration (${formatTime(durationSec)}) exceeds the 5:00 local limit. Files are not silently truncated.`
      };
    }
    return {
      ok: true,
      objectUrl,
      durationSec,
      sizeMb: Number((file.size / (1024 * 1024)).toFixed(2)),
      mimeType: file.type || 'audio/unknown'
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    return {
      ok: false,
      error: err?.message || 'Could not read audio metadata in this browser.'
    };
  }
}

function probeAudioDuration(url) {
  return new Promise((resolve, reject) => {
    const el = new Audio();
    el.preload = 'metadata';
    const cleanup = () => {
      el.onloadedmetadata = null;
      el.onerror = null;
      el.src = '';
    };
    el.onloadedmetadata = () => {
      const dur = el.duration;
      cleanup();
      resolve(dur);
    };
    el.onerror = () => {
      cleanup();
      reject(new Error('This browser cannot play or decode that audio format.'));
    };
    el.src = url;
  });
}

export function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Bounded 16 kHz mono ring buffer for streaming local audio capture.
 * Avoids holding full decoded PCM copies of 300 MB files in memory at once.
 */
export class BoundedAudioRingBuffer {
  constructor(windowSec = WINDOW_SEC, sampleRate = TARGET_SR) {
    this.sampleRate = sampleRate;
    this.capacity = Math.round(windowSec * sampleRate);
    this.buffer = new Float32Array(this.capacity);
    this.writeIndex = 0;
    this.filled = 0;
  }

  clear() {
    this.buffer.fill(0);
    this.writeIndex = 0;
    this.filled = 0;
  }

  pushResampled(inputMono, inputSampleRate) {
    if (!inputMono || !inputMono.length) return;
    const ratio = inputSampleRate / this.sampleRate;
    const outLen = Math.max(1, Math.floor(inputMono.length / ratio));
    for (let i = 0; i < outLen; i++) {
      const srcIdx = Math.min(inputMono.length - 1, Math.floor(i * ratio));
      this.buffer[this.writeIndex] = inputMono[srcIdx];
      this.writeIndex = (this.writeIndex + 1) % this.capacity;
      if (this.filled < this.capacity) this.filled++;
    }
  }

  readWindow() {
    const out = new Float32Array(this.filled);
    if (this.filled === 0) return out;
    const start = (this.writeIndex - this.filled + this.capacity) % this.capacity;
    const firstPart = Math.min(this.filled, this.capacity - start);
    out.set(this.buffer.subarray(start, start + firstPart), 0);
    if (firstPart < this.filled) {
      out.set(this.buffer.subarray(0, this.filled - firstPart), firstPart);
    }
    return out;
  }
}

/**
 * Decode a short preloaded clip into a 16 kHz mono Float32Array for instant seek-aligned windows.
 */
export async function decodeClipTo16kMono(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch audio clip (${res.status})`);
  const arr = await res.arrayBuffer();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  try {
    const decoded = await ctx.decodeAudioData(arr);
    const mono = mixToMono(decoded);
    return linearResample(mono, decoded.sampleRate, TARGET_SR);
  } finally {
    ctx.close().catch(() => {});
  }
}

export function mixToMono(audioBuffer) {
  const len = audioBuffer.length;
  const ch = audioBuffer.numberOfChannels;
  if (ch === 1) return new Float32Array(audioBuffer.getChannelData(0));
  const out = new Float32Array(len);
  for (let c = 0; c < ch; c++) {
    const data = audioBuffer.getChannelData(c);
    for (let i = 0; i < len; i++) out[i] += data[i] / ch;
  }
  return out;
}

export function linearResample(samples, fromSr, toSr) {
  if (fromSr === toSr) return samples;
  const ratio = fromSr / toSr;
  const outLen = Math.max(1, Math.floor(samples.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const i1 = Math.min(samples.length - 1, i0 + 1);
    const frac = pos - i0;
    out[i] = samples[i0] * (1 - frac) + samples[i1] * frac;
  }
  return out;
}

export function sliceWindowAtTime(pcm16k, currentTimeSec, windowSec = WINDOW_SEC) {
  const endIdx = Math.min(pcm16k.length, Math.max(0, Math.round(currentTimeSec * TARGET_SR)));
  const startIdx = Math.max(0, endIdx - Math.round(windowSec * TARGET_SR));
  return {
    samples: pcm16k.slice(startIdx, endIdx),
    windowStartMs: Math.round((startIdx / TARGET_SR) * 1000),
    windowEndMs: Math.round((endIdx / TARGET_SR) * 1000)
  };
}

/**
 * Exponential smoother + fading trail buffer.
 * Clears current point on silence/low_signal/clipping/seek so stale points never freeze.
 */
export class AffectSmoother {
  constructor(alpha = 0.36, maxTrail = 14) {
    this.alpha = alpha;
    this.maxTrail = maxTrail;
    this.reset();
  }

  reset() {
    this.current = null;
    this.trail = [];
    this.status = 'ready';
  }

  pushEstimate({ x, y, status, tMs }) {
    this.status = status;
    if (status !== 'usable' || x === null || y === null || Number.isNaN(x) || Number.isNaN(y)) {
      this.current = null;
      return { current: null, trail: this.trail, status };
    }
    if (!this.current) {
      this.current = { x, y, tMs };
    } else {
      this.current = {
        x: this.current.x + this.alpha * (x - this.current.x),
        y: this.current.y + this.alpha * (y - this.current.y),
        tMs
      };
    }
    this.trail.push({ x: this.current.x, y: this.current.y, tMs });
    if (this.trail.length > this.maxTrail) {
      this.trail.shift();
    }
    return { current: this.current, trail: this.trail, status };
  }
}

/**
 * 2D Vocal Affect / Acoustic Proxy Dial Canvas Renderer.
 * Communicates position via explicit coordinates, quadrant labels, shape cues,
 * and fading history trail (never color alone).
 */
export class DialRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'sample-trace'; // 'live-model' | 'sample-trace' | 'reduced-acoustic'
    this.state = { current: null, trail: [], status: 'ready' };
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.resize();
  }

  setMode(mode) {
    this.mode = mode;
    this.draw();
  }

  setState(state) {
    this.state = state;
    this.draw();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const size = Math.max(240, Math.round(Math.min(rect.width || 380, rect.height || 380)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(size * dpr);
    this.canvas.height = Math.round(size * dpr);
    this.size = size;
    this.dpr = dpr;
    this.draw();
  }

  readTokens() {
    const cs = getComputedStyle(document.documentElement);
    const get = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
    return {
      ink: get('--ink', '#1b242c'),
      muted: get('--muted', '#53616d'),
      rule: get('--rule-strong', '#b8a99a'),
      surface: get('--surface', '#fffdf9'),
      accent: get('--accent', '#136870'),
      coral: get('--coral', '#be3d24'),
      q1: get('--dial-q1', 'rgba(23,138,146,0.2)'),
      q2: get('--dial-q2', 'rgba(212,88,59,0.2)'),
      q3: get('--dial-q3', 'rgba(102,135,118,0.19)'),
      q4: get('--dial-q4', 'rgba(114,128,146,0.18)')
    };
  }

  draw() {
    const ctx = this.ctx;
    const dpr = this.dpr || 1;
    const s = this.size || 360;
    const tok = this.readTokens();

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, s, s);

    const cx = s / 2;
    const cy = s / 2;
    const compact = s < 320;
    const r = s * (compact ? 0.31 : 0.35);

    const isAcousticOnly = this.mode === 'reduced-acoustic';

    // Soft four-quadrant circular backdrop
    const quads = [
      { start: -Math.PI / 2, end: 0, fill: tok.q1 },
      { start: Math.PI, end: 1.5 * Math.PI, fill: tok.q2 },
      { start: Math.PI / 2, end: Math.PI, fill: tok.q3 },
      { start: 0, end: Math.PI / 2, fill: tok.q4 }
    ];
    for (const q of quads) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, q.start, q.end);
      ctx.closePath();
      ctx.fillStyle = q.fill;
      ctx.fill();
    }

    // Concentric dashed rings (matches spec i1_schematic.png)
    ctx.strokeStyle = tok.rule;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    for (const frac of [0.33, 0.66, 1.0]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Axes
    ctx.beginPath();
    ctx.moveTo(cx - r - 10, cy);
    ctx.lineTo(cx + r + 10, cy);
    ctx.moveTo(cx, cy - r - 10);
    ctx.lineTo(cx, cy + r + 10);
    ctx.strokeStyle = tok.rule;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Axis endpoint dots
    const dotPts = [
      [cx, cy - r, tok.accent],
      [cx, cy + r, tok.muted],
      [cx - r, cy, tok.coral],
      [cx + r, cy, tok.accent]
    ];
    for (const [dx, dy, col] of dotPts) {
      ctx.beginPath();
      ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }

    // Explicit axis labels (truthfully switched in Reduced Acoustic Mode)
    ctx.fillStyle = tok.ink;
    ctx.font = `700 ${compact ? 10 : 11}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const topLabel = isAcousticOnly ? 'HIGHER ACTIVATION' : 'HIGHER AROUSAL';
    const bottomLabel = isAcousticOnly ? 'LOWER ACTIVATION' : 'LOWER AROUSAL';
    const leftLabel = isAcousticOnly ? 'STEADY' : 'UNPLEASANT';
    const rightLabel = isAcousticOnly ? 'WIDE PITCH' : 'PLEASANT';

    ctx.fillText(topLabel, cx, Math.max(14, cy - r - 22));
    ctx.fillText(bottomLabel, cx, Math.min(s - 14, cy + r + 22));

    ctx.save();
    ctx.font = `700 ${compact ? 9.5 : 10.5}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(leftLabel, 6, cy - (compact ? 15 : 14));
    ctx.textAlign = 'right';
    ctx.fillText(rightLabel, s - 6, cy - (compact ? 15 : 14));
    ctx.restore();

    // Center "near neutral / baseline" hint
    ctx.fillStyle = tok.muted;
    ctx.font = '600 10px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(isAcousticOnly ? 'mid' : 'near neutral', cx + 6, cy + 12);

    // Draw fading trail (non-color size progression + dashed path)
    const { current, trail, status } = this.state;
    const mapPt = (pt) => {
      // Clamp vector inside unit circle
      const mag = Math.hypot(pt.x, pt.y);
      const nx = mag > 1 ? pt.x / mag : pt.x;
      const ny = mag > 1 ? pt.y / mag : pt.y;
      return {
        px: cx + nx * r * 0.92,
        py: cy - ny * r * 0.92
      };
    };

    if (trail && trail.length > 1) {
      const mapped = trail.map(mapPt);
      for (let i = 1; i < mapped.length; i++) {
        const frac = i / mapped.length;
        ctx.beginPath();
        ctx.moveTo(mapped[i - 1].px, mapped[i - 1].py);
        ctx.lineTo(mapped[i].px, mapped[i].py);
        ctx.strokeStyle = tok.coral;
        ctx.globalAlpha = current ? 0.16 + frac * 0.65 : 0.12 + frac * 0.25;
        ctx.lineWidth = 1.5 + frac * 2.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Trail breadcrumb dots
        ctx.beginPath();
        ctx.arc(mapped[i - 1].px, mapped[i - 1].py, 2 + frac * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = tok.coral;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Current active marker OR truthful no-estimate ring
    if (current && status === 'usable') {
      const { px, py } = mapPt(current);
      // Outer soft halo
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fillStyle = tok.coral;
      ctx.globalAlpha = 0.22;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Distinct marker shape: circle for Model/Sample, diamond for Reduced Acoustic Proxy
      ctx.beginPath();
      if (isAcousticOnly) {
        ctx.moveTo(px, py - 10);
        ctx.lineTo(px + 10, py);
        ctx.lineTo(px, py + 10);
        ctx.lineTo(px - 10, py);
        ctx.closePath();
      } else {
        ctx.arc(px, py, 9, 0, Math.PI * 2);
      }
      ctx.fillStyle = tok.coral;
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = tok.surface;
      ctx.stroke();

      // Inner center dot for high-contrast clarity
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = tok.surface;
      ctx.fill();
    } else if (status === 'silence' || status === 'low_signal' || status === 'clipping') {
      // Truthful no-estimate overlay badge in center
      ctx.save();
      ctx.fillStyle = tok.surface;
      ctx.globalAlpha = 0.92;
      const bw = 178;
      const bh = 36;
      ctx.beginPath();
      ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 18);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = tok.rule;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = tok.ink;
      ctx.font = '700 11px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = status === 'silence'
        ? 'SILENCE: NO ESTIMATE'
        : status === 'clipping'
          ? 'CLIPPING: NO ESTIMATE'
          : 'LOW SIGNAL: NO ESTIMATE';
      ctx.fillText(label, cx, cy);
      ctx.restore();
    }

    ctx.restore();
  }
}

/**
 * Draw waveform bars with playback head and optional rolling 2-second window highlight.
 */
export function drawWaveform(canvas, peaks, progressFrac, windowFrac = 0) {
  if (!canvas || !peaks || !peaks.length) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(200, Math.round(rect.width || 400));
  const h = Math.max(44, Math.round(rect.height || 54));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const cs = getComputedStyle(document.documentElement);
  const accent = cs.getPropertyValue('--accent').trim() || '#136870';
  const coral = cs.getPropertyValue('--coral').trim() || '#be3d24';
  const rule = cs.getPropertyValue('--rule-strong').trim() || '#b8a99a';

  ctx.save();
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const playX = Math.max(0, Math.min(w, progressFrac * w));

  // Highlight active 2-second rolling analysis window behind playhead
  if (windowFrac > 0 && progressFrac > 0) {
    const winW = Math.min(playX, windowFrac * w);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(playX - winW, 0, winW, h);
    ctx.globalAlpha = 1;
  }

  const step = w / peaks.length;
  const midY = h / 2;
  const barW = Math.max(1.5, step * 0.62);

  for (let i = 0; i < peaks.length; i++) {
    const x = i * step + step * 0.19;
    const amp = Math.max(0.05, Math.min(1, peaks[i]));
    const bh = amp * (h * 0.78);
    ctx.fillStyle = x <= playX ? accent : rule;
    ctx.globalAlpha = x <= playX ? 0.92 : 0.55;
    ctx.beginPath();
    ctx.roundRect(x, midY - bh / 2, barW, bh, 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Playhead line
  ctx.beginPath();
  ctx.moveTo(playX, 3);
  ctx.lineTo(playX, h - 3);
  ctx.strokeStyle = coral;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.restore();
}

(function () {
  "use strict";

  const DATA = window.MOTION_TRACE_DATA;
  if (!DATA) {
    console.error("Motion-Trace measured data bundle missing.");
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

  const analysis = DATA.analysis;
  const pts = analysis.points;

  const state = {
    colorMode: "pressure", // pressure | speed | order | raster
    cursor: pts.length,
    playing: false,
    timer: null,
  };

  const strokeSvg = document.getElementById("stroke-svg");
  const profileSvg = document.getElementById("profile-svg");
  const scrubber = document.getElementById("point-scrubber");
  const scrubberVal = document.getElementById("scrubber-val");
  const playBtn = document.getElementById("play-replay-btn");
  const pointReadout = document.getElementById("point-readout");
  const modeBtns = Array.from(document.querySelectorAll(".viz-btn"));

  scrubber.min = 2;
  scrubber.max = pts.length;
  scrubber.value = pts.length;

  function lerpColor(c1, c2, t) {
    const cl = Math.max(0, Math.min(1, t));
    const r = Math.round(c1[0] + (c2[0] - c1[0]) * cl);
    const g = Math.round(c1[1] + (c2[1] - c1[1]) * cl);
    const b = Math.round(c1[2] + (c2[2] - c1[2]) * cl);
    return `rgb(${r},${g},${b})`;
  }

  function segmentColor(p, idx) {
    if (state.colorMode === "raster") return "#1e293b";
    if (state.colorMode === "pressure") {
      const t = p.pressure / Math.max(analysis.pressure_stats.max, 1);
      return lerpColor([148, 163, 184], [15, 118, 110], t);
    }
    if (state.colorMode === "speed") {
      const t = p.speed / Math.max(analysis.speed_stats.max, 1);
      return lerpColor([49, 46, 129], [217, 119, 6], t);
    }
    const t = idx / Math.max(pts.length - 1, 1);
    return lerpColor([37, 99, 235], [225, 29, 72], t);
  }

  function renderKpis() {
    document.getElementById("kpi-points").textContent = `${analysis.point_count}`;
    document.getElementById("kpi-path").textContent = `${analysis.total_path_length.toFixed(1)} px`;
    document.getElementById("kpi-pressure").textContent = `${analysis.pressure_stats.min} to ${analysis.pressure_stats.max}`;
    document.getElementById("kpi-dwells").textContent = `${analysis.speed_stats.zero_speed_dwell_count}`;
  }

  function renderStrokeCanvas() {
    strokeSvg.innerHTML = "";
    const W = 440, H = 340;
    const pad = 38;
    const bb = analysis.bounding_box;
    const scale = Math.min((W - pad * 2) / Math.max(bb.width, 1), (H - pad * 2) / Math.max(bb.height, 1));
    const offX = (W - bb.width * scale) / 2;
    const offY = (H - bb.height * scale) / 2;

    const sx = (x) => offX + (x - bb.min_x) * scale;
    const sy = (y) => offY + (y - bb.min_y) * scale;

    // Subtle notebook dot grid inside canvas
    strokeSvg.appendChild(el("rect", { x: 4, y: 4, width: W - 8, height: H - 8, rx: 10, fill: "#fbfdfb", stroke: "#c9ddd5" }));
    for (let gx = 28; gx < W - 16; gx += 28) {
      for (let gy = 28; gy < H - 16; gy += 28) {
        strokeSvg.appendChild(el("circle", { cx: gx, cy: gy, r: "1", fill: "#cbd5e1" }));
      }
    }

    const visibleCount = state.colorMode === "raster" ? pts.length : state.cursor;

    // Ghost full path underneath during replay
    if (state.colorMode !== "raster") {
      const ghostPts = pts.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");
      strokeSvg.appendChild(el("polyline", {
        points: ghostPts, fill: "none", stroke: "#cbd5e1", "stroke-width": "2", "stroke-dasharray": "4,4"
      }));
    }

    // Draw segments up to cursor
    for (let i = 1; i < visibleCount; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const strokeW = state.colorMode === "raster"
        ? 5.5
        : Math.max(2.5, (b.width / 27) * 14);
      strokeSvg.appendChild(el("line", {
        x1: sx(a.x).toFixed(1),
        y1: sy(a.y).toFixed(1),
        x2: sx(b.x).toFixed(1),
        y2: sy(b.y).toFixed(1),
        stroke: segmentColor(b, i),
        "stroke-width": strokeW.toFixed(1),
        "stroke-linecap": "round",
      }));
    }

    // Start marker and active pen nib cursor (hidden in flat raster view!)
    if (state.colorMode !== "raster") {
      const first = pts[0];
      const cur = pts[visibleCount - 1];
      strokeSvg.appendChild(el("circle", { cx: sx(first.x), cy: sy(first.y), r: "6", fill: "#2563eb", stroke: "#ffffff", "stroke-width": "2" }));
      strokeSvg.appendChild(el("text", { x: sx(first.x) + 10, y: sy(first.y) + 4, fill: "#1d4ed8", "font-size": "11", "font-weight": "700" }, "Start (1)"));

      strokeSvg.appendChild(el("circle", { cx: sx(cur.x), cy: sy(cur.y), r: "7.5", fill: "#e11d48", stroke: "#ffffff", "stroke-width": "2.2" }));
      strokeSvg.appendChild(el("text", {
        x: Math.min(sx(cur.x) + 10, W - 75), y: Math.max(sy(cur.y) - 8, 22),
        fill: "#be123c", "font-size": "11", "font-weight": "700"
      }, `Nib (#${cur.index})`));
    } else {
      strokeSvg.appendChild(el("rect", { x: 18, y: H - 42, width: W - 36, height: 26, rx: 8, fill: "#1e293b", opacity: "0.9" }));
      strokeSvg.appendChild(el("text", {
        x: W / 2, y: H - 25, "text-anchor": "middle", fill: "#ffffff", "font-size": "11.5", "font-weight": "600"
      }, isEli5()
        ? "Flat Raster Picture: Can you tell where the pen started, paused, or pressed harder?"
        : "Flattened Raster Silhouette: Order, pressure (0 to 187), speed, and dwell pauses are erased"));
    }
  }

  function renderProfileChart() {
    profileSvg.innerHTML = "";
    const W = 500, H = 275;
    const pad = { l: 46, r: 44, t: 22, b: 36 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    const xOf = (idx) => pad.l + ((idx - 1) / Math.max(pts.length - 1, 1)) * pw;
    const yPress = (v) => pad.t + ph - (v / 200) * ph;
    const ySpeed = (v) => pad.t + ph - (v / 7) * ph;

    profileSvg.appendChild(el("rect", { x: pad.l, y: pad.t, width: pw, height: ph, rx: 6, fill: "#ffffff", stroke: "#c9ddd5" }));

    [0, 50, 100, 150, 200].forEach((p) => {
      profileSvg.appendChild(el("line", { x1: pad.l, x2: W - pad.r, y1: yPress(p), y2: yPress(p), stroke: "#f0f7f4" }));
      profileSvg.appendChild(el("text", {
        x: pad.l - 7, y: yPress(p) + 4, "text-anchor": "end", fill: "#0f766e", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${p}`));
    });

    [0, 2, 4, 6].forEach((sp) => {
      profileSvg.appendChild(el("text", {
        x: W - pad.r + 7, y: ySpeed(sp) + 4, "text-anchor": "start", fill: "#c2410c", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `${sp}`));
    });

    [1, 12, 24, 36, 49].forEach((idx) => {
      profileSvg.appendChild(el("text", {
        x: xOf(idx), y: H - 14, "text-anchor": "middle", fill: "#567068", "font-size": "10", "font-family": "IBM Plex Mono, monospace"
      }, `#${idx}`));
    });

    if (state.colorMode === "raster") {
      profileSvg.appendChild(el("text", {
        x: pad.l + pw / 2, y: pad.t + ph / 2, "text-anchor": "middle", fill: "#64748b", "font-size": "13", "font-weight": "700"
      }, isEli5() ? "No pressure or speed left in a flat picture!" : "Kinematic channels unavailable in static raster mode"));
      return;
    }

    // Pressure area fill
    const pPoly = [`${xOf(1).toFixed(1)},${yPress(0).toFixed(1)}`]
      .concat(pts.map((p) => `${xOf(p.index).toFixed(1)},${yPress(p.pressure).toFixed(1)}`))
      .concat([`${xOf(pts.length).toFixed(1)},${yPress(0).toFixed(1)}`])
      .join(" ");
    profileSvg.appendChild(el("polygon", { points: pPoly, fill: "#0f766e", "fill-opacity": "0.18", stroke: "#0f766e", "stroke-width": "2.2" }));

    // Speed line
    const sLine = pts.map((p) => `${xOf(p.index).toFixed(1)},${ySpeed(p.speed).toFixed(1)}`).join(" ");
    profileSvg.appendChild(el("polyline", { points: sLine, fill: "none", stroke: "#c2410c", "stroke-width": "2", "stroke-dasharray": "5,3" }));

    // Cursor vertical line
    const cur = pts[state.cursor - 1];
    profileSvg.appendChild(el("line", { x1: xOf(cur.index), x2: xOf(cur.index), y1: pad.t, y2: pad.t + ph, stroke: "#e11d48", "stroke-width": "1.6" }));
    profileSvg.appendChild(el("circle", { cx: xOf(cur.index), cy: yPress(cur.pressure), r: "5", fill: "#0f766e", stroke: "#ffffff", "stroke-width": "1.5" }));
    profileSvg.appendChild(el("circle", { cx: xOf(cur.index), cy: ySpeed(cur.speed), r: "4.5", fill: "#c2410c", stroke: "#ffffff", "stroke-width": "1.5" }));
  }

  function renderReadout() {
    const cur = pts[state.cursor - 1];
    scrubberVal.textContent = `Point ${cur.index} / ${pts.length}`;
    if (state.colorMode === "raster") {
      pointReadout.innerHTML = isEli5()
        ? `<strong>Static Picture View:</strong> You can only see the final black shape on the page. All 294 motion clues (pressure, speed, direction, and ${analysis.speed_stats.zero_speed_dwell_count} tiny pauses) disappeared!`
        : `<strong>Static Raster Audit:</strong> Flattening this 49-point trajectory discards 4 of 6 observable channels (point order, pressure ramp 0 to ${analysis.pressure_stats.max}, velocity profile, and ${analysis.speed_stats.zero_speed_dwell_count} zero-speed dwell points).`;
      return;
    }
    pointReadout.innerHTML = isEli5()
      ? `<strong>Pen Point #${cur.index} of ${pts.length}:</strong> Pressure <strong>${cur.pressure}</strong> (out of 187), Speed <strong>${cur.speed}</strong>, Stroke width <strong>${cur.width}</strong>, Distance traveled <strong>${cur.cum_dist} px</strong>.`
      : `<strong>Sample #${cur.index} / ${pts.length}:</strong> (x=${cur.x}, y=${cur.y}) · Pressure <strong>${cur.pressure}</strong> · Speed <strong>${cur.speed}</strong> · Direction <strong>${cur.direction}</strong> · Width <strong>${cur.width}</strong> · Cumulative path <strong>${cur.cum_dist} px</strong>.`;
  }

  function renderAll() {
    modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.viz === state.colorMode)));
    renderStrokeCanvas();
    renderProfileChart();
    renderReadout();
  }

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.colorMode = btn.dataset.viz;
      renderAll();
    });
  });

  scrubber.addEventListener("input", () => {
    if (state.colorMode === "raster") state.colorMode = "pressure";
    state.cursor = Number(scrubber.value);
    renderAll();
  });

  function stopReplay() {
    state.playing = false;
    if (state.timer) clearInterval(state.timer);
    state.timer = null;
    playBtn.textContent = isEli5() ? "Replay Pen Motion" : "Play Stroke Replay";
  }

  playBtn.addEventListener("click", () => {
    if (state.playing) {
      stopReplay();
      return;
    }
    if (state.colorMode === "raster") state.colorMode = "pressure";
    state.playing = true;
    state.cursor = 2;
    scrubber.value = 2;
    playBtn.textContent = "Pause Replay";
    renderAll();
    state.timer = setInterval(() => {
      state.cursor += 1;
      if (state.cursor > pts.length) {
        state.cursor = pts.length;
        scrubber.value = pts.length;
        renderAll();
        stopReplay();
        return;
      }
      scrubber.value = state.cursor;
      renderAll();
    }, 65);
  });

  /* ------------------------------------------------------------------
   * Phase 1 Dry-Lab Dual Replay: Human reMarkable vs Coordinate-Only Proxy
   * ------------------------------------------------------------------ */
  const dualHumanSvg = document.getElementById("dual-human-svg");
  const dualProxySvg = document.getElementById("dual-proxy-svg");
  const dualBtn = document.getElementById("dual-replay-btn");

  // Build deterministic uniform arc-length coordinate-only proxy mirroring batch_rmscene_ingester.py
  const proxyPts = (function buildProxy() {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    }
    const total = cum[cum.length - 1] || 1;
    const out = [];
    for (let k = 0; k < pts.length; k++) {
      const target = (k / (pts.length - 1)) * total;
      let si = 0;
      while (si < cum.length - 2 && cum[si + 1] < target) si++;
      const seg = Math.max(cum[si + 1] - cum[si], 1e-6);
      const t = Math.max(0, Math.min(1, (target - cum[si]) / seg));
      out.push({
        x: pts[si].x + t * (pts[si + 1].x - pts[si].x),
        y: pts[si].y + t * (pts[si + 1].y - pts[si].y),
      });
    }
    return out;
  })();

  const dualState = { cursor: pts.length, playing: false, timer: null };

  function renderDualCanvas(svg, pointList, isHuman) {
    if (!svg) return;
    svg.innerHTML = "";
    const W = 420, H = 260, pad = 28;
    const bb = analysis.bounding_box;
    const scale = Math.min((W - pad * 2) / Math.max(bb.width, 1), (H - pad * 2) / Math.max(bb.height, 1));
    const offX = (W - bb.width * scale) / 2;
    const offY = (H - bb.height * scale) / 2;
    const sx = (x) => offX + (x - bb.min_x) * scale;
    const sy = (y) => offY + (y - bb.min_y) * scale;

    svg.appendChild(el("rect", { x: 4, y: 4, width: W - 8, height: H - 8, rx: 10, fill: isHuman ? "#fbfdfb" : "#f8fafc", stroke: isHuman ? "#99f6e4" : "#cbd5e1" }));
    const ghost = pointList.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");
    svg.appendChild(el("polyline", { points: ghost, fill: "none", stroke: "#e2e8f0", "stroke-width": "2", "stroke-dasharray": "4,4" }));

    for (let i = 1; i < dualState.cursor; i++) {
      const a = pointList[i - 1];
      const b = pointList[i];
      const col = isHuman ? lerpColor([148, 163, 184], [15, 118, 110], b.pressure / Math.max(analysis.pressure_stats.max, 1)) : "#475569";
      const sw = isHuman ? Math.max(2.5, (b.width / 27) * 13) : 5.5;
      svg.appendChild(el("line", {
        x1: sx(a.x).toFixed(1), y1: sy(a.y).toFixed(1),
        x2: sx(b.x).toFixed(1), y2: sy(b.y).toFixed(1),
        stroke: col, "stroke-width": sw.toFixed(1), "stroke-linecap": "round"
      }));
      if (isHuman && b.speed === 0) {
        svg.appendChild(el("circle", { cx: sx(b.x), cy: sy(b.y), r: "3.5", fill: "#c2410c", opacity: "0.8" }));
      }
    }

    const cur = pointList[dualState.cursor - 1];
    svg.appendChild(el("circle", { cx: sx(cur.x), cy: sy(cur.y), r: "6.5", fill: isHuman ? "#e11d48" : "#64748b", stroke: "#ffffff", "stroke-width": "2" }));
    svg.appendChild(el("text", {
      x: 16, y: H - 14, fill: isHuman ? "#0f766e" : "#475569", "font-size": "11", "font-weight": "700"
    }, isHuman ? "Orange dots = real zero-speed dwell pauses" : "Uniform arc-length steps · zero dwell pauses"));
  }

  function renderDual() {
    renderDualCanvas(dualHumanSvg, pts, true);
    renderDualCanvas(dualProxySvg, proxyPts, false);
  }

  if (dualBtn) {
    dualBtn.addEventListener("click", () => {
      if (dualState.playing) {
        dualState.playing = false;
        clearInterval(dualState.timer);
        dualBtn.textContent = isEli5() ? "Play Side-by-Side Replay" : "Sync Dual Replay";
        return;
      }
      dualState.playing = true;
      dualState.cursor = 2;
      dualBtn.textContent = "Pause Dual Replay";
      renderDual();
      dualState.timer = setInterval(() => {
        dualState.cursor += 1;
        if (dualState.cursor > pts.length) {
          dualState.cursor = pts.length;
          renderDual();
          dualState.playing = false;
          clearInterval(dualState.timer);
          dualBtn.textContent = isEli5() ? "Play Side-by-Side Replay" : "Sync Dual Replay";
          return;
        }
        renderDual();
      }, 65);
    });
  }

  /* Populate corpus comparison audit table */
  const corpusTbody = document.getElementById("corpus-tbody");
  DATA.corpus_comparison.forEach((row) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${row.name}</strong><br><span style="font-size:12px;color:var(--muted)">${row.license}</span></td>
      <td>${row.sample_note}</td>
      <td>${row.stroke_order}</td>
      <td>${row.pressure_speed}</td>
      <td>${row.timestamps}</td>
      <td>${row.audit_status}</td>
    `;
    corpusTbody.appendChild(tr);
  });

  renderKpis();
  window.addEventListener("r4h:modechange", () => { renderAll(); renderDual(); });
  renderAll();
  renderDual();
})();

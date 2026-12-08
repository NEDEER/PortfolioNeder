/* ═══════════════════════════════════════════════════════════════
   ELECTRONIC & HIGH-VOLTAGE PCB POWER-UP PRELOADER
   Full-screen animated PCB trace network, jagged electric arcs toward
   capacitors/cursor, live dual-channel oscilloscope, and STM32/ESP32 pin boot.
   ═══════════════════════════════════════════════════════════════ */
export function runElectricPreloader() {
  const loader = document.getElementById('loader');
  if (!loader) return;
  if (typeof loader.__cleanupPreloader === 'function') {
    loader.__cleanupPreloader();
  }
  loader.classList.remove('is-leaving', 'hidden', 'is-energized');

  const fill = document.getElementById('loaderFill');
  const pctEl = document.getElementById('loaderPct');
  const voltEl = document.getElementById('loaderVolt');
  const freqEl = document.getElementById('loaderFreq');
  const statusEl = document.getElementById('loaderStatusText');
  const stagePills = document.querySelectorAll('#loaderStagePills .elec-stage-pill');
  const icPins = loader.querySelectorAll('.elec-ic-module i');
  const bgCanvas = document.getElementById('loaderCircuitCanvas');
  const scopeCanvas = document.getElementById('loaderScopeCanvas');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) {
    if (fill) fill.style.width = '100%';
    if (pctEl) pctEl.textContent = '100%';
    loader.classList.add('is-leaving', 'hidden');
    document.body.classList.add('loaded');
    return;
  }

  const STAGES = [
    { min: 0, text: 'ENERGIZING 24V DC CAPACITOR BANK' },
    { min: 28, text: 'LOCKING STM32F407 + ESP32 168 MHz CLOCK' },
    { min: 56, text: 'ARMING 6-DOF VALVES & UART TELEMETRY' },
    { min: 84, text: 'CONTINUITY VERIFIED • EDGE AI ONLINE' },
  ];

  // Setup full-viewport PCB / HV arc canvas
  const bgCtx = bgCanvas ? bgCanvas.getContext('2d') : null;
  const scopeCtx = scopeCanvas ? scopeCanvas.getContext('2d') : null;
  let width = window.innerWidth || 1280;
  let height = window.innerHeight || 720;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Build orthogonal + 45-deg radial PCB traces from center out to capacitor nodes
  const TRACES = [];
  const NODES = [];
  function rebuildGeometry() {
    TRACES.length = 0;
    NODES.length = 0;
    width = window.innerWidth || 1280;
    height = window.innerHeight || 720;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (bgCanvas) {
      bgCanvas.width = Math.floor(width * dpr);
      bgCanvas.height = Math.floor(height * dpr);
      bgCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (scopeCanvas) {
      const sw = scopeCanvas.clientWidth || 240;
      const sh = scopeCanvas.clientHeight || 76;
      scopeCanvas.width = Math.floor(sw * dpr);
      scopeCanvas.height = Math.floor(sh * dpr);
      scopeCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const cx = width * 0.5;
    const cy = height * 0.5;
    const count = width < 768 ? 18 : 28;
    const minRadius = Math.min(width, height) * 0.2;
    const maxRadius = Math.hypot(width, height) * 0.52;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 2 ? 0.06 : -0.04);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const r0 = minRadius * (0.78 + (i % 3) * 0.14);
      const rMid = r0 + (maxRadius - r0) * (0.35 + (i % 4) * 0.1);
      const rEnd = r0 + (maxRadius - r0) * (0.68 + (i % 3) * 0.11);

      const p0 = { x: cx + cos * r0, y: cy + sin * r0 };
      const bend = (i % 2 === 0 ? 1 : -1) * 0.24;
      const p1 = { x: cx + Math.cos(angle + bend) * rMid, y: cy + Math.sin(angle + bend) * rMid };
      const p2 = { x: cx + Math.cos(angle + bend * 0.4) * rEnd, y: cy + Math.sin(angle + bend * 0.4) * rEnd };

      TRACES.push({
        pts: [p0, p1, p2],
        threshold: (i / count) * 0.72,
        pulsePos: Math.random(),
        speed: 0.45 + (i % 5) * 0.14,
      });

      NODES.push({
        x: p2.x,
        y: p2.y,
        r: i % 3 === 0 ? 5.5 : 3.5,
        isHV: i % 3 === 0,
        threshold: (i / count) * 0.78,
      });
    }
  }

  rebuildGeometry();
  window.addEventListener('resize', rebuildGeometry);

  let ptrX = width * 0.5;
  let ptrY = height * 0.5;
  let ptrActive = false;
  const onPointerMove = (e) => {
    ptrX = e.clientX;
    ptrY = e.clientY;
    ptrActive = true;
  };
  loader.addEventListener('mousemove', onPointerMove, { passive: true });

  // Recursive midpoint jagged electric bolt
  function drawLightning(ctx, x1, y1, x2, y2, jag, alpha, widthPx = 1.6) {
    const segs = 9;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let s = 1; s < segs; s++) {
      const f = s / segs;
      const offset = (Math.random() - 0.5) * jag * Math.sin(f * Math.PI);
      ctx.lineTo(x1 + dx * f + nx * offset, y1 + dy * f + ny * offset);
    }
    ctx.lineTo(x2, y2);

    ctx.strokeStyle = `rgba(59, 102, 245, ${alpha * 0.55})`;
    ctx.lineWidth = widthPx * 3.2;
    ctx.stroke();

    ctx.strokeStyle = `rgba(186, 230, 253, ${alpha})`;
    ctx.lineWidth = widthPx;
    ctx.stroke();
  }

  function drawBackgroundCircuit(pNorm, timeSec, surgeFlash) {
    if (!bgCtx) return;
    bgCtx.clearRect(0, 0, width, height);

    const cx = width * 0.5;
    const cy = height * 0.5;

    // Subtle PCB micro-grid dots
    bgCtx.fillStyle = 'rgba(100, 162, 210, 0.08)';
    const gridStep = width < 768 ? 44 : 56;
    for (let gx = (width % gridStep) * 0.5; gx < width; gx += gridStep) {
      for (let gy = (height % gridStep) * 0.5; gy < height; gy += gridStep) {
        bgCtx.fillRect(gx - 0.75, gy - 0.75, 1.5, 1.5);
      }
    }

    // Center corona aura (clamped strictly > 0 to avoid IndexSizeError on createRadialGradient)
    const safeP = Math.max(0, Math.min(1, Number.isFinite(pNorm) ? pNorm : 0));
    const auraR = Math.max(40, 240 + safeP * 220 + (Number.isFinite(surgeFlash) ? surgeFlash : 0) * 180);
    const grad = bgCtx.createRadialGradient(cx, cy, 20, cx, cy, auraR);
    grad.addColorStop(0, `rgba(59, 102, 245, ${0.14 + safeP * 0.14 + (Number.isFinite(surgeFlash) ? surgeFlash : 0) * 0.2})`);
    grad.addColorStop(0.5, `rgba(100, 162, 210, ${0.05 + safeP * 0.05})`);
    grad.addColorStop(1, 'rgba(7, 10, 16, 0)');
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, width, height);

    // Draw PCB copper traces & moving current pulses
    bgCtx.lineCap = 'round';
    bgCtx.lineJoin = 'round';
    for (let i = 0; i < TRACES.length; i++) {
      const tr = TRACES[i];
      const active = pNorm >= tr.threshold;
      const [p0, p1, p2] = tr.pts;

      bgCtx.beginPath();
      bgCtx.moveTo(p0.x, p0.y);
      bgCtx.lineTo(p1.x, p1.y);
      bgCtx.lineTo(p2.x, p2.y);
      bgCtx.strokeStyle = active
        ? `rgba(100, 162, 210, ${0.22 + pNorm * 0.32})`
        : 'rgba(51, 65, 85, 0.25)';
      bgCtx.lineWidth = active ? 1.5 : 1;
      bgCtx.stroke();

      if (active) {
        tr.pulsePos = (tr.pulsePos + 0.014 * tr.speed * (1 + pNorm)) % 1;
        const u = tr.pulsePos;
        let px, py;
        if (u < 0.5) {
          const k = u * 2;
          px = p0.x + (p1.x - p0.x) * k;
          py = p0.y + (p1.y - p0.y) * k;
        } else {
          const k = (u - 0.5) * 2;
          px = p1.x + (p2.x - p1.x) * k;
          py = p1.y + (p2.y - p1.y) * k;
        }
        bgCtx.beginPath();
        bgCtx.arc(px, py, 2.3, 0, Math.PI * 2);
        bgCtx.fillStyle = '#bae6fd';
        bgCtx.fill();
      }
    }

    // Capacitor via pads
    for (let i = 0; i < NODES.length; i++) {
      const n = NODES[i];
      const lit = pNorm >= n.threshold;
      bgCtx.beginPath();
      bgCtx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      bgCtx.fillStyle = lit ? (n.isHV ? '#3b66f5' : '#64a2d2') : '#1e293b';
      bgCtx.fill();
      if (lit && n.isHV) {
        bgCtx.beginPath();
        bgCtx.arc(n.x, n.y, n.r + 4.5, 0, Math.PI * 2);
        bgCtx.strokeStyle = 'rgba(100, 162, 210, 0.38)';
        bgCtx.lineWidth = 1;
        bgCtx.stroke();
      }
    }

    // Periodic high-voltage capacitor discharge arcs
    if (pNorm > 0.08 && Math.random() < 0.35 + pNorm * 0.45) {
      const litNodes = NODES.filter((n) => pNorm >= n.threshold && n.isHV);
      if (litNodes.length >= 2) {
        const a = litNodes[Math.floor(Math.random() * litNodes.length)];
        const b = litNodes[Math.floor(Math.random() * litNodes.length)];
        if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) < Math.min(width, height) * 0.65) {
          drawLightning(bgCtx, a.x, a.y, b.x, b.y, 26, 0.48 + pNorm * 0.35, 1.3);
        }
      }
    }

    // Arc directly from nearest energized PCB pad to user cursor!
    if (ptrActive && pNorm > 0.05) {
      let best = null;
      let bestD = Infinity;
      for (let i = 0; i < NODES.length; i++) {
        const n = NODES[i];
        const d = Math.hypot(n.x - ptrX, n.y - ptrY);
        if (d < bestD && d < 280) {
          bestD = d;
          best = n;
        }
      }
      if (best) {
        drawLightning(bgCtx, best.x, best.y, ptrX, ptrY, 22, 0.72, 1.5);
      }
    }

    // 100% completion electromagnetic discharge ring
    if (surgeFlash > 0.01) {
      const ringR = (1 - surgeFlash) * Math.max(width, height) * 0.55 + 80;
      bgCtx.beginPath();
      bgCtx.arc(cx, cy, ringR, 0, Math.PI * 2);
      bgCtx.strokeStyle = `rgba(186, 230, 253, ${surgeFlash * 0.85})`;
      bgCtx.lineWidth = 3 * surgeFlash + 1;
      bgCtx.stroke();
    }
  }

  function drawOscilloscope(pNorm, timeSec) {
    if (!scopeCtx || !scopeCanvas) return;
    const sw = scopeCanvas.clientWidth || 240;
    const sh = scopeCanvas.clientHeight || 76;
    const targetW = Math.floor(sw * dpr);
    const targetH = Math.floor(sh * dpr);
    if (scopeCanvas.width !== targetW || scopeCanvas.height !== targetH) {
      scopeCanvas.width = targetW;
      scopeCanvas.height = targetH;
      scopeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    scopeCtx.clearRect(0, 0, sw, sh);

    // Graticule grid
    scopeCtx.strokeStyle = 'rgba(100, 162, 210, 0.12)';
    scopeCtx.lineWidth = 1;
    const stepX = sw / 8;
    const stepY = sh / 4;
    for (let x = stepX; x < sw; x += stepX) {
      scopeCtx.beginPath();
      scopeCtx.moveTo(x, 0);
      scopeCtx.lineTo(x, sh);
      scopeCtx.stroke();
    }
    for (let y = stepY; y < sh; y += stepY) {
      scopeCtx.beginPath();
      scopeCtx.moveTo(0, y);
      scopeCtx.lineTo(sw, y);
      scopeCtx.stroke();
    }

    // CH2: Cobalt PWM Clock Wave
    scopeCtx.beginPath();
    const midY = sh * 0.54;
    const amp2 = 8 + pNorm * (sh * 0.24);
    for (let x = 0; x <= sw; x += 2) {
      const phase = x * 0.11 - timeSec * 14;
      const sq = Math.sin(phase) >= 0 ? 1 : -1;
      const y = midY + sq * amp2 * 0.65;
      if (x === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
    }
    scopeCtx.strokeStyle = 'rgba(59, 102, 245, 0.65)';
    scopeCtx.lineWidth = 1.4;
    scopeCtx.stroke();

    // CH1: High-voltage stabilized carrier + early ringing transient
    const noiseAmt = Math.max(0, 1 - pNorm * 1.15);
    let lastX = 0;
    let lastY = midY;
    scopeCtx.beginPath();
    for (let x = 0; x <= sw; x += 2) {
      const carrier = Math.sin(x * 0.08 - timeSec * 11) * (10 + pNorm * (sh * 0.26));
      const harmonic = Math.sin(x * 0.23 + timeSec * 19) * (noiseAmt * 14);
      const spark = (Math.random() - 0.5) * noiseAmt * 12;
      const y = THREE_CLAMP(midY - carrier + harmonic + spark, 4, sh - 4);
      if (x === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
      lastX = x;
      lastY = y;
    }
    scopeCtx.strokeStyle = '#64a2d2';
    scopeCtx.lineWidth = 2;
    scopeCtx.stroke();

    // Glowing CRT trace dot at scan tip
    scopeCtx.beginPath();
    scopeCtx.arc(lastX - 2, lastY, 3, 0, Math.PI * 2);
    scopeCtx.fillStyle = '#e0f2fe';
    scopeCtx.fill();
  }

  function THREE_CLAMP(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  let startTime = null;
  let accelerated = false;
  let accelStart = 0;
  let accelFrom = 0;
  let done = false;
  let stopped = false;
  let surgeFlash = 0;
  let currentProgress = 0;
  let rafId = 0;
  let leaveTimer = null;
  let hideTimer = null;
  const DURATION_MS = 1550;

  const cleanup = () => {
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    clearTimeout(safetyTimer);
    if (leaveTimer) clearTimeout(leaveTimer);
    if (hideTimer) clearTimeout(hideTimer);
    window.removeEventListener('resize', rebuildGeometry);
    window.removeEventListener('keydown', onKey);
    loader.removeEventListener('mousemove', onPointerMove);
    loader.removeEventListener('click', triggerSurge);
  };
  loader.__cleanupPreloader = cleanup;

  const triggerSurge = () => {
    if (done || accelerated) return;
    accelerated = true;
    accelStart = performance.now();
    accelFrom = Math.max(0, currentProgress);
    surgeFlash = 1;
  };

  loader.addEventListener('click', triggerSurge);
  const onKey = (e) => {
    if (loader.classList.contains('hidden')) return;
    if (e.key === 'Enter' || e.key === ' ') triggerSurge();
  };
  window.addEventListener('keydown', onKey);

  function finishBoot() {
    if (done) return;
    done = true;
    clearTimeout(safetyTimer);
    surgeFlash = 1;
    loader.classList.add('is-energized');
    leaveTimer = setTimeout(() => {
      loader.classList.add('is-leaving');
      hideTimer = setTimeout(() => {
        loader.classList.add('hidden');
        document.body.classList.add('loaded');
        cleanup();
      }, 480);
    }, 180);
  }

  const safetyTimer = setTimeout(() => finishBoot(), DURATION_MS + 1000);

  function tick(now) {
    if (stopped) return;
    rafId = requestAnimationFrame(tick);

    if (startTime === null) startTime = now;
    const timeSec = now * 0.001;
    if (!done) {
      let rawT;
      if (accelerated) {
        const u = Math.max(0, Math.min(1, (now - accelStart) / 180));
        currentProgress = accelFrom + (100 - accelFrom) * u;
      } else {
        rawT = Math.max(0, Math.min(1, (now - startTime) / DURATION_MS));
        // Smooth easeOutCubic boot curve
        currentProgress = (1 - Math.pow(1 - rawT, 2.4)) * 100;
      }
      if (currentProgress >= 99.6) {
        currentProgress = 100;
        finishBoot();
      }
    }

    const pNorm = Math.max(0, Math.min(1, currentProgress / 100));
    surgeFlash = Math.max(0, surgeFlash - 0.035);

    if (fill) fill.style.width = `${currentProgress.toFixed(1)}%`;
    if (pctEl) pctEl.textContent = `${String(Math.round(currentProgress)).padStart(2, '0')}%`;
    if (voltEl) voltEl.textContent = `${(pNorm * 24).toFixed(1).padStart(4, '0')}V`;
    if (freqEl) freqEl.textContent = `${(pNorm * 168).toFixed(1).padStart(5, '0')} MHz`;

    if (statusEl) {
      let msg = STAGES[0].text;
      for (const s of STAGES) {
        if (currentProgress >= s.min) msg = s.text;
      }
      if (statusEl.textContent !== msg) statusEl.textContent = msg;
    }

    stagePills.forEach((pill) => {
      const th = Number(pill.dataset.threshold || 0);
      pill.classList.toggle('is-lit', currentProgress >= th);
    });

    if (icPins.length) {
      const litCount = Math.round(pNorm * icPins.length);
      icPins.forEach((pin, idx) => {
        pin.classList.toggle('is-hot', idx < litCount);
      });
    }

    drawBackgroundCircuit(pNorm, timeSec, surgeFlash);
    drawOscilloscope(pNorm, timeSec);
  }

  rafId = requestAnimationFrame(tick);
}

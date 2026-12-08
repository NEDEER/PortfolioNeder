/* ═══════════════════════════════════════════════════════════════
   INTERACTIVE EMBEDDED HARDWARE WORKBENCH (#workbench)
   1. 4-Band Axial Resistor Decoder + Live Color Preview + Ohm/mA Calc
   2. STM32 / Arduino PWM & RC Low-Pass Live Canvas Oscilloscope
   3. 6-DOF Stewart Hexapod Kinematics Visualizer & UDP Hex Packet Sim
   ═══════════════════════════════════════════════════════════════ */
export function initElectricWorkbench() {
  const root = document.getElementById('workbench');
  if (!root) return;

  // ── TAB SWITCHING ─────────────────────────────────────────────
  const tabs = root.querySelectorAll('[data-wb-tab]');
  const panels = root.querySelectorAll('[data-wb-panel]');
  let activeTab = 'resistor';

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.wbTab || 'resistor';
      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      panels.forEach((p) => {
        p.classList.toggle('is-active', p.dataset.wbPanel === activeTab);
      });
      if (window.__playLusionImpulseTone) window.__playLusionImpulseTone();
    });
  });

  // ── 1. 4-BAND RESISTOR COLOR-CODE DECODER ─────────────────────
  const BAND_COLORS = [
    { name: 'Black', val: 0, mult: 1, hex: '#1e293b' },
    { name: 'Brown', val: 1, mult: 10, hex: '#78350f' },
    { name: 'Red', val: 2, mult: 100, hex: '#dc2626' },
    { name: 'Orange', val: 3, mult: 1e3, hex: '#ea580c' },
    { name: 'Yellow', val: 4, mult: 1e4, hex: '#eab308' },
    { name: 'Green', val: 5, mult: 1e5, hex: '#16a34a' },
    { name: 'Blue', val: 6, mult: 1e6, hex: '#2563eb' },
    { name: 'Violet', val: 7, mult: 1e7, hex: '#7c3aed' },
    { name: 'Gray', val: 8, mult: 1e8, hex: '#64748b' },
    { name: 'White', val: 9, mult: 1e9, hex: '#f8fafc' },
  ];
  const TOL_OPTIONS = [
    { label: '±5% Gold', hex: '#d97706' },
    { label: '±1% Brown', hex: '#78350f' },
    { label: '±2% Red', hex: '#dc2626' },
  ];

  const b1Sel = document.getElementById('wbResBand1');
  const b2Sel = document.getElementById('wbResBand2');
  const multSel = document.getElementById('wbResMult');
  const tolSel = document.getElementById('wbResTol');
  const resValEl = document.getElementById('wbResOhms');
  const resLedEl = document.getElementById('wbResCurrent');
  const svgBands = [
    document.getElementById('wbSvgBand1'),
    document.getElementById('wbSvgBand2'),
    document.getElementById('wbSvgBand3'),
    document.getElementById('wbSvgBand4'),
  ];

  function formatOhms(ohms) {
    if (ohms >= 1e6) return `${(ohms / 1e6).toFixed(ohms % 1e6 === 0 ? 0 : 2)} MΩ`;
    if (ohms >= 1e3) return `${(ohms / 1e3).toFixed(ohms % 1e3 === 0 ? 0 : 2)} kΩ`;
    return `${ohms} Ω`;
  }

  function updateResistor() {
    if (!b1Sel || !b2Sel || !multSel || !tolSel) return;
    const i1 = parseInt(b1Sel.value, 10) || 1;
    const i2 = parseInt(b2Sel.value, 10) || 0;
    const im = parseInt(multSel.value, 10) || 2;
    const it = parseInt(tolSel.value, 10) || 0;

    const ohms = (BAND_COLORS[i1].val * 10 + BAND_COLORS[i2].val) * BAND_COLORS[im].mult;
    const tol = TOL_OPTIONS[it] || TOL_OPTIONS[0];

    if (svgBands[0]) svgBands[0].setAttribute('fill', BAND_COLORS[i1].hex);
    if (svgBands[1]) svgBands[1].setAttribute('fill', BAND_COLORS[i2].hex);
    if (svgBands[2]) svgBands[2].setAttribute('fill', BAND_COLORS[im].hex);
    if (svgBands[3]) svgBands[3].setAttribute('fill', tol.hex);

    if (resValEl) resValEl.textContent = `${formatOhms(ohms)} ${tol.label.split(' ')[0]}`;
    const ledMa = ((5 - 2.1) / Math.max(1, ohms)) * 1000;
    if (resLedEl) {
      resLedEl.textContent = ledMa >= 1 ? `${ledMa.toFixed(1)} mA @ 5V LED` : `${(ledMa * 1000).toFixed(0)} µA @ 5V`;
    }
  }

  for (const sel of [b1Sel, b2Sel, multSel]) {
    if (!sel) continue;
    sel.innerHTML = BAND_COLORS.map((c, idx) => `<option value="${idx}">${c.name} (${c.val})</option>`).join('');
  }
  if (b1Sel) b1Sel.value = '1'; // Brown (1)
  if (b2Sel) b2Sel.value = '0'; // Black (0)
  if (multSel) multSel.value = '3'; // Orange (1k) -> 10k default!
  if (tolSel) {
    tolSel.innerHTML = TOL_OPTIONS.map((t, idx) => `<option value="${idx}">${t.label}</option>`).join('');
  }
  [b1Sel, b2Sel, multSel, tolSel].forEach((s) => s?.addEventListener('change', updateResistor));
  updateResistor();

  // ── 2. STM32 PWM + RC FILTER LIVE OSCILLOSCOPE ───────────────
  const pwmCanvas = document.getElementById('wbPwmCanvas');
  const pwmCtx = pwmCanvas ? pwmCanvas.getContext('2d') : null;
  const dutySlider = document.getElementById('wbPwmDuty');
  const freqSlider = document.getElementById('wbPwmFreq');
  const dutyReadout = document.getElementById('wbPwmDutyVal');
  const freqReadout = document.getElementById('wbPwmFreqVal');
  const avgVoltEl = document.getElementById('wbPwmVoltVal');
  const ledPreview = document.getElementById('wbPwmLedGlow');

  let pwmDuty = 0.55;
  let pwmFreq = 180;
  function syncPwmUI() {
    pwmDuty = (parseFloat(dutySlider?.value || '55') || 55) / 100;
    pwmFreq = parseFloat(freqSlider?.value || '180') || 180;
    if (dutyReadout) dutyReadout.textContent = `${Math.round(pwmDuty * 100)}%`;
    if (freqReadout) freqReadout.textContent = `${Math.round(pwmFreq)} Hz`;
    if (avgVoltEl) avgVoltEl.textContent = `${(3.3 * pwmDuty).toFixed(2)}V AVG`;
    if (ledPreview) {
      ledPreview.style.opacity = String(0.18 + pwmDuty * 0.82);
      ledPreview.style.boxShadow = `0 0 ${Math.round(8 + pwmDuty * 26)}px rgba(59, 102, 245, ${0.4 + pwmDuty * 0.55})`;
    }
  }
  dutySlider?.addEventListener('input', syncPwmUI);
  freqSlider?.addEventListener('input', syncPwmUI);
  syncPwmUI();

  // ── 3. 6-DOF STEWART HEXAPOD KINEMATICS + UDP PACKET SIM ──────
  const dofCanvas = document.getElementById('wb6DofCanvas');
  const dofCtx = dofCanvas ? dofCanvas.getContext('2d') : null;
  const pitchSlider = document.getElementById('wbPitch');
  const rollSlider = document.getElementById('wbRoll');
  const heaveSlider = document.getElementById('wbHeave');
  const sineBtn = document.getElementById('wb6DofSineBtn');
  const zeroBtn = document.getElementById('wb6DofZeroBtn');
  const hexDumpEl = document.getElementById('wbUdpHex');
  const actGridEl = document.getElementById('wbActStrokes');

  let dofSineActive = false;
  let pitchDeg = 0;
  let rollDeg = 0;
  let heaveMm = 0;

  const update6DofFromSliders = () => {
    pitchDeg = parseFloat(pitchSlider?.value || '0') || 0;
    rollDeg = parseFloat(rollSlider?.value || '0') || 0;
    heaveMm = parseFloat(heaveSlider?.value || '0') || 0;
  };
  [pitchSlider, rollSlider, heaveSlider].forEach((el) =>
    el?.addEventListener('input', () => {
      dofSineActive = false;
      sineBtn?.classList.remove('is-active');
      update6DofFromSliders();
    })
  );

  sineBtn?.addEventListener('click', () => {
    dofSineActive = !dofSineActive;
    sineBtn.classList.toggle('is-active', dofSineActive);
  });

  zeroBtn?.addEventListener('click', () => {
    dofSineActive = false;
    sineBtn?.classList.remove('is-active');
    if (pitchSlider) pitchSlider.value = '0';
    if (rollSlider) rollSlider.value = '0';
    if (heaveSlider) heaveSlider.value = '0';
    update6DofFromSliders();
    if (window.__playLusionImpulseTone) window.__playLusionImpulseTone();
  });

  // Render Loop (active only when #workbench is in viewport & visible tab needs draw)
  let isVisible = false;
  new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? false;
    },
    { threshold: 0.02 }
  ).observe(root);

  let phase = 0;
  let lastUdpUpdate = 0;

  function drawScope(canvasEl, ctx) {
    if (!canvasEl || !ctx) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvasEl.clientWidth || 420;
    const h = canvasEl.clientHeight || 130;
    if (canvasEl.width !== Math.floor(w * dpr) || canvasEl.height !== Math.floor(h * dpr)) {
      canvasEl.width = Math.floor(w * dpr);
      canvasEl.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    ctx.clearRect(0, 0, w, h);
    return { w, h };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || !isVisible) return;
    phase += 0.035;

    // Draw PWM Oscilloscope when PWM tab is active
    if (activeTab === 'pwm') {
      const dims = drawScope(pwmCanvas, pwmCtx);
      if (dims && pwmCtx) {
        const { w, h } = dims;
        // Grid
        pwmCtx.strokeStyle = 'rgba(100, 162, 210, 0.1)';
        pwmCtx.lineWidth = 1;
        for (let gx = w / 8; gx < w; gx += w / 8) {
          pwmCtx.beginPath();
          pwmCtx.moveTo(gx, 0);
          pwmCtx.lineTo(gx, h);
          pwmCtx.stroke();
        }
        for (let gy = h / 4; gy < h; gy += h / 4) {
          pwmCtx.beginPath();
          pwmCtx.moveTo(0, gy);
          pwmCtx.lineTo(w, gy);
          pwmCtx.stroke();
        }

        const cycles = 2 + (pwmFreq / 1000) * 8;
        const hiY = h * 0.2;
        const loY = h * 0.82;

        // Digital PWM Signal (Cobalt)
        pwmCtx.beginPath();
        let prevY = loY;
        for (let x = 0; x <= w; x += 2) {
          const u = ((x / w) * cycles + phase * 0.35) % 1;
          const y = u < pwmDuty ? hiY : loY;
          if (x === 0) pwmCtx.moveTo(x, y);
          else {
            if (y !== prevY) pwmCtx.lineTo(x, prevY);
            pwmCtx.lineTo(x, y);
          }
          prevY = y;
        }
        pwmCtx.strokeStyle = '#3b66f5';
        pwmCtx.lineWidth = 2;
        pwmCtx.stroke();

        // Smoothed RC Filtered Analog Output (Cyan)
        const avgY = loY - (loY - hiY) * pwmDuty;
        pwmCtx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const u = ((x / w) * cycles + phase * 0.35) % 1;
          const ripple = Math.sin(u * Math.PI * 2) * (1 - Math.abs(pwmDuty - 0.5) * 1.6) * 5;
          const y = avgY + ripple;
          if (x === 0) pwmCtx.moveTo(x, y);
          else pwmCtx.lineTo(x, y);
        }
        pwmCtx.strokeStyle = '#64a2d2';
        pwmCtx.lineWidth = 1.8;
        pwmCtx.stroke();
      }
    }

    // Draw 6-DOF Stewart Platform Wireframe + Live Stroke Vector when 6-DOF tab active
    if (activeTab === 'stewart') {
      if (dofSineActive) {
        pitchDeg = Math.sin(phase * 1.4) * 10;
        rollDeg = Math.cos(phase * 1.1) * 10;
        heaveMm = Math.sin(phase * 1.8) * 18;
        if (pitchSlider) pitchSlider.value = pitchDeg.toFixed(1);
        if (rollSlider) rollSlider.value = rollDeg.toFixed(1);
        if (heaveSlider) heaveSlider.value = heaveMm.toFixed(0);
      }

      const dims = drawScope(dofCanvas, dofCtx);
      if (dims && dofCtx) {
        const { w, h } = dims;
        const cx = w * 0.5;
        const baseY = h * 0.78;
        const topBaseY = h * 0.34 - (heaveMm / 30) * 18;

        const basePts = [];
        const topPts = [];
        const pRad = (pitchDeg * Math.PI) / 180;
        const rRad = (rollDeg * Math.PI) / 180;

        for (let i = 0; i < 6; i++) {
          const ba = (i / 6) * Math.PI * 2 + 0.3;
          const bx = cx + Math.cos(ba) * 76;
          const by = baseY + Math.sin(ba) * 20;
          basePts.push({ x: bx, y: by });

          const ta = (i / 6) * Math.PI * 2 - 0.15;
          const localX = Math.cos(ta) * 54;
          const localZ = Math.sin(ta) * 54;
          const tiltDy = localX * Math.sin(rRad) * 1.2 + localZ * Math.sin(pRad) * 1.2;
          topPts.push({
            x: cx + localX * Math.cos(rRad),
            y: topBaseY + Math.sin(ta) * 15 - tiltDy,
          });
        }

        // Base hexagon
        dofCtx.beginPath();
        basePts.forEach((pt, idx) => (idx === 0 ? dofCtx.moveTo(pt.x, pt.y) : dofCtx.lineTo(pt.x, pt.y)));
        dofCtx.closePath();
        dofCtx.strokeStyle = 'rgba(100, 162, 210, 0.45)';
        dofCtx.lineWidth = 1.5;
        dofCtx.stroke();

        // 6 Hydraulic / Electric Linear Actuators
        const strokes = [];
        for (let i = 0; i < 6; i++) {
          const b = basePts[i];
          const tp = topPts[i];
          const len = Math.hypot(tp.x - b.x, tp.y - b.y);
          strokes.push(len);

          dofCtx.beginPath();
          dofCtx.moveTo(b.x, b.y);
          dofCtx.lineTo(tp.x, tp.y);
          dofCtx.strokeStyle = i % 2 === 0 ? '#3b66f5' : '#64a2d2';
          dofCtx.lineWidth = 2.6;
          dofCtx.stroke();

          dofCtx.beginPath();
          dofCtx.arc(tp.x, tp.y, 3.2, 0, Math.PI * 2);
          dofCtx.fillStyle = '#bae6fd';
          dofCtx.fill();
        }

        // Upper Moving Platform Hexagon
        dofCtx.beginPath();
        topPts.forEach((pt, idx) => (idx === 0 ? dofCtx.moveTo(pt.x, pt.y) : dofCtx.lineTo(pt.x, pt.y)));
        dofCtx.closePath();
        dofCtx.fillStyle = 'rgba(59, 102, 245, 0.22)';
        dofCtx.fill();
        dofCtx.strokeStyle = '#93c5fd';
        dofCtx.lineWidth = 2;
        dofCtx.stroke();

        if (now - lastUdpUpdate > 90) {
          lastUdpUpdate = now;
          if (actGridEl) {
            actGridEl.innerHTML = strokes
              .map((s, idx) => {
                const mm = Math.round(120 + (s - 65) * 1.4);
                return `<span>ACT${idx + 1}: <strong>${mm}mm</strong></span>`;
              })
              .join('');
          }
          if (hexDumpEl) {
            const bPitch = Math.max(0, Math.min(255, Math.round((pitchDeg + 15) * 8.5)));
            const bRoll = Math.max(0, Math.min(255, Math.round((rollDeg + 15) * 8.5)));
            const bHeave = Math.max(0, Math.min(255, Math.round((heaveMm + 30) * 4.2)));
            const hx = (n) => n.toString(16).toUpperCase().padStart(2, '0');
            hexDumpEl.textContent = `UDP:192.168.1.40:7408  [55 AA BB ${hx(bPitch)} ${hx(bRoll)} ${hx(bHeave)} 00 C8]`;
          }
        }
      }
    }
  }

  requestAnimationFrame(frame);
}

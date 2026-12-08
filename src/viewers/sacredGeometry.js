/* ═══════════════════════════════════════════
   SACRED GEOMETRY v3 — COSMIC CANVAS
   Galaxy spirals, Romanesco fractals, nebula clouds,
   deep Fibonacci phyllotaxis, shooting stars & cursor entropy
   ═══════════════════════════════════════════ */
export function initSacredGeometry() {
  const canvas = document.getElementById('sacredGeometry');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, cx, cy, t = 0;
  const PHI = (1 + Math.sqrt(5)) / 2;
  const TAU = Math.PI * 2;
  const GA = TAU / (PHI * PHI);
  let mouseX = 0.5, mouseY = 0.5;
  let mousePX = 0.5, mousePY = 0.5;
  let mouseVel = 0;
  let entropy = 0;

  document.addEventListener('mousemove', (e) => {
    const nx = e.clientX / window.innerWidth;
    const ny = e.clientY / window.innerHeight;
    const dx = nx - mousePX;
    const dy = ny - mousePY;
    const v = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 25);
    mouseVel = mouseVel * 0.82 + v * 0.18;
    mousePX = nx;
    mousePY = ny;
    mouseX += (nx - mouseX) * 0.06;
    mouseY += (ny - mouseY) * 0.06;
  });

  const dev = (window.__device && window.__device.device) || 'desktop';
  const DPR = dev === 'phone' ? 0.3 : dev === 'tablet' ? 0.45 : 0.5;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function hsl(h, s, l, a) {
    return `hsla(${h},${s}%,${l}%,${a})`;
  }

  function lerpColor(v) {
    const stops = [
      { p: 0, h: 200, s: 85, l: 65 },
      { p: 0.3, h: 185, s: 75, l: 58 },
      { p: 0.55, h: 255, s: 55, l: 55 },
      { p: 0.8, h: 290, s: 50, l: 50 },
      { p: 1, h: 330, s: 45, l: 55 },
    ];
    let a = stops[0];
    let b = stops[1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (v >= stops[i].p && v <= stops[i + 1].p) {
        a = stops[i];
        b = stops[i + 1];
        break;
      }
    }
    const f = (v - a.p) / (b.p - a.p + 0.001);
    return {
      h: a.h + (b.h - a.h) * f,
      s: a.s + (b.s - a.s) * f,
      l: a.l + (b.l - a.l) * f,
    };
  }

  let stars = [];
  function buildStars() {
    stars = [];
    for (let i = 0; i < 220; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        bx: 0,
        by: 0,
        vx: 0,
        vy: 0,
        r: 0.2 + Math.random() * 1.4,
        depth: 0.15 + Math.random() * 0.85,
        speed: 0.4 + Math.random() * 2.5,
        phase: Math.random() * TAU,
        hue: 175 + Math.random() * 150,
        fib: false,
        fibIdx: 0,
        trail: [],
      });
    }
    const fibStars = 120;
    const fibMaxR = Math.max(W, H) * 0.75;
    const fibCx = W * 0.5;
    const fibCy = H * 0.5;
    for (let i = 0; i < fibStars; i++) {
      const angle = i * GA;
      const r = Math.sqrt(i / fibStars) * fibMaxR;
      const x = fibCx + r * Math.cos(angle);
      const y = fibCy + r * Math.sin(angle);
      stars.push({
        x,
        y,
        bx: 0,
        by: 0,
        vx: 0,
        vy: 0,
        r: 0.35 + Math.random() * 1.0,
        depth: 0.4 + Math.random() * 0.5,
        speed: 0.3 + Math.random() * 1.5,
        phase: Math.random() * TAU,
        hue: 195 + (i % 8) * 12,
        fib: true,
        fibIdx: i,
        trail: [],
      });
    }
    stars.forEach((s) => {
      s.bx = s.x;
      s.by = s.y;
    });
  }

  let lastScrollY = 0;
  let scrollVel = 0;
  function drawStars(oY) {
    const sy = window.scrollY || 0;
    scrollVel = scrollVel * 0.85 + Math.abs(sy - lastScrollY) * 0.15;
    lastScrollY = sy;
    const mxPix = mouseX * W;
    const myPix = mouseY * H;
    const pushRadius = 120 * DPR + entropy * 180 * DPR;
    const pushStrength = 0.6 + entropy * 2.2;

    stars.forEach((s) => {
      const dx = s.x - mxPix;
      const dy = s.y - myPix;
      const dist = Math.sqrt(dx * dx + dy * dy) + 0.01;
      if (dist < pushRadius) {
        const force = (1 - dist / pushRadius) * pushStrength * s.depth;
        s.vx += (dx / dist) * force;
        s.vy += (dy / dist) * force;
      }
      if (entropy > 0.05) {
        s.vx += (Math.random() - 0.5) * entropy * 0.8;
        s.vy += (Math.random() - 0.5) * entropy * 0.8;
      }
      if (s.vx * s.vx + s.vy * s.vy > 0.04) {
        const rot = GA * 0.01;
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const nvx = s.vx * cos - s.vy * sin;
        const nvy = s.vx * sin + s.vy * cos;
        s.vx = nvx;
        s.vy = nvy;
      }
      s.vx += (s.bx - s.x) * 0.01;
      s.vy += (s.by - s.y) * 0.01;
      s.vx *= 0.94;
      s.vy *= 0.94;

      s.x += s.vx;
      s.y += s.vy;

      const px = s.x + (mouseX - 0.5) * 22 * s.depth;
      const py = s.y - oY * s.depth * 0.3 + (mouseY - 0.5) * 16 * s.depth;

      const moving = Math.abs(s.vx) + Math.abs(s.vy);
      if (s.fib && (moving > 0.3 || s.trail.length > 0)) {
        if (moving > 0.3) s.trail.push([px, py, moving]);
        if (s.trail.length > 10) s.trail.shift();
      }

      if (s.trail.length > 1) {
        for (let k = 1; k < s.trail.length; k++) {
          const prev = s.trail[k - 1];
          const cur = s.trail[k];
          const tF = k / s.trail.length;
          const trailA = tF * 0.14 * Math.min(1, cur[2] * 0.8);
          ctx.strokeStyle = hsl(s.hue, 45, 75, trailA);
          ctx.lineWidth = s.r * (0.2 + tF * 0.35);
          ctx.beginPath();
          ctx.moveTo(prev[0], prev[1]);
          ctx.lineTo(cur[0], cur[1]);
          ctx.stroke();
        }
        if (moving < 0.3 && Math.random() < 0.5) s.trail.shift();
      }

      const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 0.018 * s.speed + s.phase));
      const a = tw * s.depth * (0.55 + entropy * 0.35);
      ctx.fillStyle = hsl(s.hue, 25 + entropy * 40, 95, a);
      ctx.beginPath();
      ctx.arc(px, py, s.r * (1 + entropy * 0.4), 0, TAU);
      ctx.fill();
    });
  }

  let nebulae = [];
  function buildNebulaNodes() {
    nebulae = [];
    for (let i = 0; i < 4; i++) {
      nebulae.push({
        x: W * (0.1 + Math.random() * 0.8),
        y: H * (0.05 + Math.random() * 0.9),
        r: 100 + Math.random() * 250,
        hue: 190 + Math.random() * 140,
        phase: Math.random() * TAU,
      });
    }
  }

  function drawNebulae(oY) {
    nebulae.forEach((n) => {
      const nx = n.x + Math.sin(t * 0.002 + n.phase) * 35 + (mouseX - 0.5) * 50;
      const ny = n.y + Math.cos(t * 0.0015 + n.phase) * 25 - oY * 0.12;
      const pulse = 0.75 + 0.25 * Math.sin(t * 0.004 + n.phase);
      ctx.fillStyle = hsl(n.hue, 45, 40, 0.012);
      ctx.beginPath();
      ctx.arc(nx, ny, n.r * pulse * 0.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = hsl(n.hue + 20, 35, 35, 0.006);
      ctx.beginPath();
      ctx.arc(nx, ny, n.r * pulse, 0, TAU);
      ctx.fill();
    });
  }

  let galaxyP = [];
  function buildGalaxyParticles() {
    galaxyP = [];
    for (let i = 0; i < 900; i++) {
      const arm = i % 3;
      const d = i / 900;
      const spread = (0.06 + d * 0.18) * (Math.random() - 0.5) * 2;
      galaxyP.push({
        d,
        arm,
        baseAngle: d * TAU * 3.5 + arm * (TAU / 3) + spread,
        size: 0.3 + Math.random() * 1.8 * (1 - d * 0.4),
        colorT: d + (Math.random() - 0.5) * 0.12,
        bright: 0.12 + Math.random() * 0.5 * (1 - d * 0.3),
        wPhase: Math.random() * TAU,
        wAmp: 2 + Math.random() * 10,
      });
    }
  }

  function drawSpiralArm(sx, sy, maxR, dir, hBase) {
    const steps = 200;
    ctx.beginPath();
    for (let i = 0; i < steps; i++) {
      const tt = i / steps;
      const angle = tt * TAU * 4 * dir + t * 0.0015 * dir;
      const r = 4 + tt * maxR;
      const px = sx + r * Math.cos(angle);
      const py = sy + r * Math.sin(angle) * 0.52;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    const grad = ctx.createLinearGradient(sx - maxR, sy, sx + maxR, sy);
    grad.addColorStop(0, hsl(hBase, 65, 55, 0.04));
    grad.addColorStop(0.5, hsl(hBase + 30, 55, 50, 0.06));
    grad.addColorStop(1, hsl(hBase + 60, 50, 50, 0.02));
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function drawSunflower(sx, sy, count, maxR) {
    const points = [];
    for (let i = 0; i < count; i++) {
      const angle = i * GA + t * 0.0008;
      const r = Math.sqrt(i / count) * maxR;
      points.push([sx + r * Math.cos(angle), sy + r * Math.sin(angle), i / count]);
    }
    const traceAlpha = 0.06 + entropy * 0.08;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let i = 13; i < count; i++) {
      const a = points[i - 13];
      const b = points[i];
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
    }
    ctx.strokeStyle = hsl(205, 55, 68, traceAlpha);
    ctx.stroke();

    for (let i = 0; i < count; i++) {
      const p = points[i];
      const n = p[2];
      const c = lerpColor(n);
      const pulse = 0.55 + 0.45 * Math.sin(t * 0.008 + i * 0.04);
      const al = (0.06 + n * 0.1) * pulse;
      const sz = 0.6 + n * 2.8;
      ctx.fillStyle = hsl(c.h, c.s, c.l + 15, al);
      ctx.beginPath();
      ctx.arc(p[0], p[1], sz, 0, TAU);
      ctx.fill();
    }
  }

  let meteors = [];
  function spawnMeteor() {
    const fromLeft = Math.random() < 0.5;
    const y0 = Math.random() * H * 0.6;
    const speed = (5 + Math.random() * 7) * DPR;
    const baseAngle = (fromLeft ? 0.25 : 2.89) + (Math.random() - 0.5) * 0.35;
    meteors.push({
      x: fromLeft ? -50 : W + 50,
      y: y0,
      angle: baseAngle,
      speed,
      curve: (Math.random() - 0.5) * 0.008 * (1 / PHI),
      life: 1,
      hue: 180 + Math.random() * 120,
      trail: [],
    });
  }

  function updateMeteors() {
    if (Math.random() < 0.003 + entropy * 0.008) spawnMeteor();
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.trail.push([m.x, m.y]);
      if (m.trail.length > 26) m.trail.shift();
      m.angle += m.curve;
      m.x += Math.cos(m.angle) * m.speed;
      m.y += Math.sin(m.angle) * m.speed;
      m.life -= 0.009;
      if (m.life <= 0 || m.x < -100 || m.x > W + 100 || m.y < -100 || m.y > H + 100) {
        meteors.splice(i, 1);
      }
    }
  }

  function drawMeteors() {
    meteors.forEach((m) => {
      for (let i = 1; i < m.trail.length; i++) {
        const a = m.trail[i - 1];
        const b = m.trail[i];
        const al = (i / m.trail.length) * m.life * 0.85;
        ctx.strokeStyle = hsl(m.hue, 70, 80, al);
        ctx.lineWidth = (i / m.trail.length) * 1.8;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      ctx.fillStyle = hsl(m.hue, 50, 95, m.life);
      ctx.beginPath();
      ctx.arc(m.x, m.y, 1.8, 0, TAU);
      ctx.fill();
    });
  }

  const GALAXIES = [
    { name: 'Milky Way', arms: 3, tight: 3.5, flatten: 0.52, hueShift: 0, size: 0.42, rotSpd: 0.0007 },
    { name: 'Andromeda', arms: 2, tight: 4.2, flatten: 0.38, hueShift: 15, size: 0.48, rotSpd: -0.0005 },
    { name: 'Whirlpool M51', arms: 2, tight: 5.5, flatten: 0.68, hueShift: -25, size: 0.4, rotSpd: 0.0009 },
    { name: 'Sombrero M104', arms: 0, tight: 0, flatten: 0.18, hueShift: 30, size: 0.5, rotSpd: 0.0004 },
    { name: 'Pinwheel M101', arms: 4, tight: 3.8, flatten: 0.55, hueShift: -40, size: 0.46, rotSpd: 0.0006 },
    { name: 'Cartwheel', arms: 0, tight: 0, flatten: 0.72, hueShift: 45, size: 0.38, rotSpd: 0.0008, ring: true },
  ];

  let galaxyHoverAccum = 0;
  let galaxySwitchIndex = 0;

  function getActiveGalaxy() {
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, (window.scrollY || 0) / docH));
    const scrollF = progress * (GALAXIES.length - 1);
    const f = (scrollF + galaxySwitchIndex + galaxyHoverAccum) % GALAXIES.length;
    const idx = Math.floor(f);
    const blend = f - idx;
    return { a: GALAXIES[idx], b: GALAXIES[(idx + 1) % GALAXIES.length], blend };
  }

  function drawParametricGalaxy(gx, gy, maxR, spec) {
    const r0 = t * spec.rotSpd;
    const chaos = entropy * 0.8;
    if (spec.arms === 0 && !spec.ring) {
      galaxyP.forEach((p) => {
        const r = p.d * maxR + 5;
        const a = p.baseAngle + r0;
        const px = gx + r * Math.cos(a);
        const py = gy + r * Math.sin(a) * spec.flatten * 0.25;
        const c = lerpColor(Math.max(0, Math.min(1, p.colorT)));
        const al = p.bright * (0.7 + 0.3 * Math.sin(t * 0.012 + p.wPhase));
        ctx.fillStyle = hsl(c.h + spec.hueShift, c.s - 10, c.l + 20, al);
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, TAU);
        ctx.fill();
      });
      return;
    }
    if (spec.ring) {
      galaxyP.forEach((p) => {
        const ringR = maxR * (0.75 + p.d * 0.25);
        const a = p.baseAngle + r0;
        const px = gx + ringR * Math.cos(a);
        const py = gy + ringR * Math.sin(a) * spec.flatten;
        const c = lerpColor(Math.max(0, Math.min(1, p.colorT)));
        ctx.fillStyle = hsl(c.h + spec.hueShift, c.s, c.l + 15, p.bright * 0.8);
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, TAU);
        ctx.fill();
      });
      return;
    }
    galaxyP.forEach((p) => {
      const arm = p.arm % spec.arms;
      const d = p.d;
      const r = d * maxR + 5;
      const wb = Math.sin(t * 0.007 + p.wPhase) * p.wAmp * (1 + entropy * 2);
      const jitter = chaos * (Math.sin(t * 0.03 + p.wPhase * 3) * 12);
      const armOffset = arm * (TAU / spec.arms);
      const a = d * TAU * spec.tight + armOffset + r0 + Math.sin(d * 5 + t * 0.002) * (0.04 + chaos * 0.35);
      const px = gx + (r + wb + jitter) * Math.cos(a);
      const py = gy + (r + wb + jitter) * Math.sin(a) * spec.flatten;
      const c = lerpColor(Math.max(0, Math.min(1, p.colorT + entropy * 0.15)));
      const al = p.bright * (0.65 + 0.35 * Math.sin(t * 0.012 + p.wPhase));
      ctx.fillStyle = hsl(c.h + spec.hueShift, c.s - 10, c.l + 20, al);
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, TAU);
      ctx.fill();
    });
  }

  function drawGalaxyBlend(gx, gy) {
    const { a, b, blend } = getActiveGalaxy();
    const baseSize = Math.min(W, H);
    ctx.save();
    ctx.globalAlpha = 1 - blend;
    drawParametricGalaxy(gx, gy, baseSize * a.size, a);
    ctx.restore();
    if (blend > 0.005) {
      ctx.save();
      ctx.globalAlpha = blend;
      drawParametricGalaxy(gx, gy, baseSize * b.size, b);
      ctx.restore();
    }
  }

  function drawRomanesco(x, y, r, angle, depth, maxD) {
    if (depth > maxD || r < 2) return;
    const fade = 1 - depth / maxD;
    const c = lerpColor((depth / maxD) * 0.55);
    const al = 0.06 * fade * fade;
    ctx.fillStyle = hsl(c.h, c.s, c.l, al);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.6, 0, TAU);
    ctx.fill();
    const kids = depth < 1 ? 7 : 5;
    const sway = Math.sin(t * 0.005 + depth * 1.1) * 0.04;
    for (let i = 0; i < kids; i++) {
      const ca = angle + i * GA + sway;
      drawRomanesco(x + r * 0.7 * Math.cos(ca), y + r * 0.7 * Math.sin(ca), r / PHI, ca, depth + 1, maxD);
    }
  }

  function drawFlowerOfLife(fx, fy, r) {
    const rot = t * 0.002;
    const breathe = 1 + Math.sin(t * 0.006) * 0.03;
    const rr = r * breathe;
    const circles = [[fx, fy]];
    for (let ring = 1; ring <= 3; ring++) {
      const n = ring * 6;
      for (let i = 0; i < n; i++) {
        const a = (TAU / n) * i + rot;
        circles.push([fx + rr * ring * Math.cos(a), fy + rr * ring * Math.sin(a)]);
      }
    }
    circles.forEach((p, idx) => {
      const ri = idx === 0 ? 0 : Math.ceil(idx / 6);
      const fade = 0.028 - ri * 0.005;
      if (fade <= 0) return;
      const hue = 195 + ri * 25 + Math.sin(t * 0.004 + idx * 0.3) * 15;
      ctx.strokeStyle = hsl(hue, 65, 62, Math.max(0.004, fade));
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(p[0], p[1], rr, 0, TAU);
      ctx.stroke();
    });
  }

  function drawFractalTree(x, y, len, angle, depth, maxD) {
    if (depth > maxD || len < 1.3) return;
    const fade = 1 - depth / maxD;
    const hue = 195 + depth * 13;
    ctx.strokeStyle = hsl(hue, 55, 52, 0.035 * fade * fade);
    ctx.lineWidth = Math.max(0.3, (maxD - depth) * 0.35);
    const sway = Math.sin(t * 0.006 + depth * 0.9 + angle) * 0.055;
    const x2 = x + len * Math.cos(angle);
    const y2 = y + len * Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const sa = GA * 0.45;
    drawFractalTree(x2, y2, len / PHI, angle - sa + sway, depth + 1, maxD);
    drawFractalTree(x2, y2, len / PHI, angle + sa + sway, depth + 1, maxD);
  }

  function drawGoldenCircles(ox, oy) {
    for (let i = 1; i <= 10; i++) {
      const r = 18 * Math.pow(PHI, i);
      if (r > Math.max(W, H) * 0.8) break;
      const pulse = Math.sin(t * 0.005 + i * 0.7) * 0.01;
      ctx.strokeStyle = hsl(195 + i * 8, 45, 52, 0.016 + pulse);
      ctx.lineWidth = 0.35;
      ctx.setLineDash([2 + i, 4 + i * 2]);
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function resize() {
    W = Math.round(window.innerWidth * DPR);
    H = Math.round(window.innerHeight * DPR);
    canvas.width = W;
    canvas.height = H;
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    cx = W / 2;
    cy = H / 2;
    buildStars();
    buildGalaxyParticles();
    buildNebulaNodes();
  }

  window.addEventListener('resize', resize);
  resize();

  let canvasVisible = true;
  const canvasObs = new IntersectionObserver(
    (entries) => {
      canvasVisible = entries[0].isIntersecting;
    },
    { threshold: 0 }
  );
  canvasObs.observe(canvas);

  function render() {
    t++;
    if (!canvasVisible) {
      requestAnimationFrame(render);
      return;
    }

    entropy = entropy * 0.94 + mouseVel * 0.18;
    if (entropy > 1) entropy = 1;
    mouseVel *= 0.9;

    ctx.fillStyle = `rgba(5,5,8,${0.22 + entropy * 0.18})`;
    ctx.fillRect(0, 0, W, H);

    const oY = (window.scrollY || 0) * 0.04;
    const mx = (mouseX - 0.5) * 30 * DPR;
    const my = (mouseY - 0.5) * 20 * DPR;

    drawNebulae(oY);
    drawStars(oY);
    drawGoldenCircles(cx + mx * 0.1, cy - oY * 0.25 + my * 0.1);

    const galaxyCx = cx + mx * 0.2;
    const galaxyCy = cy - oY * 0.25 + my * 0.15;
    const mxp = mouseX * W;
    const myp = mouseY * H;
    const dGal = Math.sqrt((mxp - galaxyCx) ** 2 + (myp - galaxyCy) ** 2);
    if (dGal < Math.min(W, H) * 0.28) {
      const proximity = 1 - dGal / (Math.min(W, H) * 0.28);
      entropy = Math.min(1, entropy + proximity * 0.015);
      galaxyHoverAccum += proximity * 0.02;
      if (galaxyHoverAccum > 1) {
        galaxyHoverAccum = 0;
        galaxySwitchIndex = (galaxySwitchIndex + 1) % GALAXIES.length;
      }
    }
    drawGalaxyBlend(galaxyCx, galaxyCy);

    updateMeteors();
    drawMeteors();
    drawSpiralArm(cx + mx * 0.15, cy - oY * 0.2, Math.min(W, H) * 0.38, 1, 195);
    if (entropy > 0.1) {
      drawSpiralArm(cx + mx * 0.15, cy - oY * 0.2, Math.min(W, H) * 0.38, -1, 285);
    }
    drawSunflower(
      cx + mx * 0.2,
      cy - oY * 0.2 + my * 0.15,
      180 + Math.floor(entropy * 120),
      Math.min(W, H) * 0.28
    );

    ctx.save();
    ctx.globalAlpha = Math.min(0.6, 0.15 + entropy * 2.5);
    drawFractalTree(mxp, myp + 40 * DPR, 22 * DPR, -Math.PI / 2 + Math.sin(t * 0.008) * 0.12, 0, 6 + Math.floor(entropy * 3));
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = Math.min(0.75, 0.35 + entropy * 1.2);
    drawRomanesco(cx + mx * 0.1, cy - oY * 0.2 + my * 0.1, Math.min(W, H) * 0.08, t * 0.001, 0, 3);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.15 + Math.sin(t * 0.0005) * 0.05;
    drawFlowerOfLife(cx - Math.min(W, H) * 0.35, cy + Math.min(W, H) * 0.3, Math.min(W, H) * 0.04);
    drawFlowerOfLife(cx + Math.min(W, H) * 0.35, cy - Math.min(W, H) * 0.2, Math.min(W, H) * 0.035);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.12 + entropy * 0.15;
    drawGoldenCircles(cx + mx * 0.3, cy - oY * 0.15 + my * 0.25);
    ctx.restore();

    requestAnimationFrame(render);
  }

  setTimeout(render, 200);
}

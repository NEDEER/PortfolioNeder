import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/* ═══════════════════════════════════════════════════════════════
   LUSION 3D CROSS & PORTAL RING TUNNEL ("IMMERSIVE DEPTH")
   Pinned scroll-driven architectural fly-through synced with ScrollTrigger.
   ═══════════════════════════════════════════════════════════════ */
export function initLusionCrossTunnel() {
  const section = document.getElementById('tunnel');
  const pin = document.getElementById('tunnelPin');
  const canvas = document.getElementById('tunnelCanvas');
  if (!section || !pin || !canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const isMobile = window.innerWidth < 768;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x060911, 0.032);

  const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 140);
  camera.position.set(0, 0, 8);

  const portalCount = 22;
  const zSpacing = 5.2;
  const tunnelGroup = new THREE.Group();
  scene.add(tunnelGroup);

  const portals = [];
  const barHGeo = new THREE.BoxGeometry(1.1, 0.12, 0.12);
  const barVGeo = new THREE.BoxGeometry(0.12, 1.1, 0.12);

  for (let i = 0; i < portalCount; i++) {
    const gate = new THREE.Group();
    const isCobalt = i % 3 === 0;
    const hexColor = isCobalt ? 0x3b66f5 : i % 2 === 0 ? 0x64a2d2 : 0xcbd5e1;

    // Octagonal precision frame ring
    const ringGeo = new THREE.RingGeometry(4.5, 4.62, 8);
    const ringMat = new THREE.MeshBasicMaterial({
      color: hexColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isCobalt ? 0.55 : 0.24,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    gate.add(ring);

    // Corner '+' crosshair sculptures inside each portal gate
    const crossMat = new THREE.MeshBasicMaterial({
      color: isCobalt ? 0x6088ff : 0x94a3b8,
      transparent: true,
      opacity: 0.72,
    });
    [
      [3.35, 3.35],
      [-3.35, 3.35],
      [3.35, -3.35],
      [-3.35, -3.35],
    ].forEach(([cx, cy]) => {
      const ch = new THREE.Mesh(barHGeo, crossMat);
      const cv = new THREE.Mesh(barVGeo, crossMat);
      ch.position.set(cx, cy, 0);
      cv.position.set(cx, cy, 0);
      gate.add(ch, cv);
    });

    gate.position.z = -i * zSpacing;
    gate.rotation.z = i * 0.18;
    tunnelGroup.add(gate);
    portals.push(gate);
  }

  // Deep starfield dust along tunnel core
  const starCount = isMobile ? 240 : 480;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 1.8 + Math.random() * 6.5;
    const theta = Math.random() * Math.PI * 2;
    starPositions[i * 3] = Math.cos(theta) * r;
    starPositions[i * 3 + 1] = Math.sin(theta) * r;
    starPositions[i * 3 + 2] = -Math.random() * (portalCount * zSpacing);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0x8cb8d8,
    size: 0.12,
    transparent: true,
    opacity: 0.75,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  let scrollProgress = 0;
  let targetProgress = 0;
  let mouseX = 0;
  let mouseY = 0;
  let isActive = false;

  const st = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: () => (window.innerWidth < 768 ? '+=240%' : '+=320%'),
    pin,
    scrub: 0.6,
    anticipatePin: 1,
    invalidateOnRefresh: true,
    onEnter: () => { isActive = true; },
    onLeave: () => { isActive = false; },
    onEnterBack: () => { isActive = true; },
    onLeaveBack: () => { isActive = false; },
    onUpdate: (self) => {
      targetProgress = self.progress;
      const cards = document.querySelectorAll('.tunnel-stage-card');
      const n = Math.max(1, cards.length);
      const stageIdx = Math.min(n - 1, Math.floor(self.progress * n));
      cards.forEach((card, idx) => {
        card.classList.toggle('is-active', idx === stageIdx);
        card.classList.toggle('is-past', idx < stageIdx);
      });
      document.querySelectorAll('.tunnel-journey-step').forEach((s, idx) => {
        s.classList.toggle('is-active', idx === stageIdx);
        s.classList.toggle('is-done', idx < stageIdx);
      });
      document.querySelectorAll('.tunnel-journey-line').forEach((l, idx) => l.classList.toggle('is-filled', idx < stageIdx));
      const ghost = document.getElementById('tunnelGhostYear');
      const activeCard = cards[stageIdx];
      if (ghost && activeCard && ghost.textContent !== activeCard.dataset.year) ghost.textContent = activeCard.dataset.year || '';
      const depthEl = document.getElementById('tunnelDepthVal');
      if (depthEl) {
        depthEl.textContent = `${Math.round(self.progress * 100).toString().padStart(3, '0')}%`;
      }
    },
  });

  window.addEventListener(
    'mousemove',
    (e) => {
      mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    },
    { passive: true }
  );

  function resize() {
    const w = pin.clientWidth || window.innerWidth;
    const h = pin.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(resize);
    ro.observe(pin);
  }
  resize();

  const totalDepth = (portalCount - 4) * zSpacing;
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (document.hidden || (!isActive && Math.abs(targetProgress - scrollProgress) < 0.001)) return;

    const t = clock.elapsedTime;
    scrollProgress += (targetProgress - scrollProgress) * 0.1;

    const camZ = 4 - scrollProgress * totalDepth;
    camera.position.x += (mouseX * 1.1 - camera.position.x) * 0.08;
    camera.position.y += (-mouseY * 0.85 - camera.position.y) * 0.08;
    camera.position.z = camZ;
    camera.lookAt(mouseX * 0.35, -mouseY * 0.35, camZ - 14);
    camera.rotation.z = Math.sin(scrollProgress * Math.PI * 2) * 0.14 + mouseX * 0.05;

    for (let i = 0; i < portals.length; i++) {
      portals[i].rotation.z = i * 0.18 + t * (i % 2 === 0 ? 0.12 : -0.1) + scrollProgress * 1.6;
    }

    renderer.render(scene, camera);
  }

  animate();
  return st;
}

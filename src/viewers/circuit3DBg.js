import * as THREE from 'three';

/* ═══════════════════════════════════════════════════════════════
   3D ELECTRONICS MOTHERBOARD BACKGROUND & SIGNAL PULSE ENGINE
   High-FPS instanced 3D PCB, QFP chips, capacitors, copper traces,
   racing electron packets, dynamic cursor light & EM click pulses
   ═══════════════════════════════════════════════════════════════ */
export function initCircuit3DBackground() {
  const canvas = document.getElementById('sacredGeometry');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const isMobile = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x0b0f17, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0f17, 0.0155);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 260);
  camera.position.set(16, 22, 34);
  camera.lookAt(0, 0, -2);

  // ── CALM MATTE SLATE-STEEL PCB LIGHTING ──
  const hemi = new THREE.HemisphereLight(0x64a2d2, 0x0b0f17, 0.45);
  scene.add(hemi);

  const keyCyan = new THREE.DirectionalLight(0x8bbce0, 1.25);
  keyCyan.position.set(28, 42, 24);
  scene.add(keyCyan);

  const rimSapphire = new THREE.DirectionalLight(0x1f4e79, 0.95);
  rimSapphire.position.set(-34, 22, -26);
  scene.add(rimSapphire);

  const fillBlue = new THREE.DirectionalLight(0x4a7ea8, 0.65);
  fillBlue.position.set(-18, 16, 36);
  scene.add(fillBlue);

  // Restrained cursor-following point light gliding across PCB surface
  const cursorLight = new THREE.PointLight(0x64a2d2, 32, 38, 1.6);
  cursorLight.position.set(0, 5.5, 0);
  scene.add(cursorLight);

  // Subtle slate rim glow near processor core
  const coreSapphireLight = new THREE.PointLight(0x3a6d99, 24, 28, 1.7);
  coreSapphireLight.position.set(-10, 4.5, 8);
  scene.add(coreSapphireLight);

  // Root group holding entire motherboard assembly
  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  // ── 1. MATTE DARK PCB SUBSTRATE ──
  const boardSize = 150;
  const boardGeo = new THREE.PlaneGeometry(boardSize, boardSize, 1, 1);
  boardGeo.rotateX(-Math.PI / 2);
  const boardMat = new THREE.MeshStandardMaterial({
    color: 0x0d1320,
    metalness: 0.36,
    roughness: 0.52,
  });
  const boardMesh = new THREE.Mesh(boardGeo, boardMat);
  boardGroup.add(boardMesh);

  // Subtle etched PCB reference grid
  const grid = new THREE.GridHelper(boardSize, 60, 0x182a42, 0x111c2c);
  grid.position.y = 0.015;
  grid.material.transparent = true;
  grid.material.opacity = 0.2;
  boardGroup.add(grid);

  // ── 2. PROCEDURAL 45° / ORTHOGONAL PCB TRACES ──
  const cyanTraceVerts = [];
  const amberTraceVerts = [];
  const signalRoutes = []; // Array of { points: THREE.Vector3[], isAmber: boolean }
  const viaPositions = [];

  function pushRoute(pts, isAmber = false) {
    const targetVerts = isAmber ? amberTraceVerts : cyanTraceVerts;
    const vecs = [];
    for (let i = 0; i < pts.length; i++) {
      const p = new THREE.Vector3(pts[i][0], 0.055, pts[i][1]);
      vecs.push(p);
      if (i > 0) {
        targetVerts.push(vecs[i - 1].x, vecs[i - 1].y, vecs[i - 1].z);
        targetVerts.push(p.x, p.y, p.z);
      }
    }
    signalRoutes.push({ points: vecs, isAmber });
    const last = pts[pts.length - 1];
    viaPositions.push([last[0], last[1], isAmber]);
  }

  // Fan-out orthogonal + 45-degree bus traces from central QFP-64 processor
  const cpuHalf = 4.6;
  const fanSides = [
    { dir: [1, 0], perp: [0, 1] },
    { dir: [-1, 0], perp: [0, 1] },
    { dir: [0, 1], perp: [1, 0] },
    { dir: [0, -1], perp: [1, 0] },
  ];

  fanSides.forEach((s, sideIdx) => {
    const lanes = 14;
    for (let i = 0; i < lanes; i++) {
      const offset = (i - (lanes - 1) / 2) * 0.56;
      const sx = s.dir[0] * cpuHalf + s.perp[0] * offset;
      const sz = s.dir[1] * cpuHalf + s.perp[1] * offset;

      const straight1 = 2.6 + (i % 4) * 1.4 + (Math.abs(offset) * 0.9);
      const p1x = sx + s.dir[0] * straight1;
      const p1z = sz + s.dir[1] * straight1;

      const spreadSign = offset >= 0 ? 1 : -1;
      const diagLen = 2.8 + Math.abs(offset) * 2.2 + (i % 3) * 1.1;
      const p2x = p1x + (s.dir[0] + s.perp[0] * spreadSign) * diagLen;
      const p2z = p1z + (s.dir[1] + s.perp[1] * spreadSign) * diagLen;

      const straight2 = 16 + ((i * 7 + sideIdx * 5) % 24);
      const p3x = p2x + s.dir[0] * straight2;
      const p3z = p2z + s.dir[1] * straight2;

      const bend2 = ((i % 2 === 0 ? 1 : -1) * (3 + (i % 5) * 1.5));
      const p4x = p3x + (s.dir[0] + s.perp[0] * Math.sign(bend2)) * Math.abs(bend2);
      const p4z = p3z + (s.dir[1] + s.perp[1] * Math.sign(bend2)) * Math.abs(bend2);

      const p5x = p4x + s.dir[0] * (8 + (i % 4) * 3);
      const p5z = p4z + s.dir[1] * (8 + (i % 4) * 3);

      const isAmber = (i + sideIdx) % 5 === 0;
      pushRoute([[sx, sz], [p1x, p1z], [p2x, p2z], [p3x, p3z], [p4x, p4z], [p5x, p5z]], isAmber);
    }
  });

  // Outer perimeter multi-lane highway buses
  const busOffsets = [-38, -36.5, -28, -26.8, -19, 19, 26.8, 28, 36.5, 38];
  busOffsets.forEach((b, idx) => {
    const isAmber = idx % 3 === 1;
    pushRoute([[-56, b], [-22, b], [-16, b + (b > 0 ? 4 : -4)], [18, b + (b > 0 ? 4 : -4)], [24, b], [56, b]], isAmber);
    pushRoute([[b, -56], [b, -24], [b + (b > 0 ? 4 : -4), -18], [b + (b > 0 ? 4 : -4), 16], [b, 22], [b, 56]], !isAmber && idx % 4 === 0);
  });

  const cyanGeo = new THREE.BufferGeometry();
  cyanGeo.setAttribute('position', new THREE.Float32BufferAttribute(cyanTraceVerts, 3));
  const cyanMat = new THREE.LineBasicMaterial({
    color: 0x64a2d2,
    transparent: true,
    opacity: 0.24,
  });
  boardGroup.add(new THREE.LineSegments(cyanGeo, cyanMat));

  const sapphireGeo = new THREE.BufferGeometry();
  sapphireGeo.setAttribute('position', new THREE.Float32BufferAttribute(amberTraceVerts, 3));
  const sapphireMat = new THREE.LineBasicMaterial({
    color: 0x4782b1,
    transparent: true,
    opacity: 0.2,
  });
  boardGroup.add(new THREE.LineSegments(sapphireGeo, sapphireMat));

  // ── 3. CENTRAL QFP-64 MICROPROCESSOR & SUB-IC PACKAGES ──
  function createICChip(x, z, size, height, pinCountPerSide, glowColor) {
    const chipGroup = new THREE.Group();
    chipGroup.position.set(x, 0, z);

    // Metallic pad frame beneath package
    const baseGeo = new THREE.BoxGeometry(size + 0.6, 0.12, size + 0.6);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x162436,
      metalness: 0.85,
      roughness: 0.25,
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.06;
    chipGroup.add(base);

    // Dark matte silicon epoxy package
    const bodyGeo = new THREE.BoxGeometry(size, height, size);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0b0e15,
      metalness: 0.35,
      roughness: 0.32,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = height / 2 + 0.12;
    chipGroup.add(body);

    // Glowing etched silicon die perimeter on chip top
    const ringGeo = new THREE.RingGeometry(size * 0.24, size * 0.29, 4);
    ringGeo.rotateX(-Math.PI / 2);
    ringGeo.rotateY(Math.PI / 4);
    const ringMat = new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = height + 0.135;
    chipGroup.add(ring);

    // Corner pin-1 dot marker
    const dotGeo = new THREE.CircleGeometry(size * 0.04, 12);
    dotGeo.rotateX(-Math.PI / 2);
    const dot = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: glowColor }));
    dot.position.set(-size * 0.36, height + 0.14, -size * 0.36);
    chipGroup.add(dot);

    // Metallic gull-wing pins along all 4 sides using InstancedMesh
    const totalPins = pinCountPerSide * 4;
    const pinGeo = new THREE.BoxGeometry(0.18, 0.14, 0.75);
    const pinMat = new THREE.MeshStandardMaterial({
      color: 0x8ea8c3,
      metalness: 0.92,
      roughness: 0.16,
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: 0.14,
    });
    const pinsMesh = new THREE.InstancedMesh(pinGeo, pinMat, totalPins);
    const dummy = new THREE.Object3D();
    let pIdx = 0;
    const half = size / 2 + 0.32;
    const span = size * 0.84;

    for (let side = 0; side < 4; side++) {
      for (let k = 0; k < pinCountPerSide; k++) {
        const t = pinCountPerSide === 1 ? 0 : (k / (pinCountPerSide - 1) - 0.5) * span;
        if (side === 0) {
          dummy.position.set(t, 0.14, half);
          dummy.rotation.y = 0;
        } else if (side === 1) {
          dummy.position.set(t, 0.14, -half);
          dummy.rotation.y = 0;
        } else if (side === 2) {
          dummy.position.set(half, 0.14, t);
          dummy.rotation.y = Math.PI / 2;
        } else {
          dummy.position.set(-half, 0.14, t);
          dummy.rotation.y = Math.PI / 2;
        }
        dummy.updateMatrix();
        pinsMesh.setMatrixAt(pIdx++, dummy.matrix);
      }
    }
    chipGroup.add(pinsMesh);
    boardGroup.add(chipGroup);
    return { ringMat, body };
  }

  const heroChip = createICChip(0, 0, 8.2, 0.95, 16, 0x64a2d2);
  createICChip(-19, 14, 4.4, 0.62, 10, 0x8cb8d8);
  createICChip(20, -15, 4.6, 0.65, 10, 0x64a2d2);
  createICChip(-22, -20, 3.6, 0.55, 8, 0x4782b1);
  createICChip(22, 18, 3.8, 0.58, 8, 0x8cb8d8);

  // ── 4. INSTANCED ELECTROLYTIC CAPACITORS + GLOWING BASE RINGS ──
  const capLocations = [];
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2 + (i % 3) * 0.18;
    const rad = 11.5 + (i % 5) * 7.8;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    if (Math.abs(x) < 7 && Math.abs(z) < 7) continue;
    capLocations.push({ x, z, isAmber: i % 2 === 0, scale: 0.7 + (i % 3) * 0.25 });
  }

  const capBodyGeo = new THREE.CylinderGeometry(0.78, 0.78, 2.2, 18);
  const capBodyMat = new THREE.MeshStandardMaterial({
    color: 0x0f141e,
    metalness: 0.65,
    roughness: 0.28,
  });
  const capInst = new THREE.InstancedMesh(capBodyGeo, capBodyMat, capLocations.length);

  const capTopGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.12, 18);
  const capTopMat = new THREE.MeshStandardMaterial({
    color: 0xb8c8d8,
    metalness: 0.9,
    roughness: 0.18,
  });
  const capTopInst = new THREE.InstancedMesh(capTopGeo, capTopMat, capLocations.length);

  const capRingGeo = new THREE.RingGeometry(0.84, 1.08, 24);
  capRingGeo.rotateX(-Math.PI / 2);
  const capRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });
  const capRingInst = new THREE.InstancedMesh(capRingGeo, capRingMat, capLocations.length);

  const dummy = new THREE.Object3D();
  capLocations.forEach((c, idx) => {
    const h = 2.2 * c.scale;
    dummy.position.set(c.x, h / 2, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.scale, c.scale, c.scale);
    dummy.updateMatrix();
    capInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(c.x, h + 0.05, c.z);
    dummy.updateMatrix();
    capTopInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(c.x, 0.05, c.z);
    dummy.scale.set(c.scale, 1, c.scale);
    dummy.updateMatrix();
    capRingInst.setMatrixAt(idx, dummy.matrix);
    capRingInst.setColorAt(idx, new THREE.Color(c.isAmber ? 0x4782b1 : 0x7ea3c0));
  });
  capRingInst.instanceColor.needsUpdate = true;
  boardGroup.add(capInst, capTopInst, capRingInst);

  // ── 5. INSTANCED SMD COMPONENTS & COPPER VIAS ──
  const smdCount = 180;
  const smdGeo = new THREE.BoxGeometry(0.95, 0.34, 0.48);
  const smdMat = new THREE.MeshStandardMaterial({
    color: 0x1e2838,
    metalness: 0.78,
    roughness: 0.25,
  });
  const smdInst = new THREE.InstancedMesh(smdGeo, smdMat, smdCount);
  for (let i = 0; i < smdCount; i++) {
    const rx = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const rz = ((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1;
    const px = (rx - 0.5) * 92;
    const pz = (rz - 0.5) * 92;
    if (Math.abs(px) < 6.5 && Math.abs(pz) < 6.5) {
      dummy.scale.set(0, 0, 0);
    } else {
      dummy.position.set(px, 0.18, pz);
      dummy.rotation.set(0, (i % 2) * (Math.PI / 2), 0);
      dummy.scale.set(0.8 + (i % 3) * 0.25, 1, 0.8 + (i % 2) * 0.25);
    }
    dummy.updateMatrix();
    smdInst.setMatrixAt(i, dummy.matrix);
  }
  boardGroup.add(smdInst);

  // Via copper pads
  const viaGeo = new THREE.RingGeometry(0.18, 0.34, 14);
  viaGeo.rotateX(-Math.PI / 2);
  const viaMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
  });
  const viaInst = new THREE.InstancedMesh(viaGeo, viaMat, viaPositions.length);
  viaPositions.forEach((v, idx) => {
    dummy.position.set(v[0], 0.06, v[1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    viaInst.setMatrixAt(idx, dummy.matrix);
    viaInst.setColorAt(idx, new THREE.Color(v[2] ? 0x4782b1 : 0x7ea3c0));
  });
  viaInst.instanceColor.needsUpdate = true;
  boardGroup.add(viaInst);

  // ── 6. CALM SIGNAL PULSES ALONG TRACES ──
  function createGlowSpriteTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(210,228,244,0.82)');
    g.addColorStop(0.28, 'rgba(100,162,210,0.45)');
    g.addColorStop(0.6, 'rgba(71,130,177,0.14)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  const pulseCount = isMobile ? 48 : 96;
  const pulses = [];
  for (let i = 0; i < pulseCount; i++) {
    const routeIdx = i % signalRoutes.length;
    pulses.push({
      routeIdx,
      progress: Math.random(),
      speed: 0.09 + Math.random() * 0.22,
      boost: 0,
    });
  }

  const pulsePositions = new Float32Array(pulseCount * 3);
  const pulseColors = new Float32Array(pulseCount * 3);
  const pulseGeo = new THREE.BufferGeometry();
  pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));
  pulseGeo.setAttribute('color', new THREE.BufferAttribute(pulseColors, 3));

  const pulseMat = new THREE.PointsMaterial({
    size: isMobile ? 1.5 : 1.8,
    map: createGlowSpriteTexture(),
    vertexColors: true,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
  boardGroup.add(pulsePoints);

  // ── 7. ELECTROMAGNETIC CLICK / HOVER RIPPLE RING ("FAZET") ──
  const waveRingGeo = new THREE.RingGeometry(0.8, 1.45, 48);
  waveRingGeo.rotateX(-Math.PI / 2);
  const waveRingMat = new THREE.MeshBasicMaterial({
    color: 0x64a2d2,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const waveRing = new THREE.Mesh(waveRingGeo, waveRingMat);
  waveRing.position.y = 0.08;
  boardGroup.add(waveRing);

  let waveActive = false;
  let waveProgress = 0;
  let waveOriginX = 0;
  let waveOriginZ = 0;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(0, 0);
  const boardPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPoint = new THREE.Vector3();

  // ── LUSION HERO IRIDESCENT MORPHING TORUS RIBBON & SPATIAL HALO ──
  const lusionGroup = new THREE.Group();
  lusionGroup.position.set(0, 6.2, 0);
  scene.add(lusionGroup);

  const ribbonShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uOpacity: { value: 0.72 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uVelocity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vWave;
      void main() {
        float wave = sin(position.x * 0.9 + uTime * 1.4) * cos(position.y * 0.9 - uTime * 1.1) * (0.24 + uVelocity * 0.14);
        vec3 displaced = position + normal * wave;
        vWave = wave;
        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying float vWave;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.4);
        vec3 cobalt = vec3(0.231, 0.400, 0.961);
        vec3 slateIce = vec3(0.392, 0.635, 0.824);
        vec3 obsidian = vec3(0.055, 0.082, 0.141);
        vec3 col = mix(obsidian, cobalt, fresnel * 0.95);
        col = mix(col, slateIce, clamp(fresnel * 0.7 + vWave * 0.6, 0.0, 1.0) * 0.65);
        gl_FragColor = vec4(col, uOpacity * (0.35 + fresnel * 0.65));
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const ribbonMesh = new THREE.Mesh(new THREE.TorusKnotGeometry(3.4, 0.85, 160, 28, 2, 3), ribbonShaderMat);
  lusionGroup.add(ribbonMesh);

  const haloWireMat = new THREE.MeshBasicMaterial({
    color: 0x3b66f5,
    wireframe: true,
    transparent: true,
    opacity: 0.12,
  });
  const haloWireMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(5.6, 2), haloWireMat);
  lusionGroup.add(haloWireMesh);

  function triggerPulseAtScreen(clientX, clientY, surgeColorHex = 0x64a2d2) {
    if (clientX !== undefined && clientY !== undefined) {
      pointerNDC.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
      raycaster.setFromCamera(pointerNDC, camera);
      if (raycaster.ray.intersectPlane(boardPlane, hitPoint)) {
        waveOriginX = Math.max(-45, Math.min(45, hitPoint.x));
        waveOriginZ = Math.max(-45, Math.min(45, hitPoint.z));
      }
    } else {
      waveOriginX = 0;
      waveOriginZ = 0;
    }
    waveRing.position.set(waveOriginX, 0.09, waveOriginZ);
    waveRingMat.color.setHex(surgeColorHex);
    waveActive = true;
    waveProgress = 0;

    // Supercharge pulses momentarily
    pulses.forEach((p, idx) => {
      if (idx % 2 === 0) p.boost = 1.0;
    });
  }

  window.__triggerCircuitPulse = (x, y) => {
    const useIce = Math.random() > 0.5;
    triggerPulseAtScreen(x, y, useIce ? 0x8cb8d8 : 0x64a2d2);
  };

  // Interactive pointer tracking
  let mouseNX = 0;
  let mouseNY = 0;
  let targetLightX = 0;
  let targetLightZ = 0;

  window.addEventListener('mousemove', (e) => {
    mouseNX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseNY = (e.clientY / window.innerHeight - 0.5) * 2;
    pointerNDC.set(mouseNX, -mouseNY);
    raycaster.setFromCamera(pointerNDC, camera);
    if (raycaster.ray.intersectPlane(boardPlane, hitPoint)) {
      targetLightX = Math.max(-42, Math.min(42, hitPoint.x));
      targetLightZ = Math.max(-42, Math.min(42, hitPoint.z));
    }
  });

  // Trigger EM wave on clicks on empty / hero / canvas areas
  window.addEventListener('click', (e) => {
    if (e.target.closest('button, a, .pg-project-box, .project-modal, .cv-modal, .lightbox, nav')) return;
    triggerPulseAtScreen(e.clientX, e.clientY, 0x64a2d2);
  });

  // Auto-pause rendering when scrolled deeply inside full-screen Section 01 PCB 3D canvas
  let pcbSectionActive = false;
  const pcbSection = document.getElementById('exploded-pcb');
  if (pcbSection) {
    new IntersectionObserver(
      (entries) => {
        // Pause only when Section 01 is dominating the viewport (>75%)
        pcbSectionActive = entries[0].intersectionRatio > 0.78;
      },
      { threshold: [0, 0.5, 0.78, 1] }
    ).observe(pcbSection);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const cyanC = new THREE.Color(0x4f7eff);
  const iceC = new THREE.Color(0x64a2d2);
  const clock = new THREE.Clock();
  let smoothVel = 0;

  function samplePolyline(pts, t) {
    const segs = pts.length - 1;
    const scaled = t * segs;
    const i = Math.min(segs - 1, Math.floor(scaled));
    const localT = scaled - i;
    const a = pts[i];
    const b = pts[i + 1];
    return [a.x + (b.x - a.x) * localT, a.y + 0.08, a.z + (b.z - a.z) * localT];
  }

  function animate() {
    requestAnimationFrame(animate);
    if (document.hidden || pcbSectionActive) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    const rawVel = Math.max(-40, Math.min(40, window.__scrollVelocity || 0));
    smoothVel += (rawVel - smoothVel) * 0.08;
    const velEnergy = Math.min(1.6, Math.abs(smoothVel) * 0.045);

    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollT = Math.min(1, Math.max(0, (window.scrollY || 0) / docH));

    // Smooth camera flyover synced with Lenis scroll velocity
    const camRadius = 33 + Math.sin(scrollT * Math.PI) * 9 - velEnergy * 1.4;
    const camAngle = elapsed * 0.04 + scrollT * Math.PI * 0.85 + mouseNX * 0.14 + smoothVel * 0.004;
    const camHeight = 16.5 + Math.cos(scrollT * Math.PI * 2) * 3.5 - mouseNY * 2.4;

    camera.position.lerp(
      new THREE.Vector3(Math.sin(camAngle) * camRadius, camHeight, Math.cos(camAngle) * camRadius),
      0.06
    );
    camera.lookAt(mouseNX * 2.5, 0, -scrollT * 6 + mouseNY * 1.5);

    // Cursor light tracks board pointer cleanly without glaring hotspots
    cursorLight.position.x += (targetLightX - cursorLight.position.x) * 0.12;
    cursorLight.position.z += (targetLightZ - cursorLight.position.z) * 0.12;
    cursorLight.intensity = 28 + Math.sin(elapsed * 2.4) * 4 + velEnergy * 10 + (waveActive ? 16 : 0);

    // Hero Lusion fluid ribbon motion & smooth fade past top hero fold
    const heroFade = Math.max(0, 1 - scrollT * 4.5);
    ribbonShaderMat.uniforms.uTime.value = elapsed;
    ribbonShaderMat.uniforms.uVelocity.value = velEnergy;
    ribbonShaderMat.uniforms.uOpacity.value = 0.72 * heroFade;
    haloWireMat.opacity = 0.11 * heroFade;
    lusionGroup.visible = heroFade > 0.01;
    if (lusionGroup.visible) {
      lusionGroup.rotation.y = elapsed * 0.22 + mouseNX * 0.45 + smoothVel * 0.008;
      lusionGroup.rotation.x = Math.sin(elapsed * 0.3) * 0.18 - mouseNY * 0.25;
      haloWireMesh.rotation.y = -elapsed * 0.14;
      haloWireMesh.rotation.z = elapsed * 0.08;
    }

    // Subtle heartbeat on hero processor etched die & ambient traces
    heroChip.ringMat.opacity = 0.34 + Math.sin(elapsed * 2.0) * 0.1 + velEnergy * 0.08;
    cyanMat.opacity = 0.20 + Math.sin(elapsed * 1.2) * 0.03 + velEnergy * 0.04;

    // EM click wave animation
    if (waveActive) {
      waveProgress += dt * 1.6;
      const scale = 1 + waveProgress * 28;
      waveRing.scale.set(scale, 1, scale);
      waveRingMat.opacity = Math.max(0, 0.36 * (1 - waveProgress));
      if (waveProgress >= 1) {
        waveActive = false;
        waveRingMat.opacity = 0;
      }
    }

    // Advance signal pulses along PCB routes accelerated smoothly by scroll velocity
    const posAttr = pulseGeo.attributes.position;
    const colAttr = pulseGeo.attributes.color;
    for (let i = 0; i < pulseCount; i++) {
      const p = pulses[i];
      p.boost = Math.max(0, p.boost - dt * 1.4);
      p.progress = (p.progress + p.speed * (1 + p.boost * 1.8 + velEnergy) * dt) % 1;
      const route = signalRoutes[p.routeIdx];
      const pt = samplePolyline(route.points, p.progress);
      posAttr.setXYZ(i, pt[0], pt[1], pt[2]);

      const c = route.isAmber ? cyanC : iceC;
      const b = 1 + p.boost * 0.6;
      colAttr.setXYZ(i, c.r * b, c.g * b, c.b * b);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;

    renderer.render(scene, camera);
  }

  animate();
}

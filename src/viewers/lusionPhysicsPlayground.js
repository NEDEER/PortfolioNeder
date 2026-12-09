import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/* ═══════════════════════════════════════════════════════════════
   LUSION INTERACTIVE 3D MEJRI NEDER AVATAR & ELECTRONICS SANDBOX
   Cursor-tracking 3D human character model (sculpted head, hair,
   eyebrows, blinking brown eyes, clubmaster glasses, headphones,
   trimmed mustache, smile, forest-emerald varsity jacket & hands)
   + 35 authentic 3D electronic components in real-time physics orbit.
   ═══════════════════════════════════════════════════════════════ */
export function initLusionPhysicsPlayground() {
  const container = document.getElementById('physicsPlaygroundStage');
  const canvas = document.getElementById('physicsCanvas');
  if (!container || !canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  if (!container.hasAttribute('tabindex')) container.setAttribute('tabindex', '0');

  const isMobile = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
  camera.position.set(0, 0, 14.5);

  // Studio Portrait + Electric Rim Lighting (warm front key + dome blue rim)
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x161b26, 1.12));

  const keyLight = new THREE.DirectionalLight(0xfff5ea, 2.25);
  keyLight.position.set(6, 10, 12);
  scene.add(keyLight);

  const portraitFill = new THREE.DirectionalLight(0xffdfc4, 0.95);
  portraitFill.position.set(-5, 2, 11);
  scene.add(portraitFill);

  const cobaltLight = new THREE.PointLight(0x3b66f5, 34, 26, 1.4);
  cobaltLight.position.set(-6, 4, 5);
  scene.add(cobaltLight);

  const rimLight = new THREE.PointLight(0x64a2d2, 26, 24, 1.5);
  rimLight.position.set(6, -3, 4);
  scene.add(rimLight);

  // ── 3D HOLOGRAPHIC RADAR FLOOR UNDER ROBOT ────────────────────
  const floorGroup = new THREE.Group();
  floorGroup.position.set(0, -3.25, -0.2);
  floorGroup.rotation.x = Math.PI * 0.44;
  scene.add(floorGroup);

  const radarRingMats = [];
  for (const [radius, opacity, hex] of [
    [2.6, 0.28, 0x3b66f5],
    [4.1, 0.2, 0x64a2d2],
    [5.8, 0.13, 0x3b66f5],
  ]) {
    const rMat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity });
    const rMesh = new THREE.Mesh(new THREE.RingGeometry(radius - 0.025, radius + 0.025, 64), rMat);
    floorGroup.add(rMesh);
    radarRingMats.push({ mat: rMat, baseOpacity: opacity });
  }

  const radialTickPositions = [];
  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * Math.PI * 2;
    radialTickPositions.push(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 0, Math.cos(a) * 5.9, Math.sin(a) * 5.9, 0);
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(radialTickPositions, 3));
  floorGroup.add(new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({ color: 0x64a2d2, transparent: true, opacity: 0.14 })));

  // ── 3D EXPANDING SHOCKWAVE RING POOL ─────────────────────────
  const shockPool = [];
  const shockGeo = new THREE.RingGeometry(0.45, 0.56, 48);
  for (let i = 0; i < 4; i++) {
    const sMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const sMesh = new THREE.Mesh(shockGeo, sMat);
    sMesh.visible = false;
    scene.add(sMesh);
    shockPool.push({ mesh: sMesh, mat: sMat, life: 0 });
  }
  let nextShockIdx = 0;
  function spawnShockRing(x, y) {
    const item = shockPool[nextShockIdx];
    nextShockIdx = (nextShockIdx + 1) % shockPool.length;
    item.mesh.position.set(x, y, 0.4);
    item.mesh.scale.setScalar(0.35);
    item.mesh.visible = true;
    item.life = 1;
    item.mat.opacity = 0.85;
  }

  // ── 3D JAGGED ELECTRIC ARC POOL (ROBOT <-> ELECTRONICS) ────────
  const ARC_SEGS = 10;
  const arcPool = [];
  for (let i = 0; i < 4; i++) {
    const posArr = new Float32Array((ARC_SEGS + 1) * 3);
    const aGeo = new THREE.BufferGeometry();
    aGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const aMat = new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0 });
    const aLine = new THREE.Line(aGeo, aMat);
    aLine.visible = false;
    scene.add(aLine);
    arcPool.push({ line: aLine, geo: aGeo, mat: aMat, arr: posArr, life: 0 });
  }
  let nextArcIdx = 0;
  function spawnElectricArc(x1, y1, z1, x2, y2, z2, jag = 0.35) {
    const arc = arcPool[nextArcIdx];
    nextArcIdx = (nextArcIdx + 1) % arcPool.length;
    for (let s = 0; s <= ARC_SEGS; s++) {
      const f = s / ARC_SEGS;
      const env = Math.sin(f * Math.PI);
      arc.arr[s * 3] = x1 + (x2 - x1) * f + (Math.random() - 0.5) * jag * env;
      arc.arr[s * 3 + 1] = y1 + (y2 - y1) * f + (Math.random() - 0.5) * jag * env;
      arc.arr[s * 3 + 2] = z1 + (z2 - z1) * f + (Math.random() - 0.5) * jag * 0.6 * env;
    }
    arc.geo.attributes.position.needsUpdate = true;
    arc.line.visible = true;
    arc.life = 1;
    arc.mat.opacity = 0.92;
  }

  // ── 3D SCULPTED HUMAN CHARACTER MODEL (MEJRI NEDER) ──────────
  function makeHumanSkinTexture() {
    // Equirectangular UV matching Three.js SphereGeometry (u=0.25 -> cx=256 is +Z front face)
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#c88c67';
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle skin grain
    for (let s = 0; s < 2200; s++) {
      const gx = 120 + Math.random() * 272;
      const gy = 140 + Math.random() * 260;
      ctx.fillStyle = s % 2 ? 'rgba(255,216,188,0.035)' : 'rgba(98,58,42,0.035)';
      ctx.fillRect(gx, gy, 2, 2);
    }

    // Soft orbital ambient occlusion around left/right eye sockets
    for (const ex of [214, 298]) {
      const sock = ctx.createRadialGradient(ex, 232, 4, ex, 232, 34);
      sock.addColorStop(0, 'rgba(98, 56, 40, 0.22)');
      sock.addColorStop(1, 'rgba(98, 56, 40, 0)');
      ctx.fillStyle = sock;
      ctx.fillRect(ex - 40, 190, 80, 80);
    }

    // Warm nose tip + cheek undertones
    for (const [wx, wy, r, a] of [
      [256, 266, 30, 0.2],
      [196, 274, 48, 0.24],
      [316, 274, 48, 0.24],
    ]) {
      const g = ctx.createRadialGradient(wx, wy, 4, wx, wy, r);
      g.addColorStop(0, `rgba(214, 118, 88, ${a})`);
      g.addColorStop(1, 'rgba(214, 118, 88, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(wx - r, wy - r, r * 2, r * 2);
    }

    // Subtle temple hair-fade gradient & light lower-jaw stubble shade
    const fadeTop = ctx.createLinearGradient(0, 140, 0, 188);
    fadeTop.addColorStop(0, 'rgba(24, 20, 20, 0.35)');
    fadeTop.addColorStop(1, 'rgba(24, 20, 20, 0)');
    ctx.fillStyle = fadeTop;
    ctx.fillRect(140, 140, 232, 50);

    const jawGrad = ctx.createRadialGradient(256, 368, 18, 256, 368, 92);
    jawGrad.addColorStop(0, 'rgba(42, 30, 24, 0.13)');
    jawGrad.addColorStop(1, 'rgba(42, 30, 24, 0)');
    ctx.fillStyle = jawGrad;
    ctx.fillRect(150, 280, 212, 160);

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeIrisTexture() {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    const c = 128;

    const irisBase = ctx.createRadialGradient(c, c, 28, c, c, 124);
    irisBase.addColorStop(0, '#4f2c17');
    irisBase.addColorStop(0.55, '#31190c');
    irisBase.addColorStop(0.88, '#1a0c06');
    irisBase.addColorStop(1, '#0e0704');
    ctx.fillStyle = irisBase;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2;
      ctx.strokeStyle = i % 2 ? 'rgba(138, 84, 48, 0.28)' : 'rgba(26, 12, 6, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(ang) * 44, c + Math.sin(ang) * 44);
      ctx.lineTo(c + Math.cos(ang) * 114, c + Math.sin(ang) * 114);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(c, c, 46, 0, Math.PI * 2);
    ctx.fillStyle = '#050507';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(c - 30, c - 32, 16, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c + 28, c + 30, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(219, 234, 254, 0.6)';
    ctx.fill();

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeHairTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#151418';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(42, 40, 48, 0.55)' : 'rgba(8, 8, 10, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (Math.random() - 0.5) * 14, y - 8, x + (Math.random() - 0.5) * 18, y - 18);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function makeMustacheTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 512, 128);
    for (let i = 0; i < 900; i++) {
      const u = Math.random() * 2 - 1;
      const absU = Math.abs(u);
      const densMask = Math.exp(-Math.pow((absU - 0.36) / 0.42, 2)) + 0.35 * Math.exp(-Math.pow(absU / 0.14, 2));
      if (Math.random() > densMask * 0.95) continue;
      const x = 256 + u * 195;
      const archY = 50 + absU * 26 + (Math.random() - 0.5) * 20;
      const dir = u >= 0 ? 1 : -1;
      const len = 10 + Math.random() * 14;
      ctx.strokeStyle = i % 4 === 0 ? 'rgba(34, 28, 28, 0.85)' : 'rgba(18, 15, 16, 0.92)';
      ctx.lineWidth = 1.6 + Math.random() * 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, archY);
      ctx.quadraticCurveTo(x + dir * len * 0.6, archY + 2, x + dir * len, archY + 8);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeJacketFabricTexture() {
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#18473a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(6, 20, 16, 0.08)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  function makeJacketPatchTexture(kind) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 256;
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    if (kind === 'crest') {
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.94)';
      ctx.lineWidth = 10;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
      ctx.font = '700 172px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('A', 128, 136);
      ctx.strokeText('A', 128, 136);
      ctx.font = 'italic 700 68px Georgia, serif';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.fillText('N', 128, 140);
    } else {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
      ctx.font = 'italic 600 30px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('Built on legacy', 128, 86);
      ctx.font = 'italic 500 22px Georgia, serif';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.86)';
      ctx.fillText('Classic since day one', 128, 128);
      ctx.fillText('Est. 1995', 128, 170);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createHumanHeadGeometry() {
    const geo = new THREE.SphereGeometry(1.0, 88, 68);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Leaner oval male cranium proportions matching his selfie
      x *= 0.99;
      y *= 1.38;
      z *= 1.13;

      if (Math.abs(x) > 0.72) {
        x = Math.sign(x) * (0.72 + (Math.abs(x) - 0.72) * 0.74);
      }

      if (y < 0.08) {
        const tLow = Math.min(1, (0.08 - y) / 1.46);
        const jawTaper = 1 - Math.pow(tLow, 1.38) * 0.36;
        x *= jawTaper;
        if (z > 0) z *= 1 - Math.pow(tLow, 1.9) * 0.14;
      }

      if (z > 0.18) {
        const brow = Math.exp(-Math.pow((y - 0.34) / 0.15, 2) - Math.pow(x / 0.65, 2));
        z += brow * 0.06;

        const cheekL = Math.exp(-Math.pow((x + 0.44) / 0.24, 2) - Math.pow((y + 0.1) / 0.22, 2));
        const cheekR = Math.exp(-Math.pow((x - 0.44) / 0.24, 2) - Math.pow((y + 0.1) / 0.22, 2));
        z += (cheekL + cheekR) * 0.055;

        const sockL = Math.exp(-Math.pow((x + 0.34) / 0.2, 2) - Math.pow((y - 0.14) / 0.15, 2));
        const sockR = Math.exp(-Math.pow((x - 0.34) / 0.2, 2) - Math.pow((y - 0.14) / 0.15, 2));
        z -= (sockL + sockR) * 0.155;

        // SEAMLESS VERTEX-SCULPTED NOSE (glabella -> bridge -> rounded tip + wings)
        if (y > -0.27 && y < 0.32) {
          const tNose = THREE.MathUtils.clamp((0.28 - y) / 0.44, 0, 1);
          const halfW = 0.095 + tNose * 0.048;
          const ridge = Math.exp(-Math.pow(x / halfW, 2));
          const vertEnv = Math.sin(Math.pow(tNose, 0.72) * Math.PI * 0.85);
          z += ridge * vertEnv * 0.22;

          const alaeL = Math.exp(-Math.pow((x + 0.12) / 0.075, 2) - Math.pow((y + 0.17) / 0.065, 2));
          const alaeR = Math.exp(-Math.pow((x - 0.12) / 0.075, 2) - Math.pow((y + 0.17) / 0.065, 2));
          z += (alaeL + alaeR) * 0.075;
        }

        const philtrum = Math.exp(-Math.pow(x / 0.065, 2) - Math.pow((y + 0.31) / 0.08, 2));
        z -= philtrum * 0.025;

        const chin = Math.exp(-Math.pow(x / 0.28, 2) - Math.pow((y + 1.03) / 0.22, 2));
        z += chin * 0.115;
      }

      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createHairCapGeometry() {
    const geo = new THREE.SphereGeometry(1.0, 72, 54);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      x *= 1.015;
      y *= 1.405;
      z *= 1.16;

      if (Math.abs(x) > 0.73) {
        x = Math.sign(x) * (0.73 + (Math.abs(x) - 0.73) * 0.75);
      }

      const hairlineY = 0.56 + Math.pow(x / 0.96, 2) * 0.06 + (z < 0 ? z * 0.75 : 0);
      const d = y - hairlineY;
      if (d < 0.09) {
        const t = THREE.MathUtils.clamp((0.09 - d) / 0.34, 0, 1);
        const tuck = 1 - t * 0.28;
        x *= tuck;
        z *= tuck;
        if (d < 0) y = hairlineY + d * 0.12;
      } else {
        const cropVol = Math.exp(-Math.pow(x / 0.78, 2)) * 0.032;
        y += cropVol;
      }
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createJacketTorsoGeometry() {
    const geo = new THREE.CylinderGeometry(0.95, 0.84, 1.82, 48, 26, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      x *= 1.66;
      z *= 0.84;

      if (y > 0.3) {
        const edgeRatio = Math.min(1, Math.hypot(x / 1.58, z / 0.8));
        y -= Math.pow(edgeRatio, 1.6) * 0.35;
      }
      if (z > 0.1 && y > -0.45 && y < 0.65) {
        const chestFull = Math.cos(((y - 0.15) / 0.65) * Math.PI * 0.5) * 0.1;
        z += Math.max(0, chestFull);
      }

      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }

  const skinTex = makeHumanSkinTexture();
  const irisTex = makeIrisTexture();
  const hairTex = makeHairTexture();
  const stacheTex = makeMustacheTexture();
  const jacketTex = makeJacketFabricTexture();

  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skinTex,
    roughness: 0.54,
    metalness: 0.02,
    clearcoat: 0.04,
    sheen: 0.28,
    sheenColor: new THREE.Color(0xffd2b3),
  });
  const skinShadowMat = new THREE.MeshPhysicalMaterial({
    color: 0xb77a57,
    roughness: 0.56,
    metalness: 0.02,
    sheen: 0.22,
    sheenColor: new THREE.Color(0xffcdb0),
  });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xa66355, roughness: 0.52, metalness: 0.02 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xf4f0ea, roughness: 0.25, metalness: 0.05 });
  const mouthCavityMat = new THREE.MeshBasicMaterial({ color: 0x3b1818 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.12, metalness: 0.02 });
  const irisFaceMat = new THREE.MeshBasicMaterial({ map: irisTex });
  const corneaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.03,
    metalness: 0.1,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    map: hairTex,
    bumpMap: hairTex,
    bumpScale: 0.025,
    metalness: 0.06,
    roughness: 0.84,
  });
  const mustacheTexMat = new THREE.MeshStandardMaterial({
    map: stacheTex,
    transparent: true,
    alphaTest: 0.06,
    depthWrite: false,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const mustacheSolidMat = new THREE.MeshStandardMaterial({ color: 0x171518, metalness: 0.05, roughness: 0.88 });
  const glassesFrameMat = new THREE.MeshStandardMaterial({ color: 0x101218, metalness: 0.34, roughness: 0.15 });
  const glassesRimMat = new THREE.MeshStandardMaterial({ color: 0xa8b6ca, metalness: 0.9, roughness: 0.15 });
  const lensGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.13,
    metalness: 0.15,
    roughness: 0.04,
  });
  const headphoneShellMat = new THREE.MeshStandardMaterial({ color: 0x181c25, metalness: 0.56, roughness: 0.25 });
  const headphonePadMat = new THREE.MeshStandardMaterial({ color: 0x10131a, metalness: 0.1, roughness: 0.72 });
  const jacketMat = new THREE.MeshStandardMaterial({
    map: jacketTex,
    roughness: 0.78,
    metalness: 0.06,
  });
  const jacketTrimMat = new THREE.MeshStandardMaterial({ color: 0x103027, roughness: 0.86, metalness: 0.05 });
  const undershirtMat = new THREE.MeshStandardMaterial({ color: 0x0d1118, metalness: 0.06, roughness: 0.85 });
  const buttonMat = new THREE.MeshStandardMaterial({ color: 0x1e2532, metalness: 0.48, roughness: 0.34 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x3b66f5, transparent: true, opacity: 1 });
  const robotShellMats = [
    skinMat,
    skinShadowMat,
    lipMat,
    hairMat,
    mustacheSolidMat,
    glassesFrameMat,
    glassesRimMat,
    headphoneShellMat,
    headphonePadMat,
    jacketMat,
    jacketTrimMat,
    undershirtMat,
    buttonMat,
  ];

  const robot = new THREE.Group();
  robot.position.set(0, 0.72, 0);
  scene.add(robot);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.6, 0);
  robot.add(headGroup);

  // 1. Continuous anatomical head + vertex-sculpted seamless nose
  headGroup.add(new THREE.Mesh(createHumanHeadGeometry(), skinMat));

  // Subtle shadowed nostril recesses under nose tip
  for (const side of [-1, 1]) {
    const nostrilHole = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x42261b })
    );
    nostrilHole.scale.set(1.2, 0.55, 0.7);
    nostrilHole.position.set(side * 0.068, -0.22, 1.18);
    headGroup.add(nostrilHole);
  }

  // 2. Textured short black cropped hair crown + organic curl tufts + temple sideburns
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);
  hairGroup.add(new THREE.Mesh(createHairCapGeometry(), hairMat));

  const lockGeo = new THREE.SphereGeometry(0.095, 10, 8);
  const crownTufts = [
    [-0.36, 1.32, 0.38], [-0.14, 1.37, 0.48], [0.13, 1.37, 0.46], [0.35, 1.32, 0.37],
    [-0.44, 1.26, 0.14], [-0.18, 1.39, 0.18], [0.16, 1.39, 0.16], [0.43, 1.26, 0.14],
    [-0.28, 1.34, -0.16], [0.0, 1.38, -0.14], [0.28, 1.34, -0.16],
  ];
  for (const [tx, ty, tz] of crownTufts) {
    const tuft = new THREE.Mesh(lockGeo, hairMat);
    tuft.position.set(tx, ty, tz);
    tuft.scale.set(1.3, 0.45, 1.1);
    hairGroup.add(tuft);
  }
  for (const side of [-1, 1]) {
    const sideburn = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.38, 0.22, 2, 0.025), hairMat);
    sideburn.position.set(side * 0.93, 0.22, 0.14);
    hairGroup.add(sideburn);
  }

  // 3. Almond Human Eyes with Radial Iris Texture & Seamless Skin Eyelids + Lash Rims
  function buildHumanEye(side) {
    const socket = new THREE.Group();
    socket.position.set(side * 0.34, 0.14, 0.91);
    socket.scale.set(1.16, 0.94, 0.92);
    headGroup.add(socket);

    const eyeball = new THREE.Group();
    socket.add(eyeball);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.164, 24, 18), scleraMat);
    eyeball.add(sclera);

    const irisDisc = new THREE.Mesh(new THREE.CircleGeometry(0.106, 28), irisFaceMat);
    irisDisc.position.z = 0.159;
    eyeball.add(irisDisc);

    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.169, 18, 14), corneaMat);
    eyeball.add(cornea);

    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.178, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      skinMat
    );
    upperLid.rotation.x = -0.44;
    socket.add(upperLid);

    const lashRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.176, 0.012, 8, 24, Math.PI * 0.92),
      mustacheSolidMat
    );
    lashRim.rotation.x = Math.PI * 0.5;
    lashRim.rotation.z = Math.PI * 0.04;
    upperLid.add(lashRim);

    const lowerLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.176, 20, 10, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38),
      skinMat
    );
    lowerLid.rotation.x = 0.34;
    socket.add(lowerLid);

    return { eyeball, upperLid, lowerLid };
  }

  const eyeL = buildHumanEye(-1);
  const eyeR = buildHumanEye(1);

  // Expressive contoured curved eyebrows
  const brows = [];
  for (const side of [-1, 1]) {
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.14, 0.34, 1.07),
      new THREE.Vector3(side * 0.34, 0.39, 1.05),
      new THREE.Vector3(side * 0.53, 0.33, 0.96),
    ]);
    const brow = new THREE.Mesh(new THREE.TubeGeometry(browCurve, 12, 0.036, 8, false), hairMat);
    headGroup.add(brow);
    brows.push(brow);
  }

  // 4. Curved Browline / Clubmaster Eyeglasses hugging facial contour
  const glassesGroup = new THREE.Group();
  glassesGroup.position.set(0, 0.14, 1.19);
  headGroup.add(glassesGroup);

  const noseBridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 0.08, 0.01),
    new THREE.Vector3(0, 0.13, 0.05),
    new THREE.Vector3(0.12, 0.08, 0.01),
  ]);
  glassesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(noseBridgeCurve, 12, 0.028, 8, false), glassesFrameMat));

  for (const side of [-1, 1]) {
    const cx = side * 0.38;
    const browFrameCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx - side * 0.27, 0.12, 0.02),
      new THREE.Vector3(cx, 0.21, 0.045),
      new THREE.Vector3(cx + side * 0.28, 0.15, -0.02),
    ]);
    glassesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(browFrameCurve, 16, 0.044, 10, false), glassesFrameMat));

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.018, 10, 32), glassesRimMat);
    rim.scale.set(1.08, 0.88, 1);
    rim.position.set(cx, -0.02, 0);
    rim.rotation.y = side * 0.16;
    glassesGroup.add(rim);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.252, 28), lensGlassMat);
    lens.scale.set(1.06, 0.86, 1);
    lens.position.set(cx, -0.02, -0.008);
    lens.rotation.y = side * 0.16;
    glassesGroup.add(lens);

    const templeArm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.046, 1.22), glassesFrameMat);
    templeArm.position.set(side * 0.8, 0.13, -0.6);
    templeArm.rotation.y = side * -0.18;
    glassesGroup.add(templeArm);
  }

  // 5. Feathered Mustache (alpha-textured curve ribbon hugging lip) & Sculpted Lips
  const stacheRibbon = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.07, 0.22, 32, 1, true, -0.35, 0.7),
    mustacheTexMat
  );
  stacheRibbon.position.set(0, -0.36, 0.04);
  headGroup.add(stacheRibbon);

  const stacheBackingCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.3, -0.4, 0.99),
    new THREE.Vector3(-0.12, -0.35, 1.07),
    new THREE.Vector3(0, -0.34, 1.08),
    new THREE.Vector3(0.12, -0.35, 1.07),
    new THREE.Vector3(0.3, -0.4, 0.99),
  ]);
  const stacheBackMesh = new THREE.Mesh(
    new THREE.TubeGeometry(stacheBackingCurve, 18, 0.026, 8, false),
    mustacheSolidMat
  );
  headGroup.add(stacheBackMesh);

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.5, 1.05);
  headGroup.add(mouthGroup);

  const mouthCavity = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.085, 0.07, 2, 0.03), mouthCavityMat);
  mouthCavity.position.set(0, -0.008, -0.028);
  mouthCavity.visible = false;
  mouthGroup.add(mouthCavity);

  const teethMesh = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.06, 0.055, 2, 0.024), teethMat);
  teethMesh.position.set(0, 0.006, -0.015);
  teethMesh.visible = false;
  mouthGroup.add(teethMesh);

  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.018, -0.05),
    new THREE.Vector3(-0.08, 0.042, 0.01),
    new THREE.Vector3(0, 0.028, 0.016),
    new THREE.Vector3(0.08, 0.042, 0.01),
    new THREE.Vector3(0.24, 0.018, -0.05),
  ]);
  const upperLip = new THREE.Mesh(new THREE.TubeGeometry(upperLipCurve, 20, 0.032, 10, false), lipMat);
  mouthGroup.add(upperLip);

  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.21, 0.004, -0.045),
    new THREE.Vector3(-0.09, -0.042, 0.005),
    new THREE.Vector3(0, -0.048, 0.01),
    new THREE.Vector3(0.09, -0.042, 0.005),
    new THREE.Vector3(0.21, 0.004, -0.045),
  ]);
  const lowerLip = new THREE.Mesh(new THREE.TubeGeometry(lowerLipCurve, 20, 0.038, 10, false), lipMat);
  mouthGroup.add(lowerLip);

  const soulPatch = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.055, 0.04, 2, 0.02), mustacheSolidMat);
  soulPatch.position.set(0, -0.66, 1.01);
  headGroup.add(soulPatch);

  // 6. Anatomical Ears + Snug Matte-Black Studio Headphones
  for (const side of [-1, 1]) {
    const earPinna = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), skinShadowMat);
    earPinna.scale.set(0.42, 1.32, 0.84);
    earPinna.position.set(side * 0.96, 0.02, -0.02);
    headGroup.add(earPinna);
  }

  const headphoneGroup = new THREE.Group();
  headGroup.add(headphoneGroup);
  const headband = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.09, 14, 48, Math.PI * 1.06),
    headphoneShellMat
  );
  headband.position.set(0, 0.16, -0.04);
  headband.rotation.z = -Math.PI * 0.03;
  headphoneGroup.add(headband);

  const headbandSpine = new THREE.Mesh(
    new THREE.TorusGeometry(1.34, 0.02, 10, 48, Math.PI * 0.9),
    glassesRimMat
  );
  headbandSpine.position.set(0, 0.16, -0.04);
  headbandSpine.rotation.z = Math.PI * 0.05;
  headphoneGroup.add(headbandSpine);

  const padGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.18, 28);
  const cupGeo = new THREE.CylinderGeometry(0.37, 0.41, 0.22, 28);
  for (const side of [-1, 1]) {
    const slider = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.34, 0.1, 2, 0.03), glassesRimMat);
    slider.position.set(side * 1.15, 0.34, -0.04);
    headphoneGroup.add(slider);

    const pad = new THREE.Mesh(padGeo, headphonePadMat);
    pad.rotation.z = Math.PI / 2;
    pad.scale.set(1.24, 1, 0.96);
    pad.position.set(side * 1.08, 0.03, -0.04);
    headphoneGroup.add(pad);

    const cup = new THREE.Mesh(cupGeo, headphoneShellMat);
    cup.rotation.z = Math.PI / 2;
    cup.scale.set(1.22, 1, 0.95);
    cup.position.set(side * 1.21, 0.03, -0.04);
    headphoneGroup.add(cup);

    const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.016, 10, 32), glassesRimMat);
    cupRim.rotation.y = Math.PI / 2;
    cupRim.scale.set(1, 1.18, 1);
    cupRim.position.set(side * 1.33, 0.03, -0.04);
    headphoneGroup.add(cupRim);
  }

  // 7. Anatomical Human Neck + Black Undershirt Peek + Tailored Forest-Emerald Varsity Jacket Bust
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.53, 0.72, 24), skinShadowMat);
  neck.position.set(0, -0.72, -0.04);
  robot.add(neck);

  const undershirt = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.09, 12, 28), undershirtMat);
  undershirt.rotation.x = Math.PI * 0.45;
  undershirt.position.set(0, -1.04, 0.06);
  robot.add(undershirt);

  const neckCollarStand = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.1, 12, 30, Math.PI * 1.48),
    jacketMat
  );
  neckCollarStand.rotation.x = Math.PI * 0.48;
  neckCollarStand.rotation.z = Math.PI * 0.76;
  neckCollarStand.position.set(0, -1.02, 0.01);
  robot.add(neckCollarStand);

  const torso = new THREE.Mesh(createJacketTorsoGeometry(), jacketMat);
  torso.position.set(0, -1.96, 0);
  robot.add(torso);

  const waistRibBand = new THREE.Mesh(new THREE.CylinderGeometry(0.845, 0.825, 0.19, 44), jacketTrimMat);
  waistRibBand.scale.set(1.66, 1, 0.85);
  waistRibBand.position.set(0, -2.84, 0);
  robot.add(waistRibBand);

  const jacketPlacket = new THREE.Mesh(new RoundedBoxGeometry(0.18, 1.72, 0.06, 2, 0.02), jacketMat);
  jacketPlacket.position.set(0, -2.02, 0.76);
  robot.add(jacketPlacket);

  for (const side of [-1, 1]) {
    const collarFlap = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.25, 0.09, 3, 0.035), jacketMat);
    collarFlap.position.set(side * 0.42, -1.11, 0.52);
    collarFlap.rotation.set(0.38, side * 0.48, side * -0.44);
    robot.add(collarFlap);
  }

  for (const [bx, by, bz] of [
    [0, -1.36, 0.79],
    [0, -2.3, 0.78],
  ]) {
    const snapBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.055, 16), buttonMat);
    snapBtn.rotation.x = Math.PI / 2;
    snapBtn.position.set(bx, by, bz);
    robot.add(snapBtn);
  }

  const crestPatchMat = new THREE.MeshBasicMaterial({
    map: makeJacketPatchTexture('crest'),
    transparent: true,
    opacity: 0.94,
  });
  const crestPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), crestPatchMat);
  crestPlane.position.set(-0.9, -2.14, 0.78);
  crestPlane.rotation.y = -0.14;
  robot.add(crestPlane);

  const scriptPatchMat = new THREE.MeshBasicMaterial({
    map: makeJacketPatchTexture('script'),
    transparent: true,
    opacity: 0.9,
  });
  const scriptPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.7), scriptPatchMat);
  scriptPlane.position.set(0.9, -1.96, 0.78);
  scriptPlane.rotation.y = 0.14;
  robot.add(scriptPlane);

  // 8. Human Jacket Sleeves + Stylized Human Hands & Curled Natural Fingers
  function buildHumanArm(side) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 1.4, -1.38, -0.02);
    robot.add(shoulderPivot);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), jacketMat);
    shoulderCap.scale.set(0.95, 1.1, 0.95);
    shoulderPivot.add(shoulderCap);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.82, 16), jacketMat);
    upperArm.position.set(side * 0.1, -0.44, 0);
    upperArm.rotation.z = side * 0.16;
    shoulderPivot.add(upperArm);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), jacketMat);
    elbowCap.position.set(side * 0.18, -0.86, 0.02);
    shoulderPivot.add(elbowCap);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.155, 0.7, 16), jacketMat);
    forearm.position.set(side * 0.18, -1.21, 0.17);
    forearm.rotation.x = -0.42;
    shoulderPivot.add(forearm);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16), jacketTrimMat);
    cuff.position.set(side * 0.18, -1.53, 0.31);
    cuff.rotation.x = -0.42;
    shoulderPivot.add(cuff);

    const handGroup = new THREE.Group();
    handGroup.position.set(side * 0.18, -1.67, 0.37);
    handGroup.rotation.x = -0.42;
    handGroup.rotation.y = side * -0.22;
    shoulderPivot.add(handGroup);

    const palm = new THREE.Mesh(new RoundedBoxGeometry(0.23, 0.23, 0.1, 3, 0.045), skinMat);
    handGroup.add(palm);

    const thumb = new THREE.Mesh(new RoundedBoxGeometry(0.062, 0.15, 0.062, 2, 0.025), skinMat);
    thumb.position.set(-side * 0.13, 0.02, 0.03);
    thumb.rotation.z = side * 0.55;
    handGroup.add(thumb);

    for (let f = 0; f < 4; f++) {
      const fLen = f === 1 || f === 2 ? 0.185 : 0.155;
      const finger = new THREE.Mesh(new RoundedBoxGeometry(0.046, fLen, 0.052, 2, 0.02), skinMat);
      finger.position.set((f - 1.5) * 0.056, -0.155, 0.02);
      finger.rotation.x = 0.26;
      handGroup.add(finger);
    }

    return shoulderPivot;
  }

  const armL = buildHumanArm(-1);
  const armR = buildHumanArm(1);

  const holoGroup = new THREE.Group();
  holoGroup.position.set(0, -1.2, 0);
  robot.add(holoGroup);

  const holoRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.95, 0.02, 8, 72),
    new THREE.MeshBasicMaterial({ color: 0x3b66f5, transparent: true, opacity: 0.26 })
  );
  holoRing1.rotation.x = Math.PI * 0.38;
  holoGroup.add(holoRing1);

  const holoRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(3.38, 0.016, 8, 72),
    new THREE.MeshBasicMaterial({ color: 0x64a2d2, transparent: true, opacity: 0.2 })
  );
  holoRing2.rotation.x = -Math.PI * 0.42;
  holoRing2.rotation.y = 0.45;
  holoGroup.add(holoRing2);

  const tractorPositions = new Float32Array([0, -1.1, 0.8, 0, 0, 0]);
  const tractorGeo = new THREE.BufferGeometry();
  tractorGeo.setAttribute('position', new THREE.BufferAttribute(tractorPositions, 3));
  const tractorMat = new THREE.LineBasicMaterial({ color: 0x64a2d2, transparent: true, opacity: 0.72 });
  const tractorLine = new THREE.Line(tractorGeo, tractorMat);
  tractorLine.visible = false;
  scene.add(tractorLine);

  const ROBOT_COLLIDERS = [
    { x: 0, y: 1.35, z: 0, r: 1.55, head: true },
    { x: 0, y: -1.15, z: 0, r: 1.75 },
  ];

  // ── AUTHENTIC MULTI-PART 3D ELECTRONIC COMPONENTS ─────────────
  const silverLeadMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.2 });
  const epoxyDarkMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.25, roughness: 0.42 });
  const resistorBodyMat = new THREE.MeshStandardMaterial({ color: 0xd8c39b, metalness: 0.08, roughness: 0.46 });
  const capSleeveMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.45, roughness: 0.26 });
  const capStripeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.35, roughness: 0.35 });
  const diodeBandMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.55, roughness: 0.28 });
  const ferriteMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.55 });
  const icBodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.35, roughness: 0.4 });
  const ledLensMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x2563eb,
    emissiveIntensity: 0.85,
    metalness: 0.2,
    roughness: 0.15,
  });
  const bandRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
  const bandBlueMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 });
  const bandGoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.22 });

  const compMats = [
    silverLeadMat,
    copperMat,
    epoxyDarkMat,
    resistorBodyMat,
    capSleeveMat,
    capStripeMat,
    diodeBandMat,
    ferriteMat,
    icBodyMat,
    ledLensMat,
    bandRedMat,
    bandBlueMat,
    bandGoldMat,
  ];

  // Shared component sub-geometries
  const leadLongGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.48, 10);
  const legShortGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.58, 10);

  function buildAxialResistorProto() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.68, 16), resistorBodyMat);
    core.rotation.z = Math.PI / 2;
    g.add(core);

    const endCapGeo = new THREE.CylinderGeometry(0.205, 0.205, 0.14, 16);
    for (const side of [-1, 1]) {
      const cap = new THREE.Mesh(endCapGeo, resistorBodyMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = side * 0.29;
      g.add(cap);
    }

    const bandGeo = new THREE.CylinderGeometry(0.178, 0.178, 0.055, 16);
    for (const [bx, bMat] of [
      [-0.14, bandRedMat],
      [-0.03, bandBlueMat],
      [0.08, bandRedMat],
      [0.21, bandGoldMat],
    ]) {
      const band = new THREE.Mesh(bandGeo, bMat);
      band.rotation.z = Math.PI / 2;
      band.position.x = bx;
      g.add(band);
    }

    const wire = new THREE.Mesh(leadLongGeo, silverLeadMat);
    wire.rotation.z = Math.PI / 2;
    g.add(wire);
    return g;
  }

  function buildCapacitorProto() {
    const g = new THREE.Group();
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.82, 22), capSleeveMat);
    sleeve.position.y = 0.12;
    g.add(sleeve);

    const aluTop = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.06, 22), silverLeadMat);
    aluTop.position.y = 0.54;
    g.add(aluTop);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.74, 0.06), capStripeMat);
    stripe.position.set(0, 0.12, 0.28);
    g.add(stripe);

    for (const [lx, h] of [
      [-0.11, 0.58],
      [0.11, 0.46],
    ]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, h, 10), silverLeadMat);
      pin.position.set(lx, -0.29 - h * 0.5 + 0.04, 0);
      g.add(pin);
    }
    return g;
  }

  function buildTransistorProto() {
    const g = new THREE.Group();
    const heatsink = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 0.075), silverLeadMat);
    heatsink.position.set(0, 0.2, -0.08);
    g.add(heatsink);

    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 14), epoxyDarkMat);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(0, 0.45, -0.08);
    g.add(hole);

    const mold = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.2), epoxyDarkMat);
    mold.position.set(0, 0.02, 0.03);
    g.add(mold);

    for (const px of [-0.16, 0, 0.16]) {
      const pin = new THREE.Mesh(legShortGeo, silverLeadMat);
      pin.position.set(px, -0.48, 0.02);
      g.add(pin);
    }
    return g;
  }

  function buildDiodeProto() {
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.68, 18), epoxyDarkMat);
    cyl.rotation.z = Math.PI / 2;
    g.add(cyl);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.186, 0.14, 18), diodeBandMat);
    band.rotation.z = Math.PI / 2;
    band.position.x = 0.19;
    g.add(band);

    const wire = new THREE.Mesh(leadLongGeo, silverLeadMat);
    wire.rotation.z = Math.PI / 2;
    g.add(wire);
    return g;
  }

  function buildLedProto() {
    const g = new THREE.Group();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 12), ledLensMat);
    dome.position.y = 0.28;
    g.add(dome);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.36, 18), ledLensMat);
    shaft.position.y = 0.1;
    g.add(shaft);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 18), ledLensMat);
    rim.position.y = -0.1;
    g.add(rim);

    for (const [lx, h] of [
      [-0.085, 0.56],
      [0.085, 0.44],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, h, 10), silverLeadMat);
      leg.position.set(lx, -0.12 - h * 0.5, 0);
      g.add(leg);
    }
    return g;
  }

  function buildChipProto() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.16, 0.84), icBodyMat);
    g.add(body);

    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.17, 12), capStripeMat);
    dot.position.set(-0.27, 0.01, -0.27);
    g.add(dot);

    const pinXGeo = new THREE.BoxGeometry(0.16, 0.04, 0.06);
    const pinZGeo = new THREE.BoxGeometry(0.06, 0.04, 0.16);
    for (const offset of [-0.27, -0.09, 0.09, 0.27]) {
      for (const side of [-1, 1]) {
        const px = new THREE.Mesh(pinXGeo, silverLeadMat);
        px.position.set(side * 0.48, -0.03, offset);
        g.add(px);

        const pz = new THREE.Mesh(pinZGeo, silverLeadMat);
        pz.position.set(offset, -0.03, side * 0.48);
        g.add(pz);
      }
    }
    return g;
  }

  function buildInductorProto() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.12, 10, 24), ferriteMat));

    const windingGeo = new THREE.TorusGeometry(0.145, 0.034, 8, 12);
    for (let w = 0; w < 10; w++) {
      const a = (w / 10) * Math.PI * 2;
      const coil = new THREE.Mesh(windingGeo, copperMat);
      coil.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0);
      coil.rotation.z = a;
      coil.rotation.x = Math.PI / 2;
      g.add(coil);
    }

    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(legShortGeo, copperMat);
      tail.position.set(side * 0.16, -0.52, 0);
      g.add(tail);
    }
    return g;
  }

  const compSpecs = [
    { label: 'AXIAL RESISTOR (10kΩ)', proto: buildAxialResistorProto(), r: 0.65 },
    { label: 'ELECTROLYTIC CAP (470µF)', proto: buildCapacitorProto(), r: 0.64 },
    { label: 'POWER MOSFET (TO-220)', proto: buildTransistorProto(), r: 0.68 },
    { label: '1N4007 RECTIFIER DIODE', proto: buildDiodeProto(), r: 0.62 },
    { label: 'STM32 / ESP32 QFP IC', proto: buildChipProto(), r: 0.74 },
    { label: '5mm SIGNAL LED DIODE', proto: buildLedProto(), r: 0.54 },
    { label: 'COPPER TOROID INDUCTOR', proto: buildInductorProto(), r: 0.64 },
  ];

  const COMP_COUNT = isMobile ? 21 : 35; // Exact multiples of 7 component types!
  const typeOf = new Uint8Array(COMP_COUNT);
  const compObjects = [];
  const scales = new Float32Array(COMP_COUNT);
  const radii = new Float32Array(COMP_COUNT);
  const posX = new Float32Array(COMP_COUNT);
  const posY = new Float32Array(COMP_COUNT);
  const posZ = new Float32Array(COMP_COUNT);
  const velX = new Float32Array(COMP_COUNT);
  const velY = new Float32Array(COMP_COUNT);
  const velZ = new Float32Array(COMP_COUNT);
  const baseAngle = new Float32Array(COMP_COUNT);
  const rotX = new Float32Array(COMP_COUNT);
  const rotY = new Float32Array(COMP_COUNT);
  const rotZ = new Float32Array(COMP_COUNT);
  const spinX = new Float32Array(COMP_COUNT);
  const spinY = new Float32Array(COMP_COUNT);
  const spinZ = new Float32Array(COMP_COUNT);

  for (let i = 0; i < COMP_COUNT; i++) {
    const tIdx = i % compSpecs.length;
    typeOf[i] = tIdx;
    const obj = compSpecs[tIdx].proto.clone();
    scene.add(obj);
    compObjects.push(obj);

    const s = 0.88 + Math.random() * 0.36;
    scales[i] = s;
    radii[i] = compSpecs[tIdx].r * s;
    const angle = (i / COMP_COUNT) * Math.PI * 2;
    baseAngle[i] = angle;
    const ring = 4.4 + (i % 3) * 0.95;
    posX[i] = Math.cos(angle) * ring;
    posY[i] = Math.sin(angle) * ring * 0.55;
    posZ[i] = (Math.random() - 0.5) * 2;
    velX[i] = (Math.random() - 0.5) * 0.02;
    velY[i] = (Math.random() - 0.5) * 0.02;
    velZ[i] = 0;
    rotX[i] = Math.random() * Math.PI * 2;
    rotY[i] = Math.random() * Math.PI * 2;
    rotZ[i] = Math.random() * Math.PI * 2;
    spinX[i] = (Math.random() - 0.5) * 0.02;
    spinY[i] = (Math.random() - 0.5) * 0.02;
    spinZ[i] = (Math.random() - 0.5) * 0.02;
  }

  // Interactive HUD references & state
  const telemetryEl = document.getElementById('robotTelemetryReadout');
  const speechEl = document.getElementById('robotSpeechPill');
  let speechResetAt = 0;
  const setSpeech = (text, holdSec = 2.2) => {
    if (!speechEl) return;
    speechEl.textContent = text;
    speechResetAt = performance.now() + holdSec * 1000;
  };

  let physicsMode = 'smasher'; // 'smasher' (Swarm) | 'magnet' | 'vortex' | 'zerog'
  let robotMood = 'track'; // 'track' | 'happy' | 'scan' | 'wave' | 'overdrive'
  let focusedCompType = -1; // -1 = all, 0..6 = specific component family spotlight
  let waveTimer = 0;

  const setPhysicsMode = (mode) => {
    physicsMode = mode || 'smasher';
    document.querySelectorAll('#physicsModeTabs [data-phys-mode]').forEach((b) => {
      const isSelected = b.dataset.physMode === physicsMode;
      b.classList.toggle('active', isSelected);
      b.classList.toggle('is-active', isSelected);
    });
    const modeMsg = {
      smasher: 'SWARM ORBIT ACTIVE',
      magnet: 'MAGNETIC TRACTOR ON',
      vortex: 'VORTEX TORQUE ACTIVE',
      zerog: 'ZERO-G DRIFT MODE',
    };
    setSpeech(modeMsg[physicsMode] || 'MODE UPDATED');
  };

  const setRobotMood = (mood) => {
    robotMood = mood || 'track';
    document.querySelectorAll('#robotMoodTabs [data-robot-mood]').forEach((b) => {
      const isSelected = b.dataset.robotMood === robotMood;
      b.classList.toggle('active', isSelected);
      b.classList.toggle('is-active', isSelected);
    });
    if (robotMood === 'wave') {
      waveTimer = 3.2;
      setSpeech('HEY! GOOD TO SEE YOU ^_^', 3.2);
    } else if (robotMood === 'overdrive') {
      setSpeech('BUILDER FLOW STATE ⚡', 3.0);
    } else if (robotMood === 'happy') {
      setSpeech('GOOD VIBES ^_^');
    } else if (robotMood === 'scan') {
      setSpeech('INSPECTING HARDWARE');
    } else {
      setSpeech('ONLINE // NEDER 3D');
    }
  };

  document.getElementById('physicsModeTabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-phys-mode]');
    if (!btn) return;
    setPhysicsMode(btn.dataset.physMode);
    if (window.__playLusionImpulseTone) window.__playLusionImpulseTone();
  });

  document.getElementById('robotMoodTabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-robot-mood]');
    if (!btn) return;
    setRobotMood(btn.dataset.robotMood);
    if (window.__playLusionImpulseTone) window.__playLusionImpulseTone();
  });

  document.getElementById('compFilterTabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-comp-filter]');
    if (!btn) return;
    focusedCompType = parseInt(btn.dataset.compFilter, 10);
    if (Number.isNaN(focusedCompType)) focusedCompType = -1;
    document.querySelectorAll('#compFilterTabs [data-comp-filter]').forEach((b) => {
      const isMatch = parseInt(b.dataset.compFilter, 10) === focusedCompType;
      b.classList.toggle('is-active', isMatch);
    });
    if (focusedCompType >= 0 && compSpecs[focusedCompType]) {
      setSpeech(`SPOTLIGHT: ${compSpecs[focusedCompType].label}`, 2.5);
    } else {
      setSpeech('ALL 35 PARTS IN ORBIT', 2.0);
    }
    scatterBurst(robot.position.x, robot.position.y, 0.25);
  });

  const matToggleBtn = document.getElementById('physicsMatToggle');
  let isWireframe = false;
  matToggleBtn?.addEventListener('click', () => {
    isWireframe = !isWireframe;
    for (const m of compMats) m.wireframe = isWireframe;
    for (const m of robotShellMats) m.wireframe = isWireframe;
    matToggleBtn.classList.toggle('active', isWireframe);
    matToggleBtn.classList.toggle('is-active', isWireframe);
    matToggleBtn.setAttribute('aria-pressed', String(isWireframe));
    matToggleBtn.textContent = isWireframe ? 'SOLID MODEL' : 'WIREFRAME MESH';
    setSpeech(isWireframe ? '3D TOPOLOGY WIREFRAME' : 'SOLID CHARACTER VIEW');
    if (window.__playLusionImpulseTone) window.__playLusionImpulseTone();
  });

  window.__robotLabControl = {
    setMode: (mode) => setPhysicsMode(mode),
    setMood: (mood) => setRobotMood(mood),
    pulse: () => {
      waveTimer = 1.8;
      setSpeech('REMOTE TERMINAL SURGE ⚡', 2.2);
      scatterBurst(0, 0, 0.58);
    },
  };

  // Interactive cursor orb collider
  const cursorOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0x3b66f5, transparent: true, opacity: 0.28, wireframe: true })
  );
  scene.add(cursorOrb);

  let ptrWorldX = 0;
  let ptrWorldY = 0;
  let prevPtrX = 0;
  let prevPtrY = 0;
  let ptrSpeed = 0;
  let pointerInside = false;
  let excite = 0;
  let headHit = 0;
  let blinkT = 0;
  let nextBlink = 2 + Math.random() * 3;
  let lastHudTime = 0;
  const pressedKeys = new Set();

  const updatePointerFromEvent = (clientX, clientY) => {
    const rect = container.getBoundingClientRect();
    const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    const halfH = Math.tan(THREE.MathUtils.degToRad(42 / 2)) * camera.position.z;
    const halfW = halfH * camera.aspect;
    ptrWorldX = nx * halfW;
    ptrWorldY = ny * halfH;
  };

  container.addEventListener('mouseenter', () => {
    pointerInside = true;
  });
  container.addEventListener('mouseleave', () => {
    pointerInside = false;
    ptrSpeed = 0;
  });
  container.addEventListener('mousemove', (e) => {
    pointerInside = true;
    updatePointerFromEvent(e.clientX, e.clientY);
  });

  container.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
      pressedKeys.add(k);
    } else if (k === ' ') {
      e.preventDefault();
      waveTimer = 1.6;
      setSpeech('KEYBOARD PULSE ⚡', 1.8);
      scatterBurst(0, 0, 0.56);
    }
  });
  container.addEventListener('keyup', (e) => {
    pressedKeys.delete(e.key.toLowerCase());
  });
  container.addEventListener('blur', () => pressedKeys.clear());

  const scatterBurst = (originX = 0, originY = 0, strength = 0.28) => {
    excite = 1;
    spawnShockRing(originX, originY);
    for (let i = 0; i < COMP_COUNT; i++) {
      const dx = posX[i] - originX;
      const dy = posY[i] - originY;
      const dist = Math.hypot(dx, dy) || 0.1;
      const factor = (strength / Math.max(0.8, dist)) * 1.85;
      velX[i] += (dx / dist) * factor + (Math.random() - 0.5) * 0.05;
      velY[i] += (dy / dist) * factor + (Math.random() - 0.5) * 0.05;
      velZ[i] += (Math.random() - 0.5) * 0.14;
    }
    if (window.__playLusionImpulseTone) window.__playLusionImpulseTone();
  };

  container.addEventListener('click', (e) => {
    updatePointerFromEvent(e.clientX, e.clientY);
    const clickedRobot = Math.hypot(ptrWorldX - robot.position.x, ptrWorldY - (robot.position.y + 0.1)) < 2.25;
    if (clickedRobot) {
      waveTimer = 2.6;
      setSpeech("HEY! IT'S ME — NEDER ^_^", 2.6);
      scatterBurst(robot.position.x, robot.position.y, 0.5);
    } else {
      setSpeech('EM PULSE DISCHARGED!', 1.8);
      scatterBurst(ptrWorldX, ptrWorldY, 0.44);
    }
  });

  document.getElementById('physicsBurstBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    waveTimer = 1.8;
    setSpeech('SHOCKWAVE SURGE ⚡', 2.0);
    scatterBurst(robot.position.x, robot.position.y, 0.58);
  });

  let isVisible = false;
  new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? false;
    },
    { threshold: 0.02 }
  ).observe(container);

  function resize() {
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 460;
    const aspect = w / Math.max(1, h);
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.position.z =
      aspect < 1.15
        ? THREE.MathUtils.clamp(16.2 / Math.max(0.68, aspect), 15.2, 23.5)
        : 14.5;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (document.hidden || !isVisible) return;

    const dt = Math.min(clock.getDelta(), 0.04);
    const t = clock.elapsedTime;
    const nowMs = performance.now();
    const boundX = Math.max(3.8, Math.tan(THREE.MathUtils.degToRad(21)) * camera.position.z * camera.aspect - 0.6);
    const boundY = Math.max(2.6, Math.tan(THREE.MathUtils.degToRad(21)) * camera.position.z - 0.5);

    const dvx = ptrWorldX - prevPtrX;
    const dvy = ptrWorldY - prevPtrY;
    ptrSpeed = Math.min(1.5, Math.hypot(dvx, dvy));
    prevPtrX = ptrWorldX;
    prevPtrY = ptrWorldY;

    // Keyboard WASD/Arrow robot hover steering
    let kbX = 0;
    let kbY = 0;
    if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) kbX -= 1;
    if (pressedKeys.has('d') || pressedKeys.has('arrowright')) kbX += 1;
    if (pressedKeys.has('w') || pressedKeys.has('arrowup')) kbY += 1;
    if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) kbY -= 1;
    robot.position.x += (kbX * 1.9 - robot.position.x) * 0.08;
    robot.position.y += (0.72 + kbY * 0.65 - robot.position.y) * 0.08;
    robot.rotation.z += (-kbX * 0.12 - robot.rotation.z) * 0.08;
    floorGroup.position.x = robot.position.x;

    // Expand shockwave rings
    for (let i = 0; i < shockPool.length; i++) {
      const s = shockPool[i];
      if (!s.mesh.visible) continue;
      s.life -= dt * 1.9;
      if (s.life <= 0) {
        s.mesh.visible = false;
      } else {
        s.mesh.scale.addScalar(dt * 10.5);
        s.mat.opacity = s.life * 0.78;
      }
    }

    // Fade 3D lightning arcs
    for (let i = 0; i < arcPool.length; i++) {
      const a = arcPool[i];
      if (!a.line.visible) continue;
      a.life -= dt * 5.2;
      if (a.life <= 0) {
        a.line.visible = false;
      } else {
        a.mat.opacity = a.life * 0.9;
      }
    }

    // Pulse radar floor subtly with excite
    for (let i = 0; i < radarRingMats.length; i++) {
      const rr = radarRingMats[i];
      rr.mat.opacity = rr.baseOpacity + excite * 0.35 + (robotMood === 'overdrive' ? Math.sin(t * 9 + i) * 0.12 : 0);
    }

    cursorOrb.visible = pointerInside;
    if (pointerInside) {
      cursorOrb.position.set(ptrWorldX, ptrWorldY, 0);
      const targetOrbScale = physicsMode === 'magnet' ? 1.85 : robotMood === 'scan' ? 1.45 : 1.0;
      const orbScale = cursorOrb.scale.x + (targetOrbScale - cursorOrb.scale.x) * 0.14;
      cursorOrb.scale.setScalar(orbScale);
      cursorOrb.rotation.x += physicsMode === 'magnet' ? 0.06 : 0.02;
      cursorOrb.rotation.y += physicsMode === 'magnet' ? 0.08 : 0.03;
      cobaltLight.position.set(ptrWorldX, ptrWorldY, 4.5);
    } else {
      cobaltLight.position.set(Math.sin(t * 0.7) * 4.5, Math.cos(t * 0.5) * 2.2, 5.5);
    }

    const orbitSpeedMul = robotMood === 'overdrive' ? 2.4 : 1.0;
    let nearestIdx = -1;
    let nearestDist = 1.65;

    for (let i = 0; i < COMP_COUNT; i++) {
      const isFocused = focusedCompType < 0 || typeOf[i] === focusedCompType;
      const rx = focusedCompType >= 0
        ? (isFocused ? Math.min(boundX - 1.2, 3.85 + (i % 2) * 0.75) : Math.min(boundX - 0.8, 6.2 + (i % 2) * 0.8))
        : Math.min(boundX - 1, 4.7 + (i % 3) * 1.4);
      const ry = focusedCompType >= 0
        ? (isFocused ? Math.min(boundY - 0.9, 2.35 + (i % 2) * 0.45) : Math.min(boundY - 0.6, 3.6))
        : Math.min(boundY - 0.8, 2.95 + (i % 3) * 0.5);
      const a = baseAngle[i] + t * 0.12 * orbitSpeedMul;
      const targetX = robot.position.x + Math.cos(a) * rx;
      const targetY = Math.sin(a) * ry * 0.9 + 0.2;

      if (physicsMode === 'magnet' && pointerInside) {
        const mAngle = baseAngle[i] * 2 + t * 2.4;
        const mRadius = 1.4 + (i % 4) * 0.38;
        const mTargetX = ptrWorldX + Math.cos(mAngle) * mRadius;
        const mTargetY = ptrWorldY + Math.sin(mAngle) * mRadius;
        velX[i] += (mTargetX - posX[i]) * 0.85 * dt;
        velY[i] += (mTargetY - posY[i]) * 0.85 * dt;
        velZ[i] += (Math.sin(mAngle + i) * 0.65 - posZ[i]) * 0.65 * dt;
      } else if (physicsMode === 'vortex') {
        const dx = posX[i] - robot.position.x;
        const dy = posY[i];
        const rDist = Math.hypot(dx, dy) || 0.2;
        velX[i] += (-dy / rDist) * 0.42 * orbitSpeedMul * dt + (targetX - posX[i]) * 0.16 * dt;
        velY[i] += (dx / rDist) * 0.42 * orbitSpeedMul * dt + (targetY - posY[i]) * 0.16 * dt;
        velZ[i] += (Math.sin(t * 1.4 + i) * 0.9 - posZ[i]) * 0.35 * dt;
      } else if (physicsMode === 'zerog') {
        velX[i] += Math.sin(t * 0.6 + i * 1.1) * 0.045 * dt;
        velY[i] += Math.cos(t * 0.5 + i * 0.9) * 0.045 * dt;
        velZ[i] += (0 - posZ[i]) * 0.15 * dt;
      } else {
        velX[i] += (targetX - posX[i]) * 0.24 * orbitSpeedMul * dt;
        velY[i] += (targetY - posY[i]) * 0.3 * orbitSpeedMul * dt;
        velZ[i] += (0 - posZ[i]) * 0.35 * dt;
      }

      if (pointerInside) {
        const mdx = posX[i] - ptrWorldX;
        const mdy = posY[i] - ptrWorldY;
        const mdist = Math.hypot(mdx, mdy) || 0.01;
        if (mdist < nearestDist) {
          nearestDist = mdist;
          nearestIdx = i;
        }
        const minDist = radii[i] + 1.05;
        if (physicsMode !== 'magnet' && mdist < minDist) {
          const push = (minDist - mdist) * (0.24 + ptrSpeed * 0.35);
          velX[i] += (mdx / mdist) * push;
          velY[i] += (mdy / mdist) * push;
          velZ[i] += (i % 2 === 0 ? 1 : -1) * 0.04;
        }
      }

      velX[i] *= 0.962;
      velY[i] *= 0.962;
      velZ[i] *= 0.95;

      posX[i] += velX[i];
      posY[i] += velY[i];
      posZ[i] += velZ[i];

      if (posX[i] > boundX - radii[i]) { posX[i] = boundX - radii[i]; velX[i] *= -0.7; }
      if (posX[i] < -boundX + radii[i]) { posX[i] = -boundX + radii[i]; velX[i] *= -0.7; }
      if (posY[i] > boundY - radii[i]) { posY[i] = boundY - radii[i]; velY[i] *= -0.7; }
      if (posY[i] < -boundY + radii[i]) { posY[i] = -boundY + radii[i]; velY[i] *= -0.7; }
      if (posZ[i] > 2.2) { posZ[i] = 2.2; velZ[i] *= -0.6; }
      if (posZ[i] < -2.2) { posZ[i] = -2.2; velZ[i] *= -0.6; }

      for (let k = 0; k < ROBOT_COLLIDERS.length; k++) {
        const c = ROBOT_COLLIDERS[k];
        const cx = c.x + robot.position.x;
        const cy = c.y + (robot.position.y - 0.2);
        const dx = posX[i] - cx;
        const dy = posY[i] - cy;
        const dz = posZ[i] - c.z;
        const d = Math.hypot(dx, dy, dz) || 0.001;
        const minR = c.r + radii[i];
        if (d < minR) {
          const nx = dx / d;
          const ny = dy / d;
          const nz = dz / d;
          posX[i] = cx + nx * minR;
          posY[i] = cy + ny * minR;
          posZ[i] = c.z + nz * minR;
          const vn = velX[i] * nx + velY[i] * ny + velZ[i] * nz;
          if (vn < 0) {
            const bounce = 1.6 * vn;
            velX[i] -= nx * bounce;
            velY[i] -= ny * bounce;
            velZ[i] -= nz * bounce;
            if (c.head) headHit += Math.abs(vn);
          }
        }
      }
    }

    for (let i = 0; i < COMP_COUNT; i++) {
      for (let j = i + 1; j < COMP_COUNT; j++) {
        const dx = posX[j] - posX[i];
        const dy = posY[j] - posY[i];
        const dz = posZ[j] - posZ[i];
        const dist = Math.hypot(dx, dy, dz) || 0.001;
        const minSep = radii[i] + radii[j] + 0.04;
        if (dist < minSep) {
          const overlap = (minSep - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          const nz = dz / dist;
          posX[i] -= nx * overlap;
          posY[i] -= ny * overlap;
          posZ[i] -= nz * overlap;
          posX[j] += nx * overlap;
          posY[j] += ny * overlap;
          posZ[j] += nz * overlap;

          const relVx = velX[j] - velX[i];
          const relVy = velY[j] - velY[i];
          const relVz = velZ[j] - velZ[i];
          const sepVel = relVx * nx + relVy * ny + relVz * nz;
          if (sepVel < 0) {
            const impulse = sepVel * 0.85;
            velX[i] += nx * impulse;
            velY[i] += ny * impulse;
            velZ[i] += nz * impulse;
            velX[j] -= nx * impulse;
            velY[j] -= ny * impulse;
            velZ[j] -= nz * impulse;
          }
        }
      }

      rotX[i] += spinX[i] * orbitSpeedMul + velY[i] * 0.25;
      rotY[i] += spinY[i] * orbitSpeedMul + velX[i] * 0.25;
      rotZ[i] += spinZ[i] * orbitSpeedMul;

      const obj = compObjects[i];
      obj.position.set(posX[i], posY[i], posZ[i]);
      obj.rotation.set(rotX[i], rotY[i], rotZ[i]);
      let targetSc = scales[i];
      if (focusedCompType >= 0) {
        targetSc *= typeOf[i] === focusedCompType ? 1.38 : 0.48;
      }
      if (i === nearestIdx) targetSc *= 1.18;
      obj.scale.setScalar(targetSc);
    }

    // Subtle electric sparks jumping between nearby components around him
    if (Math.random() < (robotMood === 'overdrive' || physicsMode === 'magnet' ? 0.24 : excite > 0.2 ? 0.3 : 0.04)) {
      const pickA = Math.floor(Math.random() * COMP_COUNT);
      const pickB = (pickA + 5) % COMP_COUNT;
      if (Math.hypot(posX[pickA] - posX[pickB], posY[pickA] - posY[pickB]) < 5.5) {
        spawnElectricArc(posX[pickA], posY[pickA], posZ[pickA], posX[pickB], posY[pickB], posZ[pickB], 0.32);
      }
    }

    const lookX = pointerInside ? ptrWorldX - robot.position.x : Math.sin(t * 0.45) * 4;
    const lookY = pointerInside ? ptrWorldY : Math.sin(t * 0.32) * 1.1 + 1.4;

    const targetYaw = THREE.MathUtils.clamp(Math.atan2(lookX, 9), -0.68, 0.68);
    const targetPitch = THREE.MathUtils.clamp(-Math.atan2(lookY - 1.5, 9), -0.42, 0.42);

    headGroup.rotation.y += (targetYaw - headGroup.rotation.y) * 0.08;
    headGroup.rotation.x += (targetPitch - headGroup.rotation.x) * 0.08;
    headGroup.rotation.z += (-targetYaw * 0.1 - headGroup.rotation.z) * 0.06;
    robot.rotation.y += (targetYaw * 0.26 - robot.rotation.y) * 0.04;

    // Track cursor cleanly with human eyeballs (iris rotation)
    const irisYaw = THREE.MathUtils.clamp(lookX / boundX, -1, 1) * 0.26;
    const irisPitch = -THREE.MathUtils.clamp((lookY - 1.5) / boundY, -1, 1) * 0.18;
    eyeL.eyeball.rotation.y += (irisYaw - eyeL.eyeball.rotation.y) * 0.18;
    eyeL.eyeball.rotation.x += (irisPitch - eyeL.eyeball.rotation.x) * 0.18;
    eyeR.eyeball.rotation.y = eyeL.eyeball.rotation.y;
    eyeR.eyeball.rotation.x = eyeL.eyeball.rotation.x;

    if (waveTimer > 0) waveTimer = Math.max(0, waveTimer - dt);
    const isWaving = robotMood === 'wave' || waveTimer > 0;
    const isMagnet = physicsMode === 'magnet' && pointerInside;
    const isOverdrive = robotMood === 'overdrive';
    const isHappy = robotMood === 'happy' || isWaving || isOverdrive;

    const armRTargetZ = isWaving
      ? 2.35 + Math.sin(t * 9.5) * 0.38
      : isOverdrive
        ? 1.55 + Math.sin(t * 7.5) * 0.42
        : isMagnet
          ? 0.32
          : 0.12 + Math.sin(t * 1.4) * 0.05;
    const armLTargetZ = isOverdrive
      ? -1.55 + Math.cos(t * 7.5) * 0.42
      : isMagnet
        ? -0.32
        : -0.12 - Math.sin(t * 1.4 + 0.8) * 0.05;
    const armTargetX = isMagnet ? -0.82 + targetPitch * 0.4 : isOverdrive ? -0.32 : excite * -0.4;

    armR.rotation.z += (armRTargetZ - armR.rotation.z) * 0.12;
    armR.rotation.x += (armTargetX - armR.rotation.x) * 0.1;
    armL.rotation.z += (armLTargetZ - armL.rotation.z) * 0.12;
    armL.rotation.x += (armTargetX - armL.rotation.x) * 0.1;

    holoRing1.rotation.z += isOverdrive ? 0.05 : robotMood === 'scan' || isMagnet ? 0.022 : 0.008;
    holoRing2.rotation.z -= isOverdrive ? 0.045 : robotMood === 'scan' || isMagnet ? 0.018 : 0.006;
    holoGroup.rotation.y = targetYaw * 0.35;

    const showBeam = pointerInside && (isMagnet || robotMood === 'scan');
    tractorLine.visible = showBeam;
    if (showBeam) {
      const originX = robot.position.x + Math.sin(robot.rotation.y) * 1.05;
      const originY = isMagnet ? robot.position.y - 1.15 : robot.position.y + 1.04;
      const posAttr = tractorGeo.attributes.position;
      posAttr.setXYZ(0, originX, originY, 1.15);
      posAttr.setXYZ(1, ptrWorldX, ptrWorldY, 0);
      posAttr.needsUpdate = true;
      tractorMat.color.setHex(robotMood === 'scan' ? 0xfbbf24 : 0x64a2d2);
      tractorMat.opacity = 0.42 + Math.sin(t * 8) * 0.25;
    }

    excite = Math.min(1, excite + headHit * 0.3);
    headHit = 0;
    if (pointerInside && Math.hypot(ptrWorldX - robot.position.x, ptrWorldY - 1.55) < 1.9) {
      excite = Math.max(excite, 0.42);
    }
    excite = Math.max(0, excite - dt * 1.4);

    const happyBob = isHappy ? Math.abs(Math.sin(t * (isOverdrive ? 8 : 4.5))) * 0.065 : 0;
    headGroup.position.z = -excite * 0.18;
    headGroup.position.y = 0.6 + Math.sin(t * 1.6) * 0.045 + happyBob;

    // Natural human blinking & expressive eyelid + eyebrow animation
    if (t > nextBlink) {
      blinkT = 0.14;
      nextBlink = t + 2.6 + Math.random() * 3.4;
    }
    blinkT = Math.max(0, blinkT - dt);

    const targetUpperLidX = blinkT > 0 ? 0.06 : robotMood === 'scan' ? -0.26 : isHappy ? -0.4 : -0.44;
    const targetLowerLidX = isHappy ? 0.24 : 0.36;
    eyeL.upperLid.rotation.x += (targetUpperLidX - eyeL.upperLid.rotation.x) * 0.35;
    eyeR.upperLid.rotation.x = eyeL.upperLid.rotation.x;
    eyeL.lowerLid.rotation.x += (targetLowerLidX - eyeL.lowerLid.rotation.x) * 0.2;
    eyeR.lowerLid.rotation.x = eyeL.lowerLid.rotation.x;

    const targetBrowY = isHappy ? 0.03 : robotMood === 'scan' ? -0.025 : 0;
    brows[0].position.y += (targetBrowY - brows[0].position.y) * 0.16;
    brows[1].position.y = brows[0].position.y;

    // Authentic lip smile + subtle teeth reveal on HAPPY / WAVE / OVERDRIVE
    const smileAmt = isHappy ? 1 : excite * 0.5;
    const showTeeth = smileAmt > 0.38;
    teethMesh.visible = showTeeth;
    mouthCavity.visible = showTeeth;
    lowerLip.position.y += (-smileAmt * 0.032 - lowerLip.position.y) * 0.2;
    upperLip.scale.x += (1 + smileAmt * 0.09 - upperLip.scale.x) * 0.2;
    lowerLip.scale.x = upperLip.scale.x;

    ledMat.opacity = 0.65 + Math.sin(t * (isOverdrive ? 10 : 2.4)) * 0.35;

    if (nowMs - lastHudTime > 70) {
      lastHudTime = nowMs;
      if (telemetryEl) {
        const yawDeg = Math.round(THREE.MathUtils.radToDeg(headGroup.rotation.y));
        const pitchDeg = Math.round(-THREE.MathUtils.radToDeg(headGroup.rotation.x));
        const yStr = `${yawDeg >= 0 ? '+' : '-'}${String(Math.abs(yawDeg)).padStart(2, '0')}°`;
        const pStr = `${pitchDeg >= 0 ? '+' : '-'}${String(Math.abs(pitchDeg)).padStart(2, '0')}°`;
        telemetryEl.textContent = `YAW ${yStr} • PITCH ${pStr} • ${COMP_COUNT} PARTS`;
      }
      if (speechEl) {
        if (nearestIdx >= 0 && nowMs > speechResetAt) {
          speechEl.textContent = `SCANNING: ${compSpecs[typeOf[nearestIdx]].label}`;
        } else if (nowMs > speechResetAt) {
          speechResetAt = 0;
          speechEl.textContent = isOverdrive
            ? 'OVERDRIVE // 168 MHz'
            : physicsMode === 'magnet'
              ? 'MAGNETIC LOCK ACTIVE'
              : robotMood === 'scan'
                ? 'LASER TARGET LOCK'
                : pointerInside
                  ? 'ONLINE // TRACKING'
                  : 'IDLE // SCANNING';
        }
      }
    }

    renderer.render(scene, camera);
  }

  animate();
}

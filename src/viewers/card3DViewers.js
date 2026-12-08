import * as THREE from 'three';
import { loadPCBGeomWithProgress } from './pcbExplodedScroll.js';

function b64ToF32(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return new Float32Array(bytes.buffer);
}

function loadGlobalScript(url, globalName) {
  if (window[globalName]) return Promise.resolve();
  const key = `__script_${globalName}`;
  if (window[key]) return window[key];
  window[key] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`Failed to load ${url}`));
    document.head.appendChild(s);
  });
  return window[key];
}

function setupOrbitInteractions(canvas, wrap, getState, setState, radiusBounds) {
  let isDrag = false;
  let lastX = 0;
  let lastY = 0;

  wrap.addEventListener('mousedown', (e) => e.stopPropagation());
  wrap.addEventListener('click', (e) => e.stopPropagation());
  wrap.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: false });

  canvas.addEventListener('mousedown', (e) => {
    e.stopPropagation();
    isDrag = true;
    setState({ autoRotate: false });
    lastX = e.clientX;
    lastY = e.clientY;
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!isDrag) return;
    const { theta, phi } = getState();
    setState({
      theta: theta - (e.clientX - lastX) * 0.008,
      phi: Math.max(0.15, Math.min(Math.PI * 0.48, phi - (e.clientY - lastY) * 0.008)),
    });
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener('mouseup', () => {
    isDrag = false;
  });

  canvas.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      isDrag = true;
      setState({ autoRotate: false });
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault();
      if (!isDrag) return;
      const { theta, phi } = getState();
      setState({
        theta: theta - (e.touches[0].clientX - lastX) * 0.008,
        phi: Math.max(0.15, Math.min(Math.PI * 0.48, phi - (e.touches[0].clientY - lastY) * 0.008)),
      });
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
    },
    { passive: false }
  );

  canvas.addEventListener('touchend', () => {
    isDrag = false;
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      const { radius } = getState();
      setState({
        radius: Math.max(radiusBounds[0], Math.min(radiusBounds[1], radius + e.deltaY * 0.8)),
      });
    },
    { passive: false }
  );
}

/* Floating interactive HUD bar inside 3D viewers (X-Ray / Spin / Explode / Reset) */
function attachViewerHud(wrap, { meshes, state, defaults, onExplodeToggle }) {
  const hud = document.createElement('div');
  hud.className = 'viewer-hud-bar';

  let wireframe = false;
  const wireBtn = document.createElement('button');
  wireBtn.type = 'button';
  wireBtn.className = 'viewer-hud-btn';
  wireBtn.textContent = 'X-RAY';
  wireBtn.title = 'Toggle cyan hologram wireframe';
  wireBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    wireframe = !wireframe;
    wireBtn.classList.toggle('active', wireframe);
    meshes().forEach((m) => {
      if (!m.material) return;
      if (m.userData.origEmissive === undefined) {
        m.userData.origEmissive = m.material.emissive ? m.material.emissive.getHex() : 0x000000;
        m.userData.origEmissiveInt = m.material.emissiveIntensity || 0;
      }
      m.material.wireframe = wireframe;
      if (m.material.emissive) {
        m.material.emissive.setHex(wireframe ? 0x2299dd : m.userData.origEmissive);
        m.material.emissiveIntensity = wireframe ? 0.65 : m.userData.origEmissiveInt;
      }
    });
  });

  const spinBtn = document.createElement('button');
  spinBtn.type = 'button';
  spinBtn.className = 'viewer-hud-btn active';
  spinBtn.textContent = 'AUTO-SPIN';
  spinBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    state.autoRotate = !state.autoRotate;
    spinBtn.classList.toggle('active', state.autoRotate);
  });

  hud.appendChild(wireBtn);
  hud.appendChild(spinBtn);

  if (onExplodeToggle) {
    let lockedMax = false;
    const expBtn = document.createElement('button');
    expBtn.type = 'button';
    expBtn.className = 'viewer-hud-btn';
    expBtn.textContent = 'HOLD EXPLODE';
    expBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      lockedMax = !lockedMax;
      expBtn.classList.toggle('active', lockedMax);
      expBtn.textContent = lockedMax ? 'CYCLE LAYERS' : 'HOLD EXPLODE';
      onExplodeToggle(lockedMax);
    });
    hud.appendChild(expBtn);
  }

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'viewer-hud-btn';
  resetBtn.textContent = 'RESET';
  resetBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    Object.assign(state, defaults);
    spinBtn.classList.toggle('active', state.autoRotate);
  });
  hud.appendChild(resetBtn);

  wrap.appendChild(hud);
}

function addStudioLights(scene, intensityScale = 2.8) {
  const hemi = new THREE.HemisphereLight(0xc8d8f0, 0x443322, 0.7 * intensityScale);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.4 * intensityScale);
  keyLight.position.set(300, 400, 500);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 10;
  keyLight.shadow.camera.far = 2000;
  keyLight.shadow.camera.left = -400;
  keyLight.shadow.camera.right = 400;
  keyLight.shadow.camera.top = 400;
  keyLight.shadow.camera.bottom = -400;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xb0c8e8, 0.6 * intensityScale);
  fillLight.position.set(-400, 200, 300);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0x64a2d2, 0.65 * intensityScale);
  rimLight.position.set(-100, -500, 200);
  scene.add(rimLight);

  const topLight = new THREE.DirectionalLight(0xffeedd, 0.5 * intensityScale);
  topLight.position.set(0, 0, 800);
  scene.add(topLight);

  const bounceLight = new THREE.PointLight(0x332211, 0.9, 600, 0);
  bounceLight.position.set(0, 0, -50);
  scene.add(bounceLight);

  return keyLight;
}

export function initCard3DViewers() {
  const viewerState = {};

  document.addEventListener(
    'click',
    (e) => {
      const toggle = e.target.closest('.viewer-3d-toggle');
      if (toggle) {
        e.stopPropagation();
        e.preventDefault();
        const vid = toggle.dataset.viewer;
        const v = document.getElementById(`${vid}-wrap`);
        const g = document.getElementById(`${vid}Gallery`);
        if (!v || !g) return;

        if (viewerState[vid]) {
          v.style.opacity = '0';
          v.style.pointerEvents = 'none';
          v.style.zIndex = '1';
          g.style.opacity = '1';
          g.style.pointerEvents = 'auto';
          g.style.zIndex = '2';
          toggle.textContent = '\u25B6 3D Model';
          viewerState[vid] = false;
        } else {
          v.style.opacity = '1';
          v.style.pointerEvents = 'auto';
          v.style.zIndex = '3';
          g.style.opacity = '0';
          g.style.pointerEvents = 'none';
          g.style.zIndex = '1';
          toggle.textContent = '\u25C0 Gallery';
          viewerState[vid] = true;
          if (!window[`__${vid}Started`]) {
            window[`__${vid}Started`] = true;
            window.dispatchEvent(new CustomEvent('start3DViewer', { detail: { viewerId: vid } }));
          }
        }
        return;
      }

      const ctaSlide = e.target.closest('[data-trigger3d]');
      if (ctaSlide) {
        e.stopPropagation();
        const viewerId = ctaSlide.dataset.trigger3d;
        const toggleBtn = document.querySelector(`.viewer-3d-toggle[data-viewer="${viewerId}"]`);
        if (toggleBtn) toggleBtn.click();
      }
    },
    true
  );

  // ── 1. 6-DOF ROBOT VIEWER (robot3d) ──
  window.addEventListener('start3DViewer', function robot3DInit(evt) {
    if (!evt.detail || evt.detail.viewerId !== 'robot3d') return;
    window.removeEventListener('start3DViewer', robot3DInit);

    const canvas = document.getElementById('robot3dCanvas');
    const wrap = document.getElementById('robot3d-wrap');
    const loadEl = document.getElementById('robot3dLoading');
    if (!canvas || !wrap) return;

    loadGlobalScript('./models/robot-geom.js', 'ROBOT_GEOM')
      .then(() => {
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.setClearColor(0x0b0f17, 1);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 1, 8000);
        camera.up.set(0, 0, 1);
        addStudioLights(scene, 2.2);

        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(1500, 1500),
          new THREE.MeshStandardMaterial({ color: 0x0e1420, roughness: 0.9, metalness: 0.0 })
        );
        ground.position.z = -5;
        ground.receiveShadow = true;
        scene.add(ground);

        const gridH = new THREE.GridHelper(800, 40, 0x1e344e, 0x132033);
        gridH.rotation.x = Math.PI / 2;
        gridH.position.z = -4;
        scene.add(gridH);

        const partMats = [
          { color: 0x1e293b, metalness: 0.85, roughness: 0.24 },
          { color: 0x3a6d99, metalness: 0.58, roughness: 0.36 },
          { color: 0x64748b, metalness: 0.78, roughness: 0.28 },
          { color: 0x64a2d2, metalness: 0.52, roughness: 0.38 },
          { color: 0x475569, metalness: 0.82, roughness: 0.24 },
          { color: 0x0f172a, metalness: 0.88, roughness: 0.2 },
        ];

        const robotGroup = new THREE.Group();
        scene.add(robotGroup);
        const meshes = [];
        const defaults = { theta: Math.PI * 0.25, phi: Math.PI * 0.3, radius: 700, autoRotate: true };
        const state = { ...defaults };
        const target = new THREE.Vector3(0, 0, 210);

        setupOrbitInteractions(canvas, wrap, () => state, (patch) => Object.assign(state, patch), [250, 1200]);
        attachViewerHud(wrap, { meshes: () => meshes, state, defaults });

        const resize = () => {
          const w = wrap.clientWidth;
          const h = wrap.clientHeight;
          if (w > 0 && h > 0) {
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
          }
        };
        setTimeout(resize, 100);
        window.addEventListener('resize', resize);

        if (Array.isArray(window.ROBOT_GEOM) && window.ROBOT_GEOM.length > 0) {
          window.ROBOT_GEOM.forEach((part, idx) => {
            const posArr = b64ToF32(part.pos);
            const normArr = b64ToF32(part.norm);
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
            geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
            const mat = new THREE.MeshStandardMaterial(partMats[idx] || { color: 0x888888, metalness: 0.5, roughness: 0.4 });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            robotGroup.add(mesh);
            meshes.push(mesh);
          });
          const box = new THREE.Box3().setFromObject(robotGroup);
          target.copy(box.getCenter(new THREE.Vector3()));
          if (loadEl) loadEl.classList.add('hidden');
          resize();
        } else if (loadEl) {
          loadEl.textContent = '3D model data not found';
        }

        function animate() {
          requestAnimationFrame(animate);
          if (!viewerState.robot3d) return;
          if (state.autoRotate) state.theta += 0.003;
          camera.position.set(
            target.x + state.radius * Math.sin(state.phi) * Math.cos(state.theta),
            target.y + state.radius * Math.sin(state.phi) * Math.sin(state.theta),
            target.z + state.radius * Math.cos(state.phi)
          );
          camera.lookAt(target);
          renderer.render(scene, camera);
        }
        animate();
      })
      .catch(() => {
        if (loadEl) {
          loadEl.textContent = 'Could not load 3D model data';
          loadEl.classList.remove('hidden');
        }
      });
  });

  // ── 2. INDUSTRIAL / ASSEMBLY CAD VIEWER (ind3d) ──
  window.addEventListener('start3DViewer', function ind3DInit(evt) {
    if (!evt.detail || evt.detail.viewerId !== 'ind3d') return;
    window.removeEventListener('start3DViewer', ind3DInit);

    const canvas = document.getElementById('ind3dCanvas');
    const wrap = document.getElementById('ind3d-wrap');
    const loadEl = document.getElementById('ind3dLoading');
    if (!canvas || !wrap) return;

    loadGlobalScript('./models/ind-geom.js', 'IND_GEOM')
      .then(() => {
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.setClearColor(0x0b0f17, 1);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 1, 8000);
        camera.up.set(0, 0, 1);
        addStudioLights(scene, 2.2);

        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(1500, 1500),
          new THREE.MeshStandardMaterial({ color: 0x0e1420, roughness: 0.9, metalness: 0.0 })
        );
        ground.receiveShadow = true;
        scene.add(ground);

        const gridH = new THREE.GridHelper(800, 40, 0x16324f, 0x0a1728);
        gridH.rotation.x = Math.PI / 2;
        scene.add(gridH);

        const meshes = [];
        const defaults = { theta: Math.PI * 0.25, phi: Math.PI * 0.3, radius: 700, autoRotate: true };
        const state = { ...defaults };
        const target = new THREE.Vector3(0, 0, 0);

        setupOrbitInteractions(canvas, wrap, () => state, (patch) => Object.assign(state, patch), [250, 1200]);
        attachViewerHud(wrap, { meshes: () => meshes, state, defaults });

        const resize = () => {
          const w = wrap.clientWidth;
          const h = wrap.clientHeight;
          if (w > 0 && h > 0) {
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
          }
        };
        setTimeout(resize, 100);
        window.addEventListener('resize', resize);

        if (window.IND_GEOM && window.IND_GEOM.pos) {
          const posArr = b64ToF32(window.IND_GEOM.pos);
          let minX = Infinity;
          let maxX = -Infinity;
          let minY = Infinity;
          let maxY = -Infinity;
          let minZ = Infinity;
          let maxZ = -Infinity;
          for (let i = 0; i < posArr.length; i += 3) {
            const x = posArr[i];
            const y = posArr[i + 1];
            const z = posArr[i + 2];
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            if (z < minZ) minZ = z;
            if (z > maxZ) maxZ = z;
          }
          const cx = (minX + maxX) / 2;
          const cy = (minY + maxY) / 2;
          const cz = (minZ + maxZ) / 2;
          const maxDim = Math.max(maxX - minX, maxY - minY, maxZ - minZ);
          const scale = 400 / maxDim;
          for (let i = 0; i < posArr.length; i += 3) {
            const ox = (posArr[i] - cx) * scale;
            const oy = (posArr[i + 1] - cy) * scale;
            const oz = (posArr[i + 2] - cz) * scale;
            posArr[i] = ox;
            posArr[i + 1] = -oz;
            posArr[i + 2] = oy;
          }

          minZ = Infinity;
          maxZ = -Infinity;
          for (let i = 0; i < posArr.length; i += 3) {
            if (posArr[i + 2] < minZ) minZ = posArr[i + 2];
            if (posArr[i + 2] > maxZ) maxZ = posArr[i + 2];
          }

          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
          geo.computeVertexNormals();

          const mat = new THREE.MeshStandardMaterial({
            color: 0x4a5560,
            metalness: 0.78,
            roughness: 0.3,
            flatShading: true,
            side: THREE.DoubleSide,
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          scene.add(mesh);
          meshes.push(mesh);

          target.set(0, 0, (minZ + maxZ) / 2);
          ground.position.z = minZ - 5;
          gridH.position.z = minZ - 4;
          if (loadEl) loadEl.classList.add('hidden');
          resize();
        }

        function animate() {
          requestAnimationFrame(animate);
          if (!viewerState.ind3d) return;
          if (state.autoRotate) state.theta += 0.003;
          camera.position.set(
            target.x + state.radius * Math.sin(state.phi) * Math.cos(state.theta),
            target.y + state.radius * Math.sin(state.phi) * Math.sin(state.theta),
            target.z + state.radius * Math.cos(state.phi)
          );
          camera.lookAt(target);
          renderer.render(scene, camera);
        }
        animate();
      })
      .catch(() => {
        if (loadEl) {
          loadEl.textContent = 'Could not load 3D model data';
          loadEl.classList.remove('hidden');
        }
      });
  });

  // ── 3. EXPLODED PCB CARD VIEWER (pcb3dCard) ──
  window.addEventListener('start3DViewer', function pcb3DCardInit(evt) {
    if (!evt.detail || evt.detail.viewerId !== 'pcb3dCard') return;
    window.removeEventListener('start3DViewer', pcb3DCardInit);

    const canvas = document.getElementById('pcb3dCardCanvas');
    const wrap = document.getElementById('pcb3dCard-wrap');
    const loadEl = document.getElementById('pcb3dCardLoading');
    if (!canvas || !wrap) return;

    loadPCBGeomWithProgress(
      null,
      () => {
        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.88;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.setClearColor(0x0b0f17, 1);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 1, 8000);
        camera.up.set(0, 0, 1);
        addStudioLights(scene, 1.65);

        const ground = new THREE.Mesh(
          new THREE.PlaneGeometry(1500, 1500),
          new THREE.MeshStandardMaterial({ color: 0x0e1420, roughness: 0.9, metalness: 0.0 })
        );
        ground.receiveShadow = true;
        scene.add(ground);

        const gridH = new THREE.GridHelper(800, 40, 0x1e344e, 0x132033);
        gridH.rotation.x = Math.PI / 2;
        scene.add(gridH);

        const pcbMats = [
          new THREE.MeshStandardMaterial({ color: 0x043010, metalness: 0.1, roughness: 0.7, side: THREE.DoubleSide }),
          new THREE.MeshStandardMaterial({ color: 0x2a2420, metalness: 0.2, roughness: 0.55, side: THREE.DoubleSide }),
          new THREE.MeshStandardMaterial({ color: 0x141418, metalness: 0.4, roughness: 0.25, side: THREE.DoubleSide }),
          new THREE.MeshStandardMaterial({ color: 0x778899, metalness: 0.85, roughness: 0.15, side: THREE.DoubleSide }),
          new THREE.MeshStandardMaterial({ color: 0x3a4a5a, metalness: 0.7, roughness: 0.28, side: THREE.DoubleSide }),
        ];

        const SCALE = 120;
        const pcbRoot = new THREE.Group();
        scene.add(pcbRoot);
        const explosionOffsets = [0, 55, 115, 180, 250];
        const groups = [];
        const meshes = [];

        window.PCB_GEOM.forEach((part, idx) => {
          const posArr = b64ToF32(part.pos);
          const nrmArr = b64ToF32(part.nrm);
          const scaledPos = new Float32Array(posArr.length);
          for (let i = 0; i < posArr.length; i++) scaledPos[i] = posArr[i] * SCALE;
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(scaledPos, 3));
          geo.setAttribute('normal', new THREE.BufferAttribute(nrmArr, 3));
          const mesh = new THREE.Mesh(geo, pcbMats[idx] || pcbMats[0]);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const grp = new THREE.Group();
          grp.add(mesh);
          grp.userData.explosionZ = explosionOffsets[idx] || 0;
          grp.userData.baseZ = 0;
          pcbRoot.add(grp);
          groups.push(grp);
          meshes.push(mesh);
        });

        const box = new THREE.Box3().setFromObject(pcbRoot);
        const center = box.getCenter(new THREE.Vector3());
        pcbRoot.position.set(-center.x, -center.y, -center.z);

        const minZ = box.min.z - center.z;
        ground.position.z = minZ - 10;
        gridH.position.z = minZ - 9;

        groups.forEach((g) => {
          g.userData.baseZ = g.position.z;
          const b = new THREE.Box3().setFromObject(g);
          g.userData.cachedCenter = b.getCenter(new THREE.Vector3());
        });

        if (loadEl) loadEl.classList.add('hidden');

        const defaults = { theta: Math.PI * 0.25, phi: Math.PI * 0.28, radius: 750, autoRotate: true };
        const state = { ...defaults };
        const target = new THREE.Vector3(0, 0, 40);
        let explosionTime = 0;
        let lockExploded = false;
        const explosionSpeed = 0.004;

        setupOrbitInteractions(canvas, wrap, () => state, (patch) => Object.assign(state, patch), [350, 1200]);
        attachViewerHud(wrap, {
          meshes: () => meshes,
          state,
          defaults,
          onExplodeToggle: (locked) => {
            lockExploded = locked;
          },
        });

        const resize = () => {
          const w = wrap.clientWidth;
          const h = wrap.clientHeight;
          if (w > 0 && h > 0) {
            renderer.setSize(w, h);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
          }
        };
        setTimeout(resize, 100);
        window.addEventListener('resize', resize);

        const labelData = [
          { name: 'Power & PWM', color: '#8cb8d8', idx: 1 },
          { name: 'Driver & I/O', color: '#64a2d2', idx: 2 },
          { name: 'Wireless Bus', color: '#94a3b8', idx: 3 },
          { name: 'MCU & Vision', color: '#cbd5e1', idx: 4 },
          { name: 'Control Substrate', color: '#4782b1', idx: 0 },
        ];
        const labelContainer = document.createElement('div');
        labelContainer.style.cssText =
          'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:2;overflow:hidden';
        wrap.appendChild(labelContainer);

        const labelEls = labelData.map((ld) => {
          const el = document.createElement('div');
          el.style.cssText = `position:absolute;font-family:JetBrains Mono,monospace;font-size:10px;letter-spacing:2px;padding:4px 10px;border-radius:3px;background:rgba(0,0,0,0.7);border:1px solid ${ld.color}40;color:${ld.color};text-transform:uppercase;white-space:nowrap;opacity:0;transition:opacity 0.5s;pointer-events:none;backdrop-filter:blur(4px)`;
          el.textContent = ld.name;
          labelContainer.appendChild(el);
          return { el, idx: ld.idx };
        });

        const scratchVec = new THREE.Vector3();

        function animate() {
          requestAnimationFrame(animate);
          if (!viewerState.pcb3dCard) return;
          if (state.autoRotate) state.theta += 0.003;
          if (!lockExploded) explosionTime += explosionSpeed;

          const t = lockExploded ? 0.92 : (Math.sin(explosionTime - Math.PI / 2) + 1) / 2;
          if (groups.length >= 5) {
            for (let i = 1; i < 5; i++) {
              const layerT = lockExploded ? 1 : Math.max(0, Math.min(1, t * 1.6 - i * 0.12));
              groups[i].position.z = groups[i].userData.baseZ + groups[i].userData.explosionZ * layerT;
            }
            if (state.autoRotate) state.radius = 750 + t * 180;
          }

          const cw = wrap.clientWidth;
          const ch = wrap.clientHeight;
          if (cw > 0 && ch > 0) {
            labelEls.forEach((ld) => {
              const grp = groups[ld.idx];
              if (!grp || !grp.userData.cachedCenter) return;
              scratchVec.copy(grp.userData.cachedCenter);
              scratchVec.z += grp.position.z;
              scratchVec.project(camera);
              const sx = (scratchVec.x * 0.5 + 0.5) * cw;
              const sy = (-scratchVec.y * 0.5 + 0.5) * ch;
              const side = ld.idx % 2 === 0 ? -1 : 1;
              ld.el.style.left = `${Math.max(5, Math.min(cw - 150, sx + side * 80))}px`;
              ld.el.style.top = `${Math.max(5, Math.min(ch - 25, sy - 10))}px`;
              const layerProgress = lockExploded ? 0.7 : ld.idx === 0 ? t : Math.max(0, Math.min(1, t * 1.6 - ld.idx * 0.12));
              ld.el.style.opacity = layerProgress > 0.3 && layerProgress < 0.95 ? '1' : '0';
            });
          }

          camera.position.set(
            target.x + state.radius * Math.sin(state.phi) * Math.cos(state.theta),
            target.y + state.radius * Math.sin(state.phi) * Math.sin(state.theta),
            target.z + state.radius * Math.cos(state.phi)
          );
          camera.lookAt(target);
          renderer.render(scene, camera);
        }
        animate();
        resize();
      },
      () => {
        if (loadEl) loadEl.textContent = 'Could not load PCB geometry';
      }
    );
  });
}

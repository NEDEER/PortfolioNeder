import * as THREE from 'three';
import gsap from 'gsap';

function b64ToF32(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
  return new Float32Array(bytes.buffer);
}

export function loadPCBGeomWithProgress(onProgress, onLoad, onError) {
  if (window.PCB_GEOM) {
    if (onProgress) onProgress(100);
    onLoad();
    return;
  }
  if (window.__pcbGeomPromise) {
    window.__pcbGeomPromise.then(onLoad).catch(onError);
    return;
  }

  window.__pcbGeomPromise = new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', './models/pcb-geom.js', true);
    xhr.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status === 200 || xhr.status === 0) {
        if (onProgress) onProgress(100);
        const blob = new Blob([xhr.responseText], { type: 'application/javascript' });
        const blobUrl = URL.createObjectURL(blob);
        const sg = document.createElement('script');
        sg.src = blobUrl;
        sg.onload = () => {
          URL.revokeObjectURL(blobUrl);
          resolve();
        };
        sg.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          if (window.PCB_GEOM) resolve();
          else reject(new Error('Failed to parse PCB geometry'));
        };
        document.head.appendChild(sg);
      } else {
        reject(new Error(`HTTP ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error loading pcb-geom.js'));
    xhr.send();
  });

  window.__pcbGeomPromise.then(onLoad).catch(onError);
}

export function setupPCB3DExplodedView() {
  const section = document.getElementById('exploded-pcb');
  const pin = document.getElementById('pcb-pin');
  const intro = document.getElementById('pcb-intro');
  const exploded = document.getElementById('pcb-exploded');
  const canvas = document.getElementById('pcb3dCanvas');
  const loadEl = document.getElementById('pcb3dLoading');
  if (!section || !pin || !intro || !exploded || !canvas) return;

  const labels = exploded.querySelectorAll('.pcb3d-label');

  gsap.set(intro, { opacity: 1, scale: 1 });
  gsap.set(exploded, { opacity: 0 });
  gsap.set(labels, { opacity: 0 });

  const pcbExplosion = {
    layer1: 0,
    layer2: 0,
    layer3: 0,
    layer4: 0,
    label1: 0,
    label2: 0,
    label3: 0,
    label4: 0,
    label0: 0,
  };

  let pcbViewerReady = false;
  let pcbScene = null;
  let pcbCamera = null;
  let pcbRenderer = null;
  const pcbGroups = [];
  let pcbTarget = new THREE.Vector3(0, 0, 0);
  let pcbScratchVec = null;
  let pcbLabelDefs = [];
  let pcbLineSVG = null;

  let pcbVisible = false;
  let pcbAnimRunning = false;
  let pcbModelShown = false;

  let pcbTheta = Math.PI * 0.35;
  let pcbPhi = Math.PI * 0.22;
  let pcbRadius = 650;
  let pcbInteractive = false;
  let pcbDragging = false;
  let pcbDragX = 0;
  let pcbDragY = 0;

  function ensurePCBLoop() {
    if (!pcbAnimRunning && pcbViewerReady && pcbVisible) {
      pcbAnimRunning = true;
      animatePCB();
    }
  }

  function tryHideLoader() {
    if (pcbViewerReady && pcbModelShown && loadEl && loadEl.style.display !== 'none') {
      loadEl.style.transition = 'opacity 0.4s ease';
      loadEl.style.opacity = '0';
      setTimeout(() => {
        loadEl.style.display = 'none';
      }, 400);
    }
  }

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => (window.innerWidth < 768 ? '+=340%' : '+=500%'),
      scrub: 0.5,
      pin,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onLeave: () => {
        pin.style.visibility = 'hidden';
        pin.style.opacity = '0';
        exploded.style.visibility = 'hidden';
      },
      onEnterBack: () => {
        pin.style.visibility = 'visible';
        pin.style.opacity = '1';
        exploded.style.visibility = 'visible';
      },
      onUpdate: () => {
        pcbVisible = true;
        ensurePCBLoop();
      },
    },
  });

  tl.to(intro, { opacity: 0, scale: 0.95, duration: 0.03, ease: 'power2.in' });
  tl.to(
    exploded,
    {
      opacity: 1,
      duration: 0.02,
      onStart: () => {
        pcbModelShown = true;
        tryHideLoader();
      },
    },
    '-=0.01'
  );

  // L1 — Power & PWM Conditioning
  tl.to(pcbExplosion, { layer1: 1, label1: 1, duration: 0.08, ease: 'power2.out' });
  tl.to({}, { duration: 0.08 });
  tl.to(pcbExplosion, { label1: 0, duration: 0.02 });

  // L2 — Driver & Sensor Interfacing
  tl.to(pcbExplosion, { layer2: 1, label2: 1, duration: 0.08, ease: 'power2.out' });
  tl.to({}, { duration: 0.08 });
  tl.to(pcbExplosion, { label2: 0, duration: 0.02 });

  // L3 — Telemetry & Wireless Bus
  tl.to(pcbExplosion, { layer3: 1, label3: 1, duration: 0.08, ease: 'power2.out' });
  tl.to({}, { duration: 0.08 });
  tl.to(pcbExplosion, { label3: 0, duration: 0.02 });

  // L4 — MCU Core & Vision Sync
  tl.to(pcbExplosion, { layer4: 1, label4: 1, duration: 0.08, ease: 'power2.out' });
  tl.to({}, { duration: 0.08 });

  // BASE — Substrate (keeps L4 visible for closing view)
  tl.to(pcbExplosion, { label0: 1, duration: 0.04 });
  tl.to({}, { duration: 0.08 });

  // Clean exit
  tl.to(pcbExplosion, { label0: 0, label4: 0, duration: 0.03 });
  tl.to(exploded, {
    opacity: 0,
    duration: 0.04,
    ease: 'power2.in',
    onComplete: () => {
      exploded.style.visibility = 'hidden';
    },
    onReverseComplete: () => {
      exploded.style.visibility = 'visible';
    },
  });
  tl.to(labels, { opacity: 0, visibility: 'hidden', duration: 0.01 });
  tl.to(intro, { opacity: 0, duration: 0.01 });

  const pcbBarFill = document.getElementById('pcbBarFill');
  const pcbPctEl = document.getElementById('pcbPct');

  loadPCBGeomWithProgress(
    (pct) => {
      if (pcbBarFill) pcbBarFill.style.width = `${pct}%`;
      if (pcbPctEl) pcbPctEl.textContent = `${pct}%`;
    },
    initPCBViewer,
    () => {
      if (loadEl) {
        const tEl = loadEl.querySelector('.pcb-loader-text');
        if (tEl) tEl.textContent = 'Could not load PCB geometry';
      }
    }
  );

  function initPCBViewer() {
    pcbRenderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    pcbRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    pcbRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    pcbRenderer.toneMappingExposure = 0.85;
    pcbRenderer.outputColorSpace = THREE.SRGBColorSpace;
    pcbRenderer.setClearColor(0x000000, 0);

    pcbScene = new THREE.Scene();
    pcbCamera = new THREE.PerspectiveCamera(35, 1, 1, 8000);
    pcbCamera.up.set(0, 0, 1);

    // Physical lighting calibrated for Three r174 to match dark editorial PCB look
    const hemi = new THREE.HemisphereLight(0x8899aa, 0x111108, 0.8);
    pcbScene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
    keyLight.position.set(300, 400, 500);
    pcbScene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x6080a0, 0.58);
    fillLight.position.set(-400, 200, 300);
    pcbScene.add(fillLight);
    const rimLight = new THREE.DirectionalLight(0x64a2d2, 0.72);
    rimLight.position.set(-100, -500, 200);
    pcbScene.add(rimLight);
    const topLight = new THREE.DirectionalLight(0xffeedd, 0.4);
    topLight.position.set(0, 0, 800);
    pcbScene.add(topLight);

    const pcbMats = [
      new THREE.MeshStandardMaterial({ color: 0x032808, metalness: 0.1, roughness: 0.75, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0x2a2420, metalness: 0.2, roughness: 0.6, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0x141418, metalness: 0.4, roughness: 0.28, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0x778899, metalness: 0.85, roughness: 0.15, side: THREE.DoubleSide }),
      new THREE.MeshStandardMaterial({ color: 0x3a4a5a, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }),
    ];

    const SCALE = 120;
    const pcbRoot = new THREE.Group();
    pcbScene.add(pcbRoot);
    const explosionOffsets = [0, 50, 105, 165, 230];

    window.PCB_GEOM.forEach((part, idx) => {
      const posArr = b64ToF32(part.pos);
      const nrmArr = b64ToF32(part.nrm);
      const scaledPos = new Float32Array(posArr.length);
      for (let i = 0; i < posArr.length; i++) scaledPos[i] = posArr[i] * SCALE;

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(scaledPos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrmArr, 3));

      const mesh = new THREE.Mesh(geo, pcbMats[idx] || pcbMats[0]);
      const grp = new THREE.Group();
      grp.add(mesh);
      grp.userData.explosionZ = explosionOffsets[idx] || 0;
      grp.userData.baseZ = 0;
      pcbRoot.add(grp);
      pcbGroups.push(grp);
    });

    const box = new THREE.Box3().setFromObject(pcbRoot);
    const center = box.getCenter(new THREE.Vector3());
    pcbRoot.position.set(-center.x, -center.y, -center.z);
    pcbTarget = new THREE.Vector3(0, 0, 0);

    pcbGroups.forEach((g) => {
      g.userData.baseZ = g.position.z;
      const b = new THREE.Box3().setFromObject(g);
      g.userData.cachedCenter = b.getCenter(new THREE.Vector3());
    });

    pcbViewerReady = true;
    tryHideLoader();
    pcbScratchVec = new THREE.Vector3();

    const cw = exploded.clientWidth || window.innerWidth;
    const leftOff = -Math.min(420, cw * 0.35);
    const rightOff = Math.min(320, cw * 0.28);
    pcbLabelDefs = [
      { el: document.getElementById('pcb-label-L1'), groupIdx: 1, offX: leftOff, offY: 20, layerKey: 'label1' },
      { el: document.getElementById('pcb-label-L2'), groupIdx: 2, offX: leftOff, offY: -100, layerKey: 'label2' },
      { el: document.getElementById('pcb-label-L3'), groupIdx: 3, offX: rightOff, offY: 40, layerKey: 'label3' },
      { el: document.getElementById('pcb-label-L4'), groupIdx: 4, offX: rightOff, offY: -140, layerKey: 'label4' },
      { el: document.getElementById('pcb-label-L0'), groupIdx: 0, offX: leftOff, offY: -220, layerKey: 'label0' },
    ];

    pcbLineSVG = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    pcbLineSVG.setAttribute('style', 'position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:2;');
    exploded.style.position = 'relative';
    exploded.appendChild(pcbLineSVG);

    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML =
      '<filter id="lineGlow"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter><filter id="dotGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
    pcbLineSVG.appendChild(defs);

    pcbLabelDefs.forEach((ld) => {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('stroke', 'rgba(100,162,210,0.42)');
      line.setAttribute('stroke-width', '1.5');
      line.setAttribute('filter', 'url(#lineGlow)');
      line.setAttribute('stroke-dasharray', '500');
      line.setAttribute('stroke-dashoffset', '500');
      line.style.transition = 'stroke-dashoffset 0.8s cubic-bezier(0.22,1,0.36,1)';
      pcbLineSVG.appendChild(line);
      ld.line = line;

      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '4');
      dot.setAttribute('fill', '#64a2d2');
      dot.setAttribute('filter', 'url(#dotGlow)');
      dot.style.opacity = '0';
      dot.style.transition = 'opacity 0.5s ease 0.3s';
      pcbLineSVG.appendChild(dot);
      ld.dot = dot;

      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ring.setAttribute('r', '8');
      ring.setAttribute('fill', 'none');
      ring.setAttribute('stroke', 'rgba(100,162,210,0.24)');
      ring.setAttribute('stroke-width', '1');
      ring.style.opacity = '0';
      ring.style.transition = 'opacity 0.5s ease 0.5s';
      pcbLineSVG.appendChild(ring);
      ld.ring = ring;
    });

    resizePCB();
    ensurePCBLoop();
  }

  canvas.style.pointerEvents = 'none';

  const toggleBtn = document.getElementById('pcb-interact-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      pcbInteractive = !pcbInteractive;
      canvas.style.pointerEvents = pcbInteractive ? 'auto' : 'none';
      toggleBtn.classList.toggle('active', pcbInteractive);
      toggleBtn.querySelector('span').textContent = pcbInteractive ? 'Interactive ON' : '3D Interact';
    });
  }

  canvas.addEventListener('mousedown', (e) => {
    if (pcbInteractive) {
      pcbDragging = true;
      pcbDragX = e.clientX;
      pcbDragY = e.clientY;
    }
  });
  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (pcbInteractive && e.touches.length === 1) {
        pcbDragging = true;
        pcbDragX = e.touches[0].clientX;
        pcbDragY = e.touches[0].clientY;
      }
    },
    { passive: true }
  );
  window.addEventListener('mousemove', (e) => {
    if (!pcbDragging) return;
    pcbTheta -= (e.clientX - pcbDragX) * 0.005;
    pcbPhi = Math.max(0.15, Math.min(Math.PI * 0.45, pcbPhi - (e.clientY - pcbDragY) * 0.005));
    pcbDragX = e.clientX;
    pcbDragY = e.clientY;
  });
  window.addEventListener(
    'touchmove',
    (e) => {
      if (!pcbDragging || !e.touches.length) return;
      pcbTheta -= (e.touches[0].clientX - pcbDragX) * 0.005;
      pcbPhi = Math.max(0.15, Math.min(Math.PI * 0.45, pcbPhi - (e.touches[0].clientY - pcbDragY) * 0.005));
      pcbDragX = e.touches[0].clientX;
      pcbDragY = e.touches[0].clientY;
    },
    { passive: true }
  );
  window.addEventListener('mouseup', () => {
    pcbDragging = false;
  });
  window.addEventListener('touchend', () => {
    pcbDragging = false;
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!pcbInteractive) return;
      e.preventDefault();
      pcbRadius = Math.max(300, Math.min(1200, pcbRadius + e.deltaY * 0.5));
    },
    { passive: false }
  );

  function resizePCB() {
    if (!pcbRenderer) return;
    const w = exploded.clientWidth;
    const h = exploded.clientHeight;
    if (w > 0 && h > 0) {
      pcbRenderer.setSize(w, h);
      pcbCamera.aspect = w / h;
      pcbCamera.updateProjectionMatrix();
    }
  }
  window.addEventListener('resize', resizePCB);

  new IntersectionObserver((entries) => {
    pcbVisible = entries[0].isIntersecting;
    if (pcbVisible) ensurePCBLoop();
  }).observe(section);

  function animatePCB() {
    if (!pcbVisible || !pcbViewerReady) {
      pcbAnimRunning = false;
      return;
    }
    requestAnimationFrame(animatePCB);

    if (!pcbDragging) pcbTheta += 0.0015;

    if (pcbGroups.length >= 5) {
      pcbGroups[1].position.z = pcbGroups[1].userData.baseZ + pcbGroups[1].userData.explosionZ * pcbExplosion.layer1;
      pcbGroups[2].position.z = pcbGroups[2].userData.baseZ + pcbGroups[2].userData.explosionZ * pcbExplosion.layer2;
      pcbGroups[3].position.z = pcbGroups[3].userData.baseZ + pcbGroups[3].userData.explosionZ * pcbExplosion.layer3;
      pcbGroups[4].position.z = pcbGroups[4].userData.baseZ + pcbGroups[4].userData.explosionZ * pcbExplosion.layer4;

      const maxExp = Math.max(pcbExplosion.layer1, pcbExplosion.layer2, pcbExplosion.layer3, pcbExplosion.layer4);
      const aspect = Math.max(0.55, pcbCamera.aspect || 1);
      const portraitScale = aspect < 1.15 ? Math.min(1.82, 1.18 / aspect) : 1;
      if (!pcbInteractive) {
        pcbRadius = (650 + maxExp * 200) * portraitScale;
      }
    }

    let anyLabelVisible = false;
    pcbLabelDefs.forEach((ld) => {
      if (!ld.el) return;
      const raw = pcbExplosion[ld.layerKey] || 0;
      const v = raw * raw * (3 - 2 * raw);
      ld.el.style.opacity = v;
      ld.el.style.visibility = v > 0.01 ? 'visible' : 'hidden';
      if (v > 0.01) {
        ld.el.classList.add('label-visible');
        anyLabelVisible = true;
      } else {
        ld.el.classList.remove('label-visible');
      }
    });
    if (pcbLineSVG) pcbLineSVG.style.opacity = anyLabelVisible ? 1 : 0;

    pcbCamera.position.set(
      pcbTarget.x + pcbRadius * Math.sin(pcbPhi) * Math.cos(pcbTheta),
      pcbTarget.y + pcbRadius * Math.sin(pcbPhi) * Math.sin(pcbTheta),
      pcbTarget.z + pcbRadius * Math.cos(pcbPhi)
    );
    pcbCamera.lookAt(pcbTarget);

    if (anyLabelVisible && pcbGroups.length >= 5) {
      const cw2 = exploded.clientWidth;
      const ch2 = exploded.clientHeight;
      pcbLabelDefs.forEach((ld) => {
        if (!ld.el) return;
        const grp = pcbGroups[ld.groupIdx];
        pcbScratchVec.copy(grp.userData.cachedCenter);
        pcbScratchVec.z += grp.position.z;
        pcbScratchVec.project(pcbCamera);
        const anchorX = (pcbScratchVec.x * 0.5 + 0.5) * cw2;
        const anchorY = (-pcbScratchVec.y * 0.5 + 0.5) * ch2;
        let sx = anchorX + ld.offX;
        let sy = anchorY + ld.offY;
        sx = Math.max(10, Math.min(cw2 - 320, sx));
        sy = Math.max(10, Math.min(ch2 - 100, sy));
        ld.el.style.left = `${sx}px`;
        ld.el.style.top = `${sy}px`;

        const lineEndX = sx + (ld.offX > 0 ? 0 : 200);
        const lineEndY = sy + 12;
        const isVisible = parseFloat(ld.el.style.opacity) > 0.05;
        if (ld.line) {
          ld.line.setAttribute('x1', anchorX);
          ld.line.setAttribute('y1', anchorY);
          ld.line.setAttribute('x2', lineEndX);
          ld.line.setAttribute('y2', lineEndY);
          ld.line.setAttribute('stroke-dashoffset', isVisible ? '0' : '500');
        }
        if (ld.dot) {
          ld.dot.setAttribute('cx', anchorX);
          ld.dot.setAttribute('cy', anchorY);
          ld.dot.style.opacity = isVisible ? '1' : '0';
        }
        if (ld.ring) {
          ld.ring.setAttribute('cx', anchorX);
          ld.ring.setAttribute('cy', anchorY);
          ld.ring.style.opacity = isVisible ? '1' : '0';
        }
      });
    }

    pcbRenderer.render(pcbScene, pcbCamera);
  }
}

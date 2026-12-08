import * as THREE from 'three';

/* ═══════════════════════════════════════════════════════════════
   LUSION GLSL LIQUID COBALT FLUID CURSOR TRAIL
   Lightweight GPU ring-buffer shader tracking cursor impulses & velocity
   across full viewport without DOM reflows.
   ═══════════════════════════════════════════════════════════════ */
export function initLusionFluidTrail() {
  const canvas = document.getElementById('lusionFluidCanvas');
  if (!canvas) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const TRAIL_LEN = 18;
  const trailPts = Array.from({ length: TRAIL_LEN }, () => new THREE.Vector3(-5, -5, 0));
  let ptrX = 0.5;
  let ptrY = 0.5;
  let prevX = 0.5;
  let prevY = 0.5;
  let headIdx = 0;

  const uniforms = {
    uTime: { value: 0 },
    uAspect: { value: window.innerWidth / Math.max(1, window.innerHeight) },
    uTrail: { value: trailPts },
    uOpacity: { value: 0.55 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uAspect;
      uniform vec3 uTrail[18];
      uniform float uOpacity;
      varying vec2 vUv;

      void main() {
        vec2 aspectUv = vec2((vUv.x - 0.5) * uAspect + 0.5, vUv.y);
        float energy = 0.0;
        float glow = 0.0;

        for (int i = 0; i < 18; i++) {
          vec3 pt = uTrail[i];
          if (pt.z > 0.01) {
            vec2 pUv = vec2((pt.x - 0.5) * uAspect + 0.5, pt.y);
            float dist = distance(aspectUv, pUv);
            float radius = 0.045 + pt.z * 0.055;
            float falloff = exp(-(dist * dist) / (radius * radius));
            energy += falloff * pt.z;
            glow += falloff * pt.z * (0.4 + 0.6 * sin(float(i) * 0.4 + uTime * 2.0) * 0.5 + 0.5);
          }
        }

        energy = clamp(energy * 0.48, 0.0, 1.0);
        if (energy < 0.006) discard;

        vec3 cobalt = vec3(0.231, 0.400, 0.961);
        vec3 iceBlue = vec3(0.392, 0.635, 0.824);
        vec3 whiteCore = vec3(0.88, 0.93, 1.0);
        vec3 col = mix(cobalt, iceBlue, clamp(glow * 0.65, 0.0, 1.0));
        col = mix(col, whiteCore, smoothstep(0.55, 1.0, energy) * 0.55);

        gl_FragColor = vec4(col, energy * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  window.addEventListener(
    'mousemove',
    (e) => {
      ptrX = e.clientX / Math.max(1, window.innerWidth);
      ptrY = 1.0 - e.clientY / Math.max(1, window.innerHeight);
      const speed = Math.min(1.6, Math.hypot(ptrX - prevX, ptrY - prevY) * 28);
      prevX = ptrX;
      prevY = ptrY;
      headIdx = (headIdx + 1) % TRAIL_LEN;
      trailPts[headIdx].set(ptrX, ptrY, Math.max(0.28, speed));
    },
    { passive: true }
  );

  function resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    renderer.setSize(w, h);
    uniforms.uAspect.value = w / h;
  }
  window.addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    uniforms.uTime.value = clock.elapsedTime;
    for (let i = 0; i < TRAIL_LEN; i++) {
      trailPts[i].z = Math.max(0, trailPts[i].z - dt * 1.45);
    }
    renderer.render(scene, camera);
  }
  animate();
}

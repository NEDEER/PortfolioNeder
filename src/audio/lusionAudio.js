/* ═══════════════════════════════════════════════════════════════
   LUSION-STYLE PROCEDURAL WEB AUDIO ENGINE
   Ambient studio pad + crystalline UI hover/click tones (muted by default)
   ═══════════════════════════════════════════════════════════════ */
export function initLusionAudio() {
  const toggleBtn = document.getElementById('soundToggleBtn');
  const labelEl = document.getElementById('soundToggleLabel');
  let ctx = null;
  let masterGain = null;
  let droneOsc1 = null;
  let droneOsc2 = null;
  let lfo = null;
  let isEnabled = false;

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 1.4;
    filter.connect(masterGain);

    // Subtle fifth harmonic studio drone (A1 + E2)
    droneOsc1 = ctx.createOscillator();
    droneOsc1.type = 'sine';
    droneOsc1.frequency.value = 55;

    droneOsc2 = ctx.createOscillator();
    droneOsc2.type = 'triangle';
    droneOsc2.frequency.value = 82.41;

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.35;

    lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    droneOsc1.connect(filter);
    droneOsc2.connect(osc2Gain);
    osc2Gain.connect(filter);

    droneOsc1.start();
    droneOsc2.start();
    lfo.start();
    return true;
  }

  function playTone(freq = 520, duration = 0.08, gainAmt = 0.04) {
    if (!isEnabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + duration);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainAmt, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function updateUI() {
    if (!toggleBtn) return;
    toggleBtn.classList.toggle('is-playing', isEnabled);
    toggleBtn.setAttribute('aria-pressed', isEnabled ? 'true' : 'false');
    if (labelEl) labelEl.textContent = isEnabled ? 'SOUND ON' : 'SOUND';
  }

  function toggleAudio() {
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    isEnabled = !isEnabled;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(isEnabled ? 0.09 : 0.0001, now, 0.25);
    updateUI();
    if (isEnabled) {
      playTone(660, 0.12, 0.045);
    }
  }

  toggleBtn?.addEventListener('click', toggleAudio);
  updateUI();

  // Tactile micro-feedback on Lusion pills & physics bursts
  document.addEventListener('click', (e) => {
    if (!isEnabled) return;
    if (e.target.closest('.lusion-pill, .lusion-reel-tab, .filter-pill')) {
      playTone(580, 0.075, 0.032);
    }
  });

  window.__playLusionImpulseTone = () => playTone(320 + Math.random() * 180, 0.14, 0.04);
}

import { PORTFOLIO_DATA } from '../data/portfolioData.js';

/* ═══════════════════════════════════════════════════════════════
   ENGINEERING COMMAND TERMINAL (Ctrl+K / /)
   Quick-jump fuzzy search across all 29 hardware/AI projects,
   portfolio chapters, and live 3D Robot Lab / circuit triggers.
   ═══════════════════════════════════════════════════════════════ */
export function initCommandPalette({ scrollToTarget, onReplayBoot } = {}) {
  const modal = document.getElementById('cmdPaletteModal');
  const input = document.getElementById('cmdPaletteInput');
  const resultsEl = document.getElementById('cmdPaletteResults');
  const openBtn = document.getElementById('cmdPaletteBtn');
  const closeBtn = document.getElementById('cmdPaletteClose');
  if (!modal || !input || !resultsEl) return;

  const actions = [
    {
      group: 'HARDWARE COMMAND',
      title: 'Robot Twin: Wave Protocol ^_^',
      hint: 'cmd: wave',
      run: () => {
        scrollToTarget?.('#playground');
        window.__robotLabControl?.setMood('wave');
      },
    },
    {
      group: 'HARDWARE COMMAND',
      title: 'Robot Twin: Turbo Overdrive 168 MHz',
      hint: 'cmd: overdrive',
      run: () => {
        scrollToTarget?.('#playground');
        window.__robotLabControl?.setMood('overdrive');
      },
    },
    {
      group: 'HARDWARE COMMAND',
      title: '3D Lab: Activate Magnetic Tractor Mode',
      hint: 'cmd: magnet',
      run: () => {
        scrollToTarget?.('#playground');
        window.__robotLabControl?.setMode('magnet');
      },
    },
    {
      group: 'HARDWARE COMMAND',
      title: '3D Lab: Activate Vortex Torque Mode',
      hint: 'cmd: vortex',
      run: () => {
        scrollToTarget?.('#playground');
        window.__robotLabControl?.setMode('vortex');
      },
    },
    {
      group: 'HARDWARE COMMAND',
      title: '3D Lab: Fire EM Shockwave Pulse',
      hint: 'cmd: pulse',
      run: () => {
        scrollToTarget?.('#playground');
        window.__robotLabControl?.pulse();
      },
    },
    {
      group: 'SYSTEM ACTION',
      title: 'Replay High-Voltage PCB Power-Up Preloader',
      hint: 'cmd: boot',
      run: () => onReplayBoot?.(),
    },
    {
      group: 'SYSTEM ACTION',
      title: 'Toggle CAD Blueprint Drafting Grid Overlay',
      hint: 'cmd: blueprint',
      run: () => window.__toggleCadBlueprint?.(),
    },
    {
      group: 'WORKBENCH SIM',
      title: 'Open 4-Band Resistor Color-Code Decoder',
      hint: 'cmd: resistor',
      run: () => {
        scrollToTarget?.('#workbench');
        document.querySelector('[data-wb-tab="resistor"]')?.click();
      },
    },
    {
      group: 'WORKBENCH SIM',
      title: 'Open STM32 PWM & RC Filter Oscilloscope',
      hint: 'cmd: pwm',
      run: () => {
        scrollToTarget?.('#workbench');
        document.querySelector('[data-wb-tab="pwm"]')?.click();
      },
    },
    {
      group: 'WORKBENCH SIM',
      title: 'Open 6-DOF Stewart Hexapod UDP Simulator',
      hint: 'cmd: stewart / 6dof',
      run: () => {
        scrollToTarget?.('#workbench');
        document.querySelector('[data-wb-tab="stewart"]')?.click();
      },
    },
    {
      group: 'SYSTEM ACTION',
      title: 'Fire 3D Circuit Background EM Surge',
      hint: 'cmd: surge',
      run: () => {
        window.__triggerCircuitPulse?.(window.innerWidth * 0.5, window.innerHeight * 0.5);
        window.__playLusionImpulseTone?.();
      },
    },
    {
      group: 'SYSTEM ACTION',
      title: 'Open Official Printable Curriculum Vitae',
      hint: 'cmd: cv',
      run: () => document.getElementById('heroCvBtn')?.click(),
    },
    {
      group: 'SYSTEM ACTION',
      title: 'Toggle Web Audio Studio Synthesizer',
      hint: 'cmd: sound',
      run: () => document.getElementById('soundToggleBtn')?.click(),
    },
  ];

  const chapters = [
    { group: 'CHAPTER', title: '01 Spatial Intro & 3D Circuit', hint: '#hero', run: () => scrollToTarget?.('#hero') },
    { group: 'CHAPTER', title: '02 Bold Ideas & Multi-Chapter Showreel', hint: '#reel', run: () => scrollToTarget?.('#reel') },
    { group: 'CHAPTER', title: '03 Selected Work & 29 Projects', hint: '#projects', run: () => scrollToTarget?.('#projects') },
    { group: 'CHAPTER', title: '04 4-Stage Journey Portal (Tunisia → Kuwait)', hint: '#tunnel', run: () => scrollToTarget?.('#tunnel') },
    { group: 'CHAPTER', title: '05 3D Robot Twin & Electronics Lab', hint: '#playground', run: () => scrollToTarget?.('#playground') },
    { group: 'CHAPTER', title: '06 Technical Arsenal / Superpowers', hint: '#skills', run: () => scrollToTarget?.('#skills') },
    { group: 'CHAPTER', title: '07 Curriculum Vitae & Credentials', hint: '#cv', run: () => scrollToTarget?.('#cv') },
    { group: 'CHAPTER', title: "08 Contact / Let's Work Together", hint: '#contact', run: () => scrollToTarget?.('#contact') },
  ];

  const projectItems = (PORTFOLIO_DATA.projects || []).map((p) => ({
    group: 'PROJECT',
    title: p.title,
    hint: p.subtitle || p.badge || p.id,
    searchStr: `${p.title} ${p.subtitle || ''} ${p.id} ${(p.tags || []).join(' ')} ${(p.categories || []).join(' ')}`.toLowerCase(),
    run: () => {
      if (window.__openProjectModal) window.__openProjectModal(p.id);
    },
  }));

  const allEntries = [...actions, ...chapters, ...projectItems];
  let filtered = [];
  let selectedIdx = 0;

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderList(query) {
    const q = query.trim().toLowerCase().replace(/^>\s*/, '');
    filtered = q
      ? allEntries
          .filter((item) => {
            const hay = item.searchStr || `${item.group} ${item.title} ${item.hint}`.toLowerCase();
            return hay.includes(q);
          })
          .slice(0, 14)
      : [...actions.slice(0, 6), ...chapters.slice(0, 4), ...projectItems.slice(0, 4)];

    selectedIdx = Math.min(selectedIdx, Math.max(0, filtered.length - 1));

    if (!filtered.length) {
      resultsEl.innerHTML = `<div class="cmd-empty">No matching project or command for "<code>${escapeHtml(q)}</code>"</div>`;
      return;
    }

    resultsEl.innerHTML = filtered
      .map(
        (item, idx) => `
      <button type="button" class="cmd-item ${idx === selectedIdx ? 'is-selected' : ''}" data-cmd-idx="${idx}">
        <span class="cmd-group">${escapeHtml(item.group)}</span>
        <span class="cmd-main">
          <strong>${escapeHtml(item.title)}</strong>
          <em>${escapeHtml(item.hint)}</em>
        </span>
        <span class="cmd-enter">&#x21B5;</span>
      </button>`
      )
      .join('');
  }

  function openPalette() {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    input.value = '';
    selectedIdx = 0;
    renderList('');
    setTimeout(() => input.focus(), 20);
    if (window.__playLusionImpulseTone) window.__playLusionImpulseTone();
  }

  function closePalette() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function executeSelected() {
    const item = filtered[selectedIdx];
    if (!item) return;
    closePalette();
    item.run();
  }

  openBtn?.addEventListener('click', openPalette);
  closeBtn?.addEventListener('click', closePalette);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closePalette();
    const row = e.target.closest('[data-cmd-idx]');
    if (row) {
      selectedIdx = parseInt(row.dataset.cmdIdx, 10) || 0;
      executeSelected();
    }
  });

  input.addEventListener('input', () => {
    selectedIdx = 0;
    renderList(input.value);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length) {
        selectedIdx = (selectedIdx + 1) % filtered.length;
        renderList(input.value);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length) {
        selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
        renderList(input.value);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeSelected();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closePalette();
    }
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal.classList.contains('open')) closePalette();
      else openPalette();
    } else if (
      e.key === '/' &&
      !modal.classList.contains('open') &&
      !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) &&
      !document.activeElement?.isContentEditable
    ) {
      e.preventDefault();
      openPalette();
    } else if (e.key === 'Escape' && modal.classList.contains('open')) {
      closePalette();
    }
  });
}

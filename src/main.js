import './styles/style.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { PORTFOLIO_DATA, CV_DATA, PROJECT_CATEGORIES } from './data/portfolioData.js';
import { CATEGORY_ICONS, getTechIcon } from './data/techIcons.js';
import { initCircuit3DBackground } from './viewers/circuit3DBg.js';
import { initCard3DViewers } from './viewers/card3DViewers.js';
import { initLusionAudio } from './audio/lusionAudio.js';
import { initLusionPhysicsPlayground } from './viewers/lusionPhysicsPlayground.js';
import { initLusionFluidTrail } from './viewers/lusionFluidTrail.js';
import { initLusionCrossTunnel } from './viewers/lusionCrossTunnel.js';
import { runElectricPreloader } from './viewers/elecPreloader.js';
import { initCommandPalette } from './viewers/cmdPalette.js';
import { initElectricWorkbench } from './viewers/elecWorkbench.js';

/* ═══════════════════════════════════════════
   DEVICE DETECTION
   ═══════════════════════════════════════════ */
(function detectDevice() {
  const html = document.documentElement;
  function compute() {
    const w = window.innerWidth;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    const hover = window.matchMedia('(hover: hover)').matches;
    let device;
    if (w < 640) device = 'phone';
    else if (w < 1024) device = 'tablet';
    else if (w < 1440) device = 'desktop';
    else device = 'xl-desktop';
    html.setAttribute('data-device', device);
    html.setAttribute('data-input', touch ? 'touch' : 'pointer');
    html.setAttribute('data-hover', hover ? 'yes' : 'no');
    window.__device = { device, touch, hover, w };
  }
  compute();
  let t;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(compute, 150);
  });
  window.addEventListener('orientationchange', compute);
})();

/* ═══════════════════════════════════════════
   LIGHTBOX MODAL
   ═══════════════════════════════════════════ */
function initLightbox() {
  const lb = document.getElementById('lightbox');
  const lbContent = document.getElementById('lightboxContent');
  const lbClose = document.getElementById('lightboxClose');
  const lbPrev = document.getElementById('lightboxPrev');
  const lbNext = document.getElementById('lightboxNext');
  const lbFs = document.getElementById('lightboxFullscreen');
  const lbCounter = document.getElementById('lightboxCounter');
  if (!lb || !lbContent) return;

  let currentList = [];
  let currentIdx = 0;
  const isVideo = (u) => typeof u === 'string' && /\.(mp4|webm|mov|m4v)($|\?)/i.test(u);
  const isYouTube = (u) => typeof u === 'string' && (u.includes('youtube.com/watch') || u.includes('youtu.be/'));
  const getYTId = (u) => {
    const m = u.match(/[?&]v=([^&]+)/) || u.match(/youtu\.be\/([^?]+)/);
    return m ? m[1] : '';
  };

  function render() {
    const u = currentList[currentIdx];
    lbContent.innerHTML = '';
    let el;
    if (isYouTube(u)) {
      if (window.location.protocol === 'file:') {
        window.open(u, '_blank');
        close();
        return;
      }
      el = document.createElement('iframe');
      el.src = `https://www.youtube-nocookie.com/embed/${getYTId(u)}?autoplay=1&rel=0`;
      el.setAttribute('allow', 'autoplay; encrypted-media; fullscreen');
      el.setAttribute('allowfullscreen', '');
      el.style.cssText = 'width:90vw;max-width:960px;aspect-ratio:16/9;border:none;border-radius:8px';
    } else if (isVideo(u)) {
      el = document.createElement('video');
      el.src = u;
      el.controls = true;
      el.autoplay = true;
      el.loop = true;
      el.playsInline = true;
    } else {
      el = document.createElement('img');
      el.src = u;
      el.alt = '';
    }
    lbContent.appendChild(el);
    lbCounter.textContent = `${currentIdx + 1} / ${currentList.length}`;
    const multi = currentList.length > 1;
    lbPrev.style.display = multi ? '' : 'none';
    lbNext.style.display = multi ? '' : 'none';
  }

  function open(list, idx) {
    currentList = list;
    currentIdx = idx || 0;
    lb.classList.add('open');
    render();
    document.body.style.overflow = 'hidden';
  }

  function close() {
    lb.classList.remove('open');
    lbContent.innerHTML = '';
    document.body.style.overflow = '';
  }

  lbClose.addEventListener('click', close);
  lb.addEventListener('click', (e) => {
    if (e.target === lb) close();
  });
  lbPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    currentIdx = (currentIdx - 1 + currentList.length) % currentList.length;
    render();
  });
  lbNext.addEventListener('click', (e) => {
    e.stopPropagation();
    currentIdx = (currentIdx + 1) % currentList.length;
    render();
  });
  lbFs.addEventListener('click', () => {
    const el = lbContent.firstChild;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
      return;
    }
    if (el.requestFullscreen) el.requestFullscreen();
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else if (el.msRequestFullscreen) el.msRequestFullscreen();
  });
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft' && currentList.length > 1) lbPrev.click();
    if (e.key === 'ArrowRight' && currentList.length > 1) lbNext.click();
    if (e.key === 'f' || e.key === 'F') lbFs.click();
  });

  window.__lightbox = { open, close };
}

/* ═══════════════════════════════════════════
   RENDER FUNCTIONS
   ═══════════════════════════════════════════ */
function renderProjects() {
  const grid = document.getElementById('projectsGrid');
  if (!grid) return;

  const isCTA = (u) => typeof u === 'string' && u.startsWith('__3D_MODEL_CTA');

  grid.innerHTML = PORTFOLIO_DATA.projects
    .map((p) => {
      const realImages = (p.images || []).filter((u) => typeof u === 'string' && !isCTA(u));
      const catAttr = (p.categories || []).join(' ');
      const coverTitle = p.title || '';
      const hasVideo = Boolean(p.video || (p.videos && p.videos.length));
      const hasGif = Boolean(p.gif || (p.gifs && p.gifs.length));
      const demoHint = hasVideo && hasGif ? 'VIDEO + GIF' : hasVideo ? 'VIDEO' : hasGif ? 'GIF DEMO' : '';
      const cornerBadgeText = [p.badge, demoHint].filter(Boolean).join(' · ');

      const coverSrc = p.thumbnail || realImages[0];
      const hoverVidHtml = p.video
        ? `<video class="pg-hover-video" data-hover-src="${p.video}" muted loop playsinline preload="none" aria-hidden="true"></video>`
        : '';
      const mediaInner = coverSrc
        ? `<img class="pg-project-img" src="${coverSrc}" alt="${coverTitle}" loading="lazy">${hoverVidHtml}`
        : `<div class="pg-blueprint-cover">${getTechIcon(p.coverIcon || 'ESP32', 64)}<span class="pg-blueprint-tag">${demoHint ? `&#x25B6; ${demoHint}` : (p.coverCode || 'EMBEDDED')}</span></div>${hoverVidHtml}`;

      const viewerId = p.viewerId || (p.id === 'nedbot-robotics' ? 'robot3d' : p.id === 'esp32-embedded-pcb' ? 'pcb3dCard' : 'ind3d');

      const visualBlock = p.has3DViewer
        ? `<div class="pg-project-media" id="${viewerId}Gallery">${mediaInner}</div>
           <div class="robot-3d-viewer" id="${viewerId}-wrap" style="position:absolute;inset:0;width:100%;height:100%;z-index:1;opacity:0;pointer-events:none;transition:opacity .4s">
             <canvas id="${viewerId}Canvas" style="width:100%;height:100%;display:block"></canvas>
             <div class="viewer-hint">Drag to rotate &bull; Scroll to zoom</div>
             <div class="viewer-loading" id="${viewerId}Loading">Loading 3D Model&hellip;</div>
           </div>
           <button type="button" class="pg-corner-3d viewer-3d-toggle" data-viewer="${viewerId}" id="${viewerId}Toggle">&#x25B6; 3D Model</button>`
        : `<div class="pg-project-media">${mediaInner}</div>`;

      const trigger3DBtn = p.has3DViewer
        ? `<button type="button" class="pg-overlay-btn ghost" data-launch-3d="${viewerId}">&#x25B6; 3D CAD</button>`
        : '';

      const primaryLink = p.links && p.links[0];
      const primaryLinkHtml = primaryLink
        ? `<a href="${primaryLink.url}" target="_blank" rel="noopener noreferrer" class="pg-overlay-btn ghost">&#x2197; ${primaryLink.label}</a>`
        : '';

      const searchBlob = `${p.title} ${p.subtitle || ''} ${p.id} ${p.badge || ''} ${(p.tags || []).join(' ')} ${(p.categories || []).join(' ')}`.toLowerCase().replace(/"/g, '&quot;');

      return `
        <article class="pg-work-item${p.featuredFlag ? '' : ' is-filtered-out'}" data-project-id="${p.id}" data-cats="${catAttr}" data-featured="${p.featuredFlag ? 'true' : 'false'}" data-search="${searchBlob}">
          <div class="pg-project-box">
            ${visualBlock}
            <span class="pg-corner-badge">${cornerBadgeText}</span>
            <div class="pg-overlay">
              <div class="pg-overlay-row">
                <button type="button" class="pg-overlay-btn" data-open-project="${p.id}">Inspect</button>
                ${trigger3DBtn}
                ${primaryLinkHtml}
              </div>
            </div>
          </div>
          <div class="lusion-card-footer">
            <div class="lusion-card-titles">
              <h3 class="pg-project-title" data-editable="project-title-${p.id}">${coverTitle}</h3>
              <p class="pg-project-meta">${p.subtitle || ''}</p>
            </div>
            <span class="lusion-card-arrow" aria-hidden="true"><span>&#x2192;</span></span>
          </div>
        </article>`;
    })
    .join('');

  if (!grid.dataset.boundEvents) {
    grid.dataset.boundEvents = 'true';
    grid.addEventListener('click', (e) => {
      const inspectBtn = e.target.closest('[data-open-project]');
      if (inspectBtn) {
        e.stopPropagation();
        if (window.__openProjectModal) window.__openProjectModal(inspectBtn.dataset.openProject);
        return;
      }

      const launch3DBtn = e.target.closest('[data-launch-3d]');
      if (launch3DBtn) {
        e.stopPropagation();
        const vid = launch3DBtn.dataset.launch3d;
        document.querySelector(`.viewer-3d-toggle[data-viewer="${vid}"]`)?.click();
        return;
      }

      const toggle3DBtn = e.target.closest('.viewer-3d-toggle');
      if (toggle3DBtn) {
        const vid = toggle3DBtn.dataset.viewer;
        const box = toggle3DBtn.closest('.pg-project-box');
        const wrap = document.getElementById(`${vid}-wrap`);
        if (box && wrap) {
          box.classList.toggle('is-3d-active', wrap.style.zIndex === '3');
        }
        return;
      }

      if (e.target.closest('.robot-3d-viewer') || e.target.closest('a, button')) return;
      const item = e.target.closest('.pg-work-item');
      const box = e.target.closest('.pg-project-box');
      if (item && box && !box.classList.contains('is-3d-active') && window.__openProjectModal) {
        window.__openProjectModal(item.dataset.projectId);
      }
    });

    // Live hover video preview streaming inside project showcase cards
    grid.addEventListener('pointerover', (e) => {
      const box = e.target.closest('.pg-project-box');
      if (!box || box.classList.contains('is-3d-active')) return;
      const vid = box.querySelector('.pg-hover-video');
      if (!vid || vid.dataset.playing === '1') return;
      if (!vid.src && vid.dataset.hoverSrc) vid.src = vid.dataset.hoverSrc;
      vid.dataset.playing = '1';
      vid.classList.add('is-active');
      vid.play().catch(() => {});
    });

    grid.addEventListener('pointerout', (e) => {
      const box = e.target.closest('.pg-project-box');
      if (!box || (e.relatedTarget && box.contains(e.relatedTarget))) return;
      box.style.transform = '';
      const vid = box.querySelector('.pg-hover-video');
      if (!vid) return;
      vid.dataset.playing = '0';
      vid.classList.remove('is-active');
      vid.pause();
    });

    if (window.matchMedia('(hover: hover)').matches) {
      grid.addEventListener(
        'pointermove',
        (e) => {
          const box = e.target.closest('.pg-project-box');
          if (!box || box.classList.contains('is-3d-active')) {
            if (box) box.style.transform = '';
            return;
          }
          const rect = box.getBoundingClientRect();
          const rx = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * -6.5;
          const ry = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 6.5;
          box.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        },
        { passive: true }
      );
    }
  }

  if (window.__refreshProjectFilter) window.__refreshProjectFilter();
}

function initProjectFilters() {
  const filtersEl = document.getElementById('projectFilters');
  const expandWrap = document.getElementById('projectsExpandWrap');
  const toggleBtn = document.getElementById('toggleAllProjectsBtn');
  if (!filtersEl) return;

  const searchInput = document.getElementById('projectSearchInput');
  const searchClear = document.getElementById('projectSearchClear');
  let activeCat = 'all';
  let showAllInAllCat = false;
  let searchQuery = '';

  const renderFilterPills = () => {
    filtersEl.innerHTML = PROJECT_CATEGORIES.map((cat) => {
      const count =
        cat.id === 'all'
          ? PORTFOLIO_DATA.projects.length
          : PORTFOLIO_DATA.projects.filter((p) => (p.categories || []).includes(cat.id)).length;
      const iconSvg = CATEGORY_ICONS[cat.iconKey] || CATEGORY_ICONS.pcb;
      const active = cat.id === activeCat;
      return `
        <button type="button" class="filter-pill ${active ? 'active' : ''}" data-filter="${cat.id}" role="tab" aria-selected="${active ? 'true' : 'false'}">
          ${iconSvg}
          <span>${cat.label}</span>
          <span class="filter-count">${count}</span>
        </button>`;
    }).join('');
  };

  function applyFilter() {
    filtersEl.querySelectorAll('.filter-pill').forEach((btn) => {
      const isMatch = btn.dataset.filter === activeCat;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    const q = searchQuery.trim().toLowerCase();
    if (searchClear) searchClear.hidden = !q;

    let visibleCount = 0;
    document.querySelectorAll('#projectsGrid .pg-work-item').forEach((card) => {
      const cats = (card.dataset.cats || '').split(/\s+/).filter(Boolean);
      const isFeatured = card.dataset.featured === 'true';
      const inCat = activeCat === 'all' ? (q ? true : showAllInAllCat || isFeatured) : cats.includes(activeCat);
      const inSearch = !q || (card.dataset.search || '').includes(q);
      const show = inCat && inSearch;
      card.classList.toggle('is-filtered-out', !show);
      if (show) {
        visibleCount += 1;
        card.style.opacity = '1';
        card.style.transform = 'none';
      }
    });

    if (expandWrap && toggleBtn) {
      expandWrap.style.display = activeCat === 'all' && !q ? '' : 'none';
      toggleBtn.textContent = showAllInAllCat
        ? `Show Featured (${PORTFOLIO_DATA.projects.filter((p) => p.featuredFlag).length})`
        : `Show All Projects (${PORTFOLIO_DATA.projects.length})`;
    }

    if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    return visibleCount;
  }

  window.__filterProjectsByKeyword = (keyword) => {
    activeCat = 'all';
    searchQuery = String(keyword || '').trim();
    if (searchInput) searchInput.value = searchQuery;
    return applyFilter();
  };

  window.__refreshProjectFilter = () => {
    renderFilterPills();
    applyFilter();
  };

  renderFilterPills();
  applyFilter();

  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value;
    applyFilter();
  });

  searchClear?.addEventListener('click', () => {
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    applyFilter();
    searchInput?.focus();
  });

  filtersEl.addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    activeCat = pill.dataset.filter || 'all';
    applyFilter();
  });

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      showAllInAllCat = !showAllInAllCat;
      applyFilter();
    });
  }
}

function initProjectModal() {
  const modal = document.getElementById('projectModal');
  const pmCategory = document.getElementById('pmCategory');
  const pmMediaBadge = document.getElementById('pmMediaBadge');
  const pmCloseBtn = document.getElementById('pmCloseBtn');
  const pmTitle = document.getElementById('pmTitle');
  const pmSubtitle = document.getElementById('pmSubtitle');
  const pmMediaWrap = document.getElementById('pmMediaWrap');
  const pmThumbs = document.getElementById('pmThumbs');
  const pmMediaStatus = document.getElementById('pmMediaStatus');
  const pmLocalMediaInput = document.getElementById('pmLocalMediaInput');
  const pmDesc = document.getElementById('pmDesc');
  const pmTags = document.getElementById('pmTags');
  const pmLinks = document.getElementById('pmLinks');
  if (!modal || !pmTitle || !pmMediaWrap) return;

  const isCTA = (u) => typeof u === 'string' && u.startsWith('__3D_MODEL_CTA');
  const isVideoUrl = (u) => typeof u === 'string' && /\.(mp4|webm|mov|m4v)($|\?)/i.test(u);
  const isGifUrl = (u) => typeof u === 'string' && /\.gif($|\?)/i.test(u);
  const isYouTubeUrl = (u) =>
    typeof u === 'string' && (u.startsWith('yt:') || u.includes('youtube.com/watch') || u.includes('youtu.be/'));
  const toYouTubeEmbed = (u) => {
    if (u.startsWith('yt:')) {
      return `https://www.youtube-nocookie.com/embed/${u.split(':')[1]}?autoplay=1&rel=0`;
    }
    const m = u.match(/[?&]v=([^&]+)/) || u.match(/youtu\.be\/([^?]+)/);
    return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0` : u;
  };

  let currentProject = null;
  let mediaItems = [];
  let activeIdx = 0;
  const localPreviewMap = new Map();

  const buildMediaList = (p) => {
    const items = [];
    const seen = new Set();
    const pushItem = (kind, src, label, isLocal = false) => {
      if (!src || seen.has(src)) return;
      seen.add(src);
      items.push({ kind, src, label, isLocal });
    };

    (localPreviewMap.get(p.id) || []).forEach((m) => pushItem(m.kind, m.src, m.label, true));

    const videoInputs = [p.video, ...(p.videos || [])].filter(Boolean);
    videoInputs.forEach((u, idx) => {
      if (isYouTubeUrl(u)) pushItem('youtube', toYouTubeEmbed(u), idx === 0 ? 'VIDEO' : `VIDEO ${idx + 1}`);
      else pushItem('video', u, idx === 0 ? 'VIDEO' : `VIDEO ${idx + 1}`);
    });

    const gifInputs = [p.gif, ...(p.gifs || [])].filter(Boolean);
    gifInputs.forEach((u, idx) => pushItem('gif', u, idx === 0 ? 'GIF' : `GIF ${idx + 1}`));

    (p.images || []).forEach((u) => {
      if (typeof u !== 'string' || isCTA(u)) return;
      if (isYouTubeUrl(u)) pushItem('youtube', toYouTubeEmbed(u), 'VIDEO');
      else if (isVideoUrl(u)) pushItem('video', u, 'VIDEO');
      else if (isGifUrl(u)) pushItem('gif', u, 'GIF');
      else pushItem('image', u, 'PHOTO');
    });

    return items;
  };

  const closeModal = () => {
    const v = pmMediaWrap.querySelector('video');
    if (v) {
      try {
        v.pause();
      } catch { }
    }
    pmMediaWrap.innerHTML = '';
    modal.classList.remove('open');
    document.body.style.overflow = '';
  };

  const renderMainMedia = (proj) => {
    const item = mediaItems[activeIdx];

    if (!item) {
      pmMediaWrap.innerHTML = `
        <div class="pm-pending-stage">
          ${getTechIcon(proj.coverIcon || 'ESP32', 70)}
          <div class="pm-pending-title">Demo Video / GIF Pending</div>
          <div class="pm-pending-sub">No video or animated GIF has been attached for <strong>${proj.title}</strong> yet. You can preview a local <code>.mp4</code> / <code>.gif</code> file here right away or add it later.</div>
          <button type="button" class="pm-local-btn" data-pick-local-media>&#x25B6; Preview Local Video / GIF</button>
        </div>`;
      pmMediaWrap.title = '';
      pmMediaWrap.style.cursor = 'default';
      pmMediaWrap.onclick = (e) => {
        if (e.target.closest('[data-pick-local-media]')) pmLocalMediaInput?.click();
      };
      return;
    }

    if (item.kind === 'video') {
      pmMediaWrap.innerHTML = `
        <video controls autoplay muted loop playsinline src="${item.src}"></video>
        <span class="pm-media-overlay-tag">&#x25B6; ${item.isLocal ? 'LOCAL PREVIEW VIDEO' : `${item.label || 'PROJECT VIDEO DEMO'} DEMO`}</span>`;
      pmMediaWrap.title = '';
      pmMediaWrap.style.cursor = 'default';
      pmMediaWrap.onclick = null;
    } else if (item.kind === 'youtube') {
      pmMediaWrap.innerHTML = `<iframe src="${item.src}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen title="${proj.title} video demo"></iframe>`;
      pmMediaWrap.title = '';
      pmMediaWrap.style.cursor = 'default';
      pmMediaWrap.onclick = null;
    } else if (item.kind === 'gif') {
      pmMediaWrap.innerHTML = `
        <img class="pm-gif" src="${item.src}" alt="${proj.title} live GIF demo">
        <span class="pm-media-overlay-tag">&#x25B6; ${item.isLocal ? 'LOCAL PREVIEW GIF' : 'ANIMATED GIF DEMO'}</span>`;
      pmMediaWrap.title = 'Click to view fullscreen';
      pmMediaWrap.style.cursor = 'pointer';
      pmMediaWrap.onclick = () => {
        const visualUrls = mediaItems.filter((m) => m.kind === 'gif' || m.kind === 'image').map((m) => m.src);
        const startAt = Math.max(0, visualUrls.indexOf(item.src));
        if (visualUrls.length && window.__lightbox) window.__lightbox.open(visualUrls, startAt);
      };
    } else {
      pmMediaWrap.innerHTML = `
        <img class="pm-photo" src="${item.src}" alt="${proj.title}">
        <span class="pm-media-overlay-tag">HARDWARE / SYSTEM PHOTO</span>`;
      pmMediaWrap.title = 'Click to view fullscreen';
      pmMediaWrap.style.cursor = 'pointer';
      pmMediaWrap.onclick = () => {
        const visualUrls = mediaItems.filter((m) => m.kind === 'gif' || m.kind === 'image').map((m) => m.src);
        const startAt = Math.max(0, visualUrls.indexOf(item.src));
        if (visualUrls.length && window.__lightbox) window.__lightbox.open(visualUrls, startAt);
      };
    }
  };

  const renderThumbsAndStatus = (proj) => {
    const hasVideo = mediaItems.some((m) => m.kind === 'video' || m.kind === 'youtube');
    const hasGif = mediaItems.some((m) => m.kind === 'gif');

    if (pmMediaBadge) {
      pmMediaBadge.className = 'pm-media-badge';
      if (hasVideo) {
        pmMediaBadge.classList.add('is-video');
        pmMediaBadge.textContent = '▶ Video Demo';
      } else if (hasGif) {
        pmMediaBadge.classList.add('is-gif');
        pmMediaBadge.textContent = '▶ Animated GIF Demo';
      } else {
        pmMediaBadge.classList.add('is-pending');
        pmMediaBadge.textContent = '◌ Video / GIF Pending';
      }
    }

    if (pmThumbs) {
      if (mediaItems.length > 1) {
        pmThumbs.innerHTML = mediaItems
          .map((m, idx) => {
            const activeCls = idx === activeIdx ? 'active' : '';
            if (m.kind === 'video' || m.kind === 'youtube') {
              return `<button type="button" class="pm-thumb ${activeCls}" data-thumb-idx="${idx}" aria-label="Watch ${m.label || `video ${idx + 1}`}"><span class="pm-thumb-pill">&#x25B6; ${m.label || 'VIDEO'}</span></button>`;
            }
            return `<button type="button" class="pm-thumb ${activeCls}" data-thumb-idx="${idx}" aria-label="View ${m.label}"><img src="${m.src}" alt="${proj.title} ${idx + 1}">${m.kind === 'gif' ? '<span class="pm-thumb-corner">GIF</span>' : ''}</button>`;
          })
          .join('');
        pmThumbs.onclick = (e) => {
          const btn = e.target.closest('.pm-thumb');
          if (!btn) return;
          activeIdx = parseInt(btn.dataset.thumbIdx, 10) || 0;
          pmThumbs.querySelectorAll('.pm-thumb').forEach((t, idx) => t.classList.toggle('active', idx === activeIdx));
          renderMainMedia(proj);
        };
      } else {
        pmThumbs.innerHTML = '';
        pmThumbs.onclick = null;
      }
    }

    if (pmMediaStatus) {
      const statusMsg = hasVideo
        ? 'Showing project video demo & accompanying visuals.'
        : hasGif
          ? 'Showing live animated GIF representation from project repository.'
          : mediaItems.length > 0
            ? 'Showing hardware screenshots / schematics — video or GIF demo pending.'
            : 'Demo video / GIF slot ready — upload later or preview locally below.';
      pmMediaStatus.innerHTML = `
        <span>${statusMsg}</span>
        <button type="button" class="pm-local-btn" id="pmLocalPreviewBtn">&#x25B6; Preview Local Video / GIF</button>`;
      document.getElementById('pmLocalPreviewBtn')?.addEventListener('click', () => {
        pmLocalMediaInput?.click();
      });
    }
  };

  const openModal = (projectId) => {
    const p = PORTFOLIO_DATA.projects.find((item) => item.id === projectId);
    if (!p) return;

    currentProject = p;
    mediaItems = buildMediaList(p);
    activeIdx = 0;

    if (pmCategory) pmCategory.textContent = p.badge || (p.categories || []).join(' · ').toUpperCase();
    pmTitle.textContent = p.title || '';
    if (pmSubtitle) pmSubtitle.textContent = p.subtitle || '';

    renderMainMedia(p);
    renderThumbsAndStatus(p);

    if (pmDesc) pmDesc.innerHTML = p.desc || p.subtitle || '';
    if (pmTags) {
      pmTags.innerHTML = (p.tags || [])
        .map((t) => `<span class="tech-chip">${getTechIcon(t, 15)}<span>${t}</span></span>`)
        .join('');
    }

    if (pmLinks) {
      const viewerId = p.viewerId || (p.id === 'nedbot-robotics' ? 'robot3d' : p.id === 'esp32-embedded-pcb' ? 'pcb3dCard' : 'ind3d');
      const cadBtn = p.has3DViewer
        ? `<button type="button" class="project-link" data-modal-3d="${viewerId}" data-target-proj="${p.id}">&#x25B6; Launch Interactive 3D CAD</button>`
        : '';
      const repoLinks = (p.links || [])
        .map((l) => `<a href="${l.url}" target="_blank" rel="noopener noreferrer" class="project-link">&#x2197; ${l.label}</a>`)
        .join('');
      pmLinks.innerHTML = `${cadBtn}${repoLinks}`;

      pmLinks.querySelector('[data-modal-3d]')?.addEventListener('click', (e) => {
        const vid = e.currentTarget.dataset.modal3d;
        const pid = e.currentTarget.dataset.targetProj;
        closeModal();
        const card = document.querySelector(`#projectsGrid .pg-work-item[data-project-id="${pid}"]`);
        const toggle = document.querySelector(`.viewer-3d-toggle[data-viewer="${vid}"]`);
        const wrap = document.getElementById(`${vid}-wrap`);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (toggle && wrap && wrap.style.zIndex !== '3') {
          setTimeout(() => toggle.click(), 320);
        }
      });
    }

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  if (pmLocalMediaInput && !pmLocalMediaInput.dataset.boundLocal) {
    pmLocalMediaInput.dataset.boundLocal = 'true';
    pmLocalMediaInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file || !currentProject) return;
      const url = URL.createObjectURL(file);
      const isVid = file.type.startsWith('video/') || isVideoUrl(file.name);
      const isGif = file.type === 'image/gif' || isGifUrl(file.name);
      const kind = isVid ? 'video' : isGif ? 'gif' : 'image';
      const list = localPreviewMap.get(currentProject.id) || [];
      list.unshift({
        kind,
        src: url,
        label: isVid ? 'LOCAL VIDEO' : isGif ? 'LOCAL GIF' : 'LOCAL IMG',
      });
      localPreviewMap.set(currentProject.id, list);
      mediaItems = buildMediaList(currentProject);
      activeIdx = 0;
      renderMainMedia(currentProject);
      renderThumbsAndStatus(currentProject);
      e.target.value = '';
    });
  }

  window.__openProjectModal = openModal;

  const stepModalProject = (delta) => {
    if (!currentProject || !PORTFOLIO_DATA.projects.length) return;
    const idx = PORTFOLIO_DATA.projects.findIndex((x) => x.id === currentProject.id);
    if (idx < 0) return;
    const nextIdx = (idx + delta + PORTFOLIO_DATA.projects.length) % PORTFOLIO_DATA.projects.length;
    openModal(PORTFOLIO_DATA.projects[nextIdx].id);
  };

  document.getElementById('pmPrevBtn')?.addEventListener('click', () => stepModalProject(-1));
  document.getElementById('pmNextBtn')?.addEventListener('click', () => stepModalProject(1));

  pmCloseBtn?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('open')) return;
    if (document.getElementById('lightbox')?.classList.contains('open')) return;
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'ArrowLeft') stepModalProject(-1);
    else if (e.key === 'ArrowRight') stepModalProject(1);
  });
}

function renderSkills() {
  const track = document.getElementById('skillsTrack');
  const expandedGrid = document.getElementById('skillsExpandedGrid');
  const toggleBtn = document.getElementById('toggleSkillsGridBtn');
  if (!track) return;

  const tilesHtml = PORTFOLIO_DATA.skills
    .map(
      (s) => `
    <div class="pg-skill-tile" data-skill="${s.name}" role="button" tabindex="0" title="Click to filter projects built with ${s.name}">
      ${getTechIcon(s.name, 74)}
      <div class="pg-skill-label">${s.name}</div>
      <div class="pg-skill-cat">${s.category}</div>
    </div>`
    )
    .join('');

  track.innerHTML = tilesHtml + tilesHtml;
  if (expandedGrid) expandedGrid.innerHTML = tilesHtml;
  if (toggleBtn && expandedGrid) {
    const isGrid = !expandedGrid.classList.contains('is-filtered-out');
    toggleBtn.textContent = isGrid ? 'Back to Carousel' : `Show All Grid (${PORTFOLIO_DATA.skills.length})`;
  }
}

function initSkillsControls() {
  const track = document.getElementById('skillsTrack');
  const wrap = document.getElementById('skillsCarouselWrap');
  const expandedGrid = document.getElementById('skillsExpandedGrid');
  const prevBtn = document.getElementById('skillsPrev');
  const nextBtn = document.getElementById('skillsNext');
  const toggleBtn = document.getElementById('toggleSkillsGridBtn');
  if (!track) return;

  let manualOffset = 0;
  let resumeTimer = null;
  const nudge = (dir) => {
    const currentMatrix = window.getComputedStyle(track).transform;
    if (track.style.animation !== 'none') {
      let currentX = 0;
      if (currentMatrix && currentMatrix !== 'none') {
        const parts = currentMatrix.match(/matrix.*\((.+)\)/);
        if (parts) {
          const vals = parts[1].split(',').map((v) => parseFloat(v.trim()));
          currentX = vals.length === 16 ? vals[12] : vals[4] || 0;
        }
      }
      manualOffset = currentX;
      track.style.animation = 'none';
      track.style.transform = `translateX(${currentX}px)`;
      void track.offsetWidth;
      track.style.transition = 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)';
    }

    const halfWidth = track.scrollWidth / 2 || 2000;
    manualOffset += dir * 320;
    if (manualOffset > 0) manualOffset -= halfWidth;
    if (manualOffset < -halfWidth) manualOffset += halfWidth;
    track.style.transform = `translateX(${manualOffset}px)`;

    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      track.style.transition = '';
      track.style.transform = '';
      track.style.animation = '';
    }, 4000);
  };

  prevBtn?.addEventListener('click', () => nudge(1));
  nextBtn?.addEventListener('click', () => nudge(-1));

  if (toggleBtn && wrap && expandedGrid) {
    toggleBtn.addEventListener('click', () => {
      const showGrid = expandedGrid.classList.contains('is-filtered-out');
      expandedGrid.classList.toggle('is-filtered-out', !showGrid);
      wrap.classList.toggle('is-filtered-out', showGrid);
      if (prevBtn) prevBtn.style.display = showGrid ? 'none' : '';
      if (nextBtn) nextBtn.style.display = showGrid ? 'none' : '';
      toggleBtn.textContent = showGrid ? 'Back to Carousel' : `Show All Grid (${PORTFOLIO_DATA.skills.length})`;
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    });
  }

  // Clicking any skill tile filters matching builds & jumps smoothly to #projects
  const skillAliasMap = {
    STM32CubeMX: 'STM32',
    'Arduino IDE': 'Arduino',
    'PID Control': 'PID',
    'Motor Control': 'Motor',
    'PCB Design': 'PCB',
    'Circuit Design': 'PCB',
    'FPGA Development': 'FPGA',
    'Sensors & Actuators': 'Sensors',
    Soldering: 'PCB',
    SolidWorks: 'SolidWorks',
    'Face Recognition': 'Face',
  };
  const onSkillActivate = (tile) => {
    const raw = tile?.dataset.skill;
    if (!raw || !window.__filterProjectsByKeyword) return;
    const kw = skillAliasMap[raw] || raw;
    let count = window.__filterProjectsByKeyword(kw);
    if (count === 0 && raw.includes(' ')) {
      count = window.__filterProjectsByKeyword(raw.split(' ')[0]);
    }
    const projectsSec = document.getElementById('projects');
    if (projectsSec) {
      if (window.__lenis) window.__lenis.scrollTo(projectsSec, { offset: -20, duration: 1.15 });
      else projectsSec.scrollIntoView({ behavior: 'smooth' });
    }
    window.__showToast?.(
      count > 0 ? `FOUND ${count} PROJECT${count > 1 ? 'S' : ''} USING ${raw.toUpperCase()}` : `NO DIRECT MATCH FOR "${raw}" — SHOWING ALL`
    );
    if (count === 0) window.__filterProjectsByKeyword('');
    window.__playLusionImpulseTone?.();
  };

  for (const host of [wrap, expandedGrid]) {
    host?.addEventListener('click', (e) => {
      const tile = e.target.closest('.pg-skill-tile[data-skill]');
      if (tile) onSkillActivate(tile);
    });
    host?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tile = e.target.closest('.pg-skill-tile[data-skill]');
        if (tile) {
          e.preventDefault();
          onSkillActivate(tile);
        }
      }
    });
  }
}

function renderJourneyPortal() {
  const stagesEl = document.getElementById('tunnelJourneyStages');
  const stepsEl = document.getElementById('tunnelJourneySteps');
  if (!stagesEl) return;
  const items = PORTFOLIO_DATA.timeline.filter((t) => t.isArc).slice().sort((a, b) => a.arcStep - b.arcStep);
  const total = items.length;
  stagesEl.innerHTML = items.map((t, i) => {
    const yearStart = (String(t.year).match(/\d{4}/) || [''])[0];
    return `<article class="tunnel-stage-card${i === 0 ? ' is-active' : ''}" data-stage="${i}" data-year="${yearStart}">
      <div class="tunnel-stage-num">STEP ${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')} &bull; ${t.stage || ''}</div>
      <div class="tunnel-stage-year">${t.year}</div>
      <h3>${t.role}</h3>
      <div class="tunnel-stage-company">${t.company}</div>
      <p>${t.short || ''}</p>
      ${t.highlights ? `<div class="tunnel-stage-tags">${t.highlights.slice(0, 4).map((h) => `<span>${h}</span>`).join('')}</div>` : ''}
    </article>`;
  }).join('');
  if (stepsEl) {
    stepsEl.innerHTML = items.map((t, i) => `<div class="tunnel-journey-step${i === 0 ? ' is-active' : ''}" data-step="${i}"><i>${i + 1}</i><span>${t.stage || ''}</span></div>`).join('<div class="tunnel-journey-line"></div>');
  }
  const ghost = document.getElementById('tunnelGhostYear');
  const first = stagesEl.querySelector('.tunnel-stage-card');
  if (ghost && first) ghost.textContent = first.dataset.year || '';
}

function renderCerts() {
  const grid = document.getElementById('certsGrid');
  if (!grid) return;
  grid.innerHTML = PORTFOLIO_DATA.certs
    .map(
      (c) => `
    <div class="cert-card">
      <div class="cert-name">${c.name}</div>
      <div class="cert-issuer">${c.issuer}</div>
    </div>`
    )
    .join('');
}

function renderCV() {
  const wrap = document.getElementById('cvDossierWrap');
  const modalBody = document.getElementById('cvSheetBody');
  const docSvg = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`;
  const printSvg = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`;

  const iconMail = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`;
  const iconPhone = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`;
  const iconGh = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12"/></svg>`;
  const iconLi = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`;

  const buildCvPaperHTML = () => `
    <div class="cv-paper">
      <header class="cvp-header">
        <h1 class="cvp-name">${CV_DATA.fullName}</h1>
        <div class="cvp-headline">${CV_DATA.headline}</div>
        <div class="cvp-contacts">
          <a href="mailto:${CV_DATA.email}" class="cvp-contact-item">${iconMail}<span>${CV_DATA.email}</span></a>
          <span class="cvp-sep">|</span>
          <a href="tel:${CV_DATA.phone.replace(/\s+/g, '')}" class="cvp-contact-item">${iconPhone}<span>${CV_DATA.phone}</span></a>
          <span class="cvp-sep">|</span>
          <a href="${CV_DATA.githubUrl}" target="_blank" rel="noopener noreferrer" class="cvp-contact-item">${iconGh}<span>${CV_DATA.githubHandle}</span></a>
          <span class="cvp-sep">|</span>
          <a href="${CV_DATA.linkedinUrl}" target="_blank" rel="noopener noreferrer" class="cvp-contact-item">${iconLi}<span>${CV_DATA.linkedinHandle}</span></a>
        </div>
      </header>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Summary</h2>
        <p class="cvp-body">${CV_DATA.summary}</p>
      </section>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Education</h2>
        ${CV_DATA.education
          .map(
            (ed) => `<div class="cvp-block">
              <div class="cvp-row"><strong>${ed.school}</strong><span>${ed.location}</span></div>
              <div class="cvp-row"><span>${ed.degree}</span><span>${ed.period}</span></div>
            </div>`
          )
          .join('')}
      </section>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Work Experience</h2>
        ${CV_DATA.workExperience
          .map(
            (w) => `<div class="cvp-block">
              <div class="cvp-row"><strong>${w.company}</strong><span>${w.location}</span></div>
              <div class="cvp-row"><strong>${w.role}</strong><span>${w.period}</span></div>
              <p class="cvp-body">${w.desc}</p>
            </div>`
          )
          .join('')}
      </section>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Internships</h2>
        ${CV_DATA.internships
          .map(
            (it) => `<div class="cvp-block">
              <div class="cvp-row"><strong>${it.company}</strong><strong>${it.type}</strong></div>
              <div class="cvp-row"><strong>${it.role}</strong><span>${it.period}</span></div>
              ${it.paragraphs ? it.paragraphs.map((p) => `<p class="cvp-body">${p}</p>`).join('') : `<p class="cvp-body">${it.desc}</p>`}
              ${it.stack ? `<p class="cvp-body"><strong>${it.stack}</strong></p>` : ''}
              ${it.link ? `<p class="cvp-body"><a href="${it.link}" target="_blank" rel="noopener noreferrer" class="cvp-link">${it.link}</a></p>` : ''}
            </div>`
          )
          .join('')}
      </section>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Projects</h2>
        ${(CV_DATA.cvProjects || [])
          .map(
            (pr) => `<div class="cvp-block">
              <div class="cvp-row"><strong>${pr.title}</strong><span>${pr.period}</span></div>
              <p class="cvp-body">${pr.desc}</p>
              ${pr.link ? `<p class="cvp-body"><a href="${pr.link}" target="_blank" rel="noopener noreferrer" class="cvp-link">${pr.link}</a></p>` : ''}
            </div>`
          )
          .join('')}
      </section>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Community Involvement</h2>
        ${CV_DATA.community
          .map(
            (cm) => `<div class="cvp-block cvp-compact">
              <div class="cvp-row"><strong>${cm.role}</strong><span>${cm.period}</span></div>
              <div class="cvp-subline"><strong>${cm.org}</strong></div>
            </div>`
          )
          .join('')}
      </section>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Technical Skills</h2>
        <div class="cvp-skills-list">
          ${(CV_DATA.technicalSkills || [])
            .map((ts) => `<p class="cvp-body cvp-skill-line"><strong>${ts.label}:</strong> ${ts.items}</p>`)
            .join('')}
        </div>
      </section>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Soft Skills</h2>
        <p class="cvp-body"><strong>${CV_DATA.softSkills.join(' , ')}</strong></p>
      </section>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Languages</h2>
        <div class="cvp-lang-grid">
          ${CV_DATA.languages
            .map(
              (l) => `<div class="cvp-lang-col">
                <strong>${l.name}</strong>
                <span>${l.level}</span>
              </div>`
            )
            .join('')}
        </div>
      </section>

      <section class="cvp-section">
        <h2 class="cvp-section-title">Achievements</h2>
        ${CV_DATA.achievements
          .map(
            (a) => `<div class="cvp-block cvp-compact">
              <div class="cvp-row"><strong>${a.title}</strong><span>${a.year}</span></div>
            </div>`
          )
          .join('')}
      </section>
    </div>`;

  if (wrap) {
    wrap.innerHTML = `
      <div class="cv-paper-toolbar">
        <div class="cv-paper-meta">Official Curriculum Vitae &mdash; PDF Format Replica</div>
        <div class="cv-banner-actions">
          <button type="button" class="cv-btn-outline" id="openCvModalBtn" style="display:inline-flex;align-items:center;gap:8px">${docSvg}<span>Full Screen View</span></button>
          <button type="button" class="cv-btn-outline" id="printCvBtn" style="display:inline-flex;align-items:center;gap:8px">${printSvg}<span>Print / Save PDF</span></button>
        </div>
      </div>
      ${buildCvPaperHTML()}`;
  }

  if (modalBody) {
    modalBody.innerHTML = buildCvPaperHTML();
  }

  const cvModal = document.getElementById('cvModal');
  const openModal = () => {
    if (!cvModal) return;
    cvModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  };
  const closeModal = () => {
    if (!cvModal) return;
    cvModal.classList.remove('open');
    document.body.style.overflow = '';
  };
  const printCv = () => {
    document.body.classList.add('printing-cv');
    window.print();
  };

  window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing-cv');
  });

  document.getElementById('heroCvBtn')?.addEventListener('click', openModal);
  document.getElementById('openCvModalBtn')?.addEventListener('click', openModal);
  document.getElementById('closeCvModalBtn')?.addEventListener('click', closeModal);
  document.getElementById('printCvBtn')?.addEventListener('click', printCv);
  document.getElementById('printCvModalBtn')?.addEventListener('click', printCv);
  cvModal?.addEventListener('click', (e) => {
    if (e.target === cvModal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && cvModal?.classList.contains('open')) closeModal();
  });
}

/* ═══════════════════════════════════════════
   MARQUEE CONTROLS & HERO AMBIENT EFFECTS
   ═══════════════════════════════════════════ */
function initMarqueeControls() {
  const track = document.getElementById('clientsMarquee');
  const prevBtn = document.getElementById('clientsPrev');
  const nextBtn = document.getElementById('clientsNext');
  if (!track || !prevBtn || !nextBtn) return;

  let manualOffset = 0;
  const step = 420;
  const nudge = (dir) => {
    track.classList.add('paused');
    manualOffset += dir * step;
    track.style.transform = `translateX(${manualOffset}px)`;
    clearTimeout(track._resumeTimer);
    track._resumeTimer = setTimeout(() => {
      track.classList.remove('paused');
      track.style.transform = '';
      manualOffset = 0;
    }, 4000);
  };
  prevBtn.addEventListener('click', () => nudge(1));
  nextBtn.addEventListener('click', () => nudge(-1));
}

function initParticlesAndCursor() {
  const particlesEl = document.getElementById('particles');
  if (particlesEl) {
    for (let i = 0; i < 20; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      const size = 1 + Math.random() * 3;
      const isLarge = Math.random() > 0.85;
      const actualSize = isLarge ? size * 2.0 : size;
      const color = isLarge
        ? `rgba(100,162,210,${0.18 + Math.random() * 0.14})`
        : `rgba(148,163,184,${0.10 + Math.random() * 0.14})`;
      p.style.cssText = `
        left:${Math.random() * 100}%;top:${Math.random() * 100}%;
        --duration:${8 + Math.random() * 14}s;
        --delay:${Math.random() * 8}s;
        --dx:${(Math.random() - 0.5) * 150}px;
        --dy:${(Math.random() - 0.5) * 150}px;
        width:${actualSize}px;height:${actualSize}px;
        background:${color};
      `;
      particlesEl.appendChild(p);
    }
  }

  const dot = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');
  const label = document.getElementById('cursorLabel');
  if (!dot || !ring) return;

  let mouseX = window.innerWidth * 0.5;
  let mouseY = window.innerHeight * 0.5;
  let ringX = mouseX;
  let ringY = mouseY;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = `${mouseX - 4}px`;
    dot.style.top = `${mouseY - 4}px`;

    const target = e.target;
    let nextLabel = '';
    if (target.closest('.pg-corner-3d')) nextLabel = '3D CAD';
    else if (target.closest('.lusion-physics-stage')) nextLabel = 'HELLO';
    else if (target.closest('.lusion-reel-stage')) nextLabel = 'INSPECT';
    else if (target.closest('.pg-project-box')) nextLabel = 'VIEW';

    if (nextLabel) {
      if (label && label.textContent !== nextLabel) label.textContent = nextLabel;
      ring.classList.add('has-label');
      ring.classList.remove('hovering');
    } else if (target.closest('a, button, .pg-skill-tile, .cv-card')) {
      ring.classList.remove('has-label');
      ring.classList.add('hovering');
    } else {
      ring.classList.remove('has-label', 'hovering');
    }
  });

  function animateCursor() {
    ringX += (mouseX - ringX) * 0.16;
    ringY += (mouseY - ringY) * 0.16;
    ring.style.left = `${ringX}px`;
    ring.style.top = `${ringY}px`;
    ring.style.transform = 'translate(-50%, -50%)';
    requestAnimationFrame(animateCursor);
  }
  animateCursor();
}

/* ═══════════════════════════════════════════
   LUSION SHOWREEL, MENU & PRELOADER
   ═══════════════════════════════════════════ */
const REEL_CHAPTERS = [
  {
    projectId: 'vr-mania-6dof-car',
    badge: 'VR MANIA KUWAIT • 6-DOF STEWART RIG',
    title: '6-DOF Hydraulic Car Controller & Diagnostics',
    sub: 'C# WinForms • Three.js Stewart 3D • STM32F407 PCB',
    video: './videos/vr-mania-6dof-car.mp4',
    poster: './images/vr-mania/6dof-car-demo.jpg',
  },
  {
    projectId: 'vr-mania-double-chair',
    badge: 'VR MANIA KUWAIT • DOUBLE CHAIR & APK',
    title: 'VR Double Chair Controller & Movie Motion App',
    sub: 'AES-128 ECB Reverse Engineering • Python UDP 5801 • Android APK',
    video: './videos/vr-mania-double-chair.mp4',
    poster: './images/vr-mania/double-chair-demo.jpg',
  },
  {
    projectId: 'pid-line-follower-pcb',
    badge: 'ROBOTECH FSM • COMPETITIVE ROBOTICS',
    title: 'PID Line Follower (Netero 12-IR) & 3D PCB',
    sub: '12 IR Sensors • Dual Encoders • 2nd Prize WolfBot & SquidBots',
    video: './videos/pid-line-follower.mp4',
    poster: './images/linkedin/pid-track-demo.jpg',
  },
  {
    projectId: 'sotumo-yolo-ai',
    badge: 'SOTUMO INTERNSHIP • EDGE VISION AI',
    title: 'Orchard YOLOv8 (95%) & Drowsiness Monitor (90%)',
    sub: 'Real-Time Computer Vision • Olive/Apple Counting & Alert Pipeline',
    video: './videos/sotumo-ai.mp4',
    poster: './images/linkedin/sotumo-ai-poster.jpg',
  },
];

function initShowreel() {
  const stage = document.getElementById('reelStage');
  const videoEl = document.getElementById('reelVideoPlayer');
  const tabsWrap = document.getElementById('reelChapters');
  const badgeEl = document.getElementById('reelHudBadge');
  const counterEl = document.getElementById('reelCounter');
  const titleEl = document.getElementById('reelHudTitle');
  const subEl = document.getElementById('reelHudSub');
  const inspectBtn = document.getElementById('reelInspectBtn');
  if (!stage || !videoEl || !tabsWrap) return;

  let activeIdx = 0;
  let paused = false;

  const playPauseBtn = document.getElementById('reelPlayPauseBtn');
  const playPauseLabel = document.getElementById('reelPlayPauseLabel');
  const muteBtn = document.getElementById('reelMuteBtn');
  const muteLabel = document.getElementById('reelMuteLabel');
  const scrubber = document.getElementById('reelScrubber');
  const progressFill = document.getElementById('reelProgressFill');

  const syncPlayUI = (isPaused) => {
    if (playPauseLabel) playPauseLabel.textContent = isPaused ? 'PLAY' : 'PAUSE';
    playPauseBtn?.setAttribute('aria-pressed', String(isPaused));
  };

  const setChapter = (idx) => {
    activeIdx = ((idx % REEL_CHAPTERS.length) + REEL_CHAPTERS.length) % REEL_CHAPTERS.length;
    const ch = REEL_CHAPTERS[activeIdx];
    tabsWrap.querySelectorAll('.lusion-reel-tab').forEach((btn, i) => {
      btn.classList.toggle('active', i === activeIdx);
    });
    if (badgeEl) badgeEl.textContent = ch.badge;
    if (counterEl) counterEl.textContent = `0${activeIdx + 1} / 0${REEL_CHAPTERS.length}`;
    if (titleEl) titleEl.textContent = ch.title;
    if (subEl) subEl.textContent = ch.sub;
    if (progressFill) progressFill.style.width = '0%';
    videoEl.poster = ch.poster;
    videoEl.src = ch.video;
    videoEl.load();
    videoEl.play().then(() => syncPlayUI(false)).catch(() => {});
  };

  tabsWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('.lusion-reel-tab');
    if (!btn) return;
    const idx = parseInt(btn.dataset.reelIdx, 10);
    if (!Number.isNaN(idx)) setChapter(idx);
  });

  playPauseBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (videoEl.paused) {
      videoEl.play().catch(() => {});
      syncPlayUI(false);
    } else {
      videoEl.pause();
      syncPlayUI(true);
    }
  });

  muteBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    videoEl.muted = !videoEl.muted;
    const unmuted = !videoEl.muted;
    if (muteLabel) muteLabel.textContent = unmuted ? 'AUDIO ON' : 'MUTED';
    muteBtn.setAttribute('aria-pressed', String(unmuted));
  });

  videoEl.addEventListener('timeupdate', () => {
    if (!videoEl.duration || !progressFill) return;
    const pct = Math.min(100, (videoEl.currentTime / videoEl.duration) * 100);
    progressFill.style.width = `${pct.toFixed(1)}%`;
    scrubber?.setAttribute('aria-valuenow', String(Math.round(pct)));
  });

  scrubber?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!videoEl.duration) return;
    const rect = scrubber.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    videoEl.currentTime = frac * videoEl.duration;
  });

  inspectBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const ch = REEL_CHAPTERS[activeIdx];
    if (ch && window.__openProjectModal) window.__openProjectModal(ch.projectId);
  });

  stage.addEventListener('click', (e) => {
    if (e.target.closest('button, a, .lusion-reel-scrubber')) return;
    const ch = REEL_CHAPTERS[activeIdx];
    if (ch && window.__openProjectModal) window.__openProjectModal(ch.projectId);
  });

  stage.addEventListener('mouseenter', () => { paused = true; });
  stage.addEventListener('mouseleave', () => { paused = false; });

  setInterval(() => {
    if (!paused && !document.hidden && !videoEl.paused) {
      setChapter(activeIdx + 1);
    }
  }, 8500);
}

function initMagneticPills() {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  document.querySelectorAll('.lusion-pill').forEach((pill) => {
    pill.addEventListener('mousemove', (e) => {
      const r = pill.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.2;
      pill.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    pill.addEventListener('mouseleave', () => {
      pill.style.transform = '';
    });
  });
}

function startPreloader() {
  runElectricPreloader();
}

/* ═══════════════════════════════════════════
   GSAP ANIMATIONS
   ═══════════════════════════════════════════ */
function setActiveNav(id) {
  document.querySelectorAll('nav a, .lusion-menu-link, .lusion-rail-dot').forEach((a) => {
    const targetId = a.getAttribute('href') || a.dataset.jump;
    a.classList.toggle('active', targetId === `#${id}`);
  });
}

function initAnimations() {
  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Prevent Lenis wheel hijacking inside scrollable modals/drawers
  document
    .querySelectorAll('#projectModal, #cvModal, #lusionMenuOverlay, #lightbox')
    .forEach((el) => el.setAttribute('data-lenis-prevent', 'true'));

  // Lusion-style Lenis smooth inertial scrolling synced with GSAP & WebGL
  let lenis = null;
  if (!reduceMotion) {
    lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    window.__lenis = lenis;
    window.__scrollVelocity = 0;

    lenis.on('scroll', (e) => {
      window.__scrollVelocity = e?.velocity || 0;
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round(((window.scrollY || 0) / docH) * 100)));
      const hudPct = document.getElementById('scrollPctHud');
      if (hudPct) hudPct.textContent = `${String(pct).padStart(3, '0')}%`;
      ScrollTrigger.update();
    });

    const workGridEl = document.getElementById('projectsGrid');
    let smoothSkew = 0;
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
      if (workGridEl && !isMobile) {
        const targetSkew = Math.max(-2.0, Math.min(2.0, (window.__scrollVelocity || 0) * 0.08));
        smoothSkew += (targetSkew - smoothSkew) * 0.14;
        if (Math.abs(smoothSkew) > 0.015) {
          workGridEl.style.transform = `skewY(${smoothSkew.toFixed(2)}deg)`;
        } else if (workGridEl.style.transform) {
          workGridEl.style.transform = '';
        }
      }
    });
    gsap.ticker.lagSmoothing(0);
  }

  window.addEventListener('beforeunload', () => {
    ScrollTrigger.getAll().forEach((t) => t.kill());
    lenis?.destroy();
  });

  const nav = document.getElementById('mainNav');
  if (nav) setTimeout(() => nav.classList.add('visible'), 120);

  const navToggle = document.getElementById('navToggle');
  const menuOverlay = document.getElementById('lusionMenuOverlay');
  const menuLabel = document.getElementById('navMenuLabel');

  const toggleMenu = (forceState) => {
    if (!navToggle || !menuOverlay) return;
    const isOpen = typeof forceState === 'boolean' ? forceState : !menuOverlay.classList.contains('open');
    menuOverlay.classList.toggle('open', isOpen);
    navToggle.classList.toggle('open', isOpen);
    navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    menuOverlay.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    if (menuLabel) menuLabel.textContent = isOpen ? 'CLOSE' : 'MENU';
    document.body.style.overflow = isOpen ? 'hidden' : '';
    if (isOpen) lenis?.stop();
    else lenis?.start();
  };

  if (navToggle && menuOverlay) {
    navToggle.addEventListener('click', () => toggleMenu());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuOverlay.classList.contains('open')) toggleMenu(false);
    });
  }

  const scrollToTarget = (selector) => {
    if (!selector || !selector.startsWith('#')) return;
    const target = document.querySelector(selector);
    if (!target) return;
    if (menuOverlay?.classList.contains('open')) toggleMenu(false);
    if (lenis) {
      lenis.scrollTo(target, { offset: -20, duration: 1.25 });
    } else {
      gsap.to(window, { duration: 1, scrollTo: { y: target, offsetY: 50 }, ease: 'power3.inOut' });
    }
  };

  const heroSelectors = ['.hero-overline', '.hero h1', '.hero .subtitle', '.hero-cta'];
  gsap.set(heroSelectors, { opacity: 0, y: 30 });
  setTimeout(() => {
    heroSelectors.forEach((sel) => {
      const el = document.querySelector(sel);
      if (el && getComputedStyle(el).opacity === '0') {
        gsap.set(el, { opacity: 1, y: 0 });
      }
    });
  }, 3000);

  const heroTl = gsap.timeline({ delay: 0.3 });
  heroTl
    .to('.hero-overline', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' })
    .to('.hero h1', { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out' }, '-=0.4')
    .to('.hero .subtitle', { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.5')
    .to('.hero-cta', { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, '-=0.2')
    .add(() => {
      if (!isMobile) {
        ScrollTrigger.create({
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          animation: gsap.to('.hero h1', { yPercent: -30 }),
        });
        ScrollTrigger.create({
          trigger: '.hero',
          start: '20% top',
          end: 'bottom top',
          scrub: true,
          animation: gsap.to(['.hero-overline', '.hero .subtitle', '.hero-cta'], { yPercent: -20, opacity: 0.3 }),
        });
      }
    });

  document.querySelectorAll('.stat-number').forEach((el) => {
    const target = parseInt(el.dataset.count, 10);
    const suffix = el.dataset.suffix || '';
    ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(
          { val: 0 },
          {
            val: target,
            duration: 2.2,
            ease: 'power2.out',
            onUpdate() {
              el.textContent = Math.round(this.targets()[0].val) + suffix;
            },
          }
        );
      },
    });
  });

  gsap.utils.toArray('.section-header').forEach((header) => {
    const overline = header.querySelector('.overline');
    const h2 = header.querySelector('h2');
    const p = header.querySelector('p');
    const tl = gsap.timeline({
      scrollTrigger: { trigger: header, start: 'top 85%', once: true },
    });
    if (overline) tl.fromTo(overline, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.6, ease: 'power3.out' });
    if (h2) tl.fromTo(h2, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '-=0.3');
    if (p) tl.fromTo(p, { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, '-=0.3');
  });

  gsap.utils.toArray('.pg-work-item:not(.is-filtered-out)').forEach((card) => {
    gsap.fromTo(
      card,
      { opacity: 0, y: 36 },
      {
        opacity: 1,
        y: 0,
        duration: 0.75,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: { trigger: card, start: 'top 88%', once: true },
      }
    );
  });

  gsap.utils.toArray('.cert-card').forEach((card) => {
    gsap.fromTo(
      card,
      { opacity: 0, y: 20 },
      {
        opacity: 1,
        y: 0,
        duration: 0.5,
        ease: 'power3.out',
        scrollTrigger: { trigger: card, start: 'top 92%', once: true },
      }
    );
  });

  document.querySelectorAll('section[id]').forEach((section) => {
    ScrollTrigger.create({
      trigger: section,
      start: 'top center',
      end: 'bottom center',
      onEnter: () => setActiveNav(section.id),
      onEnterBack: () => setActiveNav(section.id),
    });
  });

  document.querySelectorAll('nav a[href^="#"], .lusion-menu-link[href^="#"], [data-jump^="#"], .lusion-finale-links a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const href = link.getAttribute('href') || link.dataset.jump;
      scrollToTarget(href);
    });
  });

  document.getElementById('backToTopBtn')?.addEventListener('click', () => {
    scrollToTarget('#hero');
  });

  document.getElementById('replayBootBtn')?.addEventListener('click', () => {
    toggleMenu(false);
    runElectricPreloader();
  });

  const toggleCadBlueprint = () => {
    const active = document.body.classList.toggle('cad-grid-mode');
    window.__showToast?.(active ? 'CAD BLUEPRINT GRID: ENABLED' : 'CAD BLUEPRINT GRID: OFF');
    window.__playLusionImpulseTone?.();
  };
  window.__toggleCadBlueprint = toggleCadBlueprint;
  document.getElementById('blueprintToggleBtn')?.addEventListener('click', () => {
    toggleMenu(false);
    toggleCadBlueprint();
  });

  initCommandPalette({ scrollToTarget, onReplayBoot: runElectricPreloader });

  initLusionCrossTunnel();

  const reelStageEl = document.getElementById('reelStage');
  if (reelStageEl && !isMobile) {
    gsap.fromTo(
      reelStageEl,
      { scale: 0.94, borderRadius: '36px' },
      {
        scale: 1,
        borderRadius: '24px',
        ease: 'none',
        scrollTrigger: {
          trigger: reelStageEl,
          start: 'top 90%',
          end: 'center center',
          scrub: 0.7,
        },
      }
    );
  }
}

/* ═══════════════════════════════════════════
   EDIT MODE (Ctrl+E or ?edit=true)
   ═══════════════════════════════════════════ */
function initEditMode() {
  const toggle = document.getElementById('editToggle');
  const importInput = document.getElementById('importFile');
  if (!toggle || !importInput) return;

  if (window.location.search.includes('edit=true')) {
    toggle.style.display = 'flex';
  }
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'e') {
      e.preventDefault();
      toggle.style.display = 'flex';
      toggleEditMode();
    }
  });
  toggle.addEventListener('click', toggleEditMode);

  function toggleEditMode() {
    document.body.classList.toggle('edit-mode');
    const isEdit = document.body.classList.contains('edit-mode');
    document.querySelectorAll('[data-editable]').forEach((el) => {
      el.contentEditable = isEdit;
    });
    if (isEdit) {
      document.querySelectorAll('.img-upload-overlay').forEach((overlay) => {
        overlay.onclick = () => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'image/*';
          input.onchange = (ev) => {
            const file = ev.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (rev) => {
              const card = overlay.closest('.pg-work-item');
              if (!card) return;
              const projectId = card.dataset.projectId;
              const imgContainer = card.querySelector('.pg-project-media');
              if (imgContainer) {
                imgContainer.innerHTML = `<img class="pg-project-img" src="${rev.target.result}" alt="Project image">`;
              }
              const proj = PORTFOLIO_DATA.projects.find((p) => p.id === projectId);
              if (proj) {
                proj.images = [rev.target.result];
              }
            };
            reader.readAsDataURL(file);
          };
          input.click();
        };
      });
    }
  }

  document.getElementById('btnAddProject')?.addEventListener('click', () => {
    PORTFOLIO_DATA.projects.push({
      id: `project-${Date.now()}`,
      featuredFlag: true,
      categories: ['esp32'],
      badge: 'New Project',
      title: 'New Project Title',
      subtitle: 'Custom engineering project summary...',
      desc: 'Describe your project here...',
      tags: ['Embedded', 'Firmware'],
      images: [],
      coverIcon: 'ESP32',
      coverCode: 'NEW BUILD',
      links: [],
    });
    renderProjects();
    ScrollTrigger.refresh();
  });

  document.getElementById('btnExportData')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(PORTFOLIO_DATA, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio-data.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('btnImportData')?.addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        Object.assign(PORTFOLIO_DATA, data);
        renderProjects();
        renderSkills();
        renderJourneyPortal();
        renderCerts();
        ScrollTrigger.refresh();
      } catch (err) {
        alert(`Error importing data: ${err.message}`);
      }
    };
    reader.readAsText(file);
  });
}

/* ═══════════════════════════════════════════
   BOOT
   ═══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  startPreloader();
  initLightbox();
  initMarqueeControls();
  initShowreel();
  initMagneticPills();
  renderProjects();
  initProjectFilters();
  initProjectModal();
  renderSkills();
  initSkillsControls();
  renderJourneyPortal();
  renderCV();
  renderCerts();
  initParticlesAndCursor();
  initCircuit3DBackground();
  initLusionFluidTrail();
  initLusionPhysicsPlayground();
  initElectricWorkbench();
  initLusionAudio();
  initCard3DViewers();
  initEditMode();

  const updateKuwaitClock = () => {
    const clockEl = document.getElementById('kuwaitClock');
    if (!clockEl) return;
    try {
      const formatted = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kuwait',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date());
      clockEl.textContent = `${formatted} GMT+3`;
    } catch {
      clockEl.textContent = 'LIVE GMT+3';
    }
  };
  updateKuwaitClock();
  setInterval(updateKuwaitClock, 30000);

  // Interactive hero EM surge trigger button ("fazet")
  const pulseBtn = document.getElementById('heroPulseBtn');
  if (pulseBtn) {
    pulseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (window.__triggerCircuitPulse) {
        window.__triggerCircuitPulse(window.innerWidth * 0.5, window.innerHeight * 0.55);
      }
      if (window.__playLusionImpulseTone) {
        window.__playLusionImpulseTone();
      }
    });
  }

  // Global System Toast HUD + One-Click Clipboard Copy
  let toastTimer = null;
  const showToast = (msg) => {
    const toast = document.getElementById('lusionToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
  };
  window.__showToast = showToast;

  document.addEventListener('click', (e) => {
    const copyBtn = e.target.closest('[data-copy]');
    if (!copyBtn) return;
    const val = copyBtn.dataset.copy;
    if (!val) return;
    navigator.clipboard?.writeText(val).then(
      () => showToast(`✓ COPIED TO CLIPBOARD: ${val}`),
      () => showToast(`READY TO COPY: ${val}`)
    );
    window.__playLusionImpulseTone?.();
  });

  // Cursor radial copper/cyan spotlight across project, skill, and CV cards
  document.addEventListener('mousemove', (e) => {
    const card = e.target.closest('.pg-project-box, .pg-skill-tile, .cv-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, { passive: true });

  setTimeout(() => {
    initAnimations();
  }, 650);
});

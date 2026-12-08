<div align="center">

# MEJRI NEDER — 3D Embedded Systems, Robotics & Edge AI Portfolio

**Spatial WebGL engineering portfolio showcasing custom PCB hardware, real-time firmware, autonomous robotics, 6-DOF motion platforms, and Edge AI.**

[![Live Demo](https://img.shields.io/badge/LIVE_SITE-portfolio--neder.vercel.app-3b66f5?style=for-the-badge&logo=vercel&logoColor=white)](https://portfolio-neder.vercel.app)
[![GitHub Repo](https://img.shields.io/badge/GITHUB-NEDEER%2FPortfolioNeder-0b0f17?style=for-the-badge&logo=github&logoColor=white)](https://github.com/NEDEER/PortfolioNeder)
[![Vite](https://img.shields.io/badge/VITE-6.2-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Three.js](https://img.shields.io/badge/THREE.JS-0.174-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger-88CE02?style=for-the-badge&logo=greensock&logoColor=0b0f17)](https://gsap.com/)

</div>

---

## Overview

Built from the ground up with **Three.js**, **GLSL shaders**, **GSAP ScrollTrigger**, **Lenis**, **Canvas 2D**, and **Web Audio API**, this interactive engineering portfolio transforms static case studies into a live hardware & spatial WebGL laboratory — running **29 engineering projects**, **31 technical competencies**, real-time kinematics tools, and custom procedural 3D models cleanly across desktop, tablet, and mobile.

> **Live Deployment:** https://portfolio-neder.vercel.app

---

## Core Engineering & Interactive Features

- **High-Voltage PCB Power-Up Boot Sequence** ([`elecPreloader.js`](src/viewers/elecPreloader.js))
  - Live dual-channel Canvas oscilloscope (`168 MHz` clock carrier & stabilized transient curve), procedural PCB copper traces, energized HV capacitor nodes, cursor-seeking lightning arcs, and instant click/keyboard surge acceleration.
- **3D Motherboard Background & EM Pulse Engine** ([`circuit3DBg.js`](src/viewers/circuit3DBg.js))
  - Instanced full-viewport 3D PCB featuring QFP microcontrollers, electrolytic capacitors, copper traces, racing electron packets, cursor-driven dynamic lighting, and interactive electromagnetic click surges.
- **GLSL Liquid Fluid Cursor Trail & Web Audio Synth** ([`lusionFluidTrail.js`](src/viewers/lusionFluidTrail.js), [`lusionAudio.js`](src/audio/lusionAudio.js))
  - GPU ring-buffer shader tracking pointer velocity without DOM reflows, paired with context-sensitive cursor badges (`VIEW`, `INSPECT`, `3D CAD`) and optional procedural Web Audio feedback.
- **Interactive 3D Digital Twin & 35-Part Electronics Lab** ([`lusionPhysicsPlayground.js`](src/viewers/lusionPhysicsPlayground.js))
  - Sculpted procedural 3D character bust with cursor-tracking eyeballs, blinking eyelids, expressive facial states (`TRACK`, `HAPPY`, `SCAN`, `WAVE`, `OVERDRIVE`), WASD/arrow steering, and `WIREFRAME MESH` topology inspection.
  - Real-time collision physics with **35 orbiting 3D electronic components** (axial resistors, electrolytic capacitors, TO-220 transistors, 1N4007 diodes, 5mm LEDs, STM32 QFP ICs, and copper toroidal inductors) across `SWARM`, `MAGNET`, `VORTEX`, and `ZERO-G` modes.
- **Live Embedded Electronics & Kinematics Workbench** ([`elecWorkbench.js`](src/viewers/elecWorkbench.js))
  - **4-Band Resistor Color Decoder** with real-time axial preview, resistance calculation, and Ohm's law current readout.
  - **PWM & RC Low-Pass Oscilloscope** simulating live STM32 / Arduino duty-cycle modulation and ripple filtering.
  - **6-DOF Stewart Platform Simulator** calculating real-time hexapod actuator lengths alongside synthesized UDP hex telemetry packets.
- **Immersive 3D Journey Portal & Command Terminal** ([`lusionCrossTunnel.js`](src/viewers/lusionCrossTunnel.js), [`cmdPalette.js`](src/viewers/cmdPalette.js))
  - ScrollTrigger-pinned 3D portal fly-through across **4 engineering career milestones**.
  - Fuzzy **`Ctrl+K` / `⌘K` Command Terminal** to jump across all **29 projects**, filter technologies, toggle CAD overlay mode, replay the boot sequence, or control the 3D Lab directly.
- **Project Showcase, Media Lightbox & Printable CV Modal** ([`portfolioData.js`](src/data/portfolioData.js), [`card3DViewers.js`](src/viewers/card3DViewers.js), [`main.js`](src/main.js))
  - Searchable, category-filterable showcase with hover video previews, modal Next/Prev inspection, interactive hardware 3D viewers, and a formatted CV viewer with one-click print support.

---

## Architecture

```text
portfolio/
├── index.html                          # Main semantic layout, modals & HUD containers
├── package.json                        # Vite, Three.js, GSAP & Lenis dependencies
├── vite.config.js                      # Dev server (:8080) & static asset build config
├── vercel.json                         # Vercel Vite framework preset & Edge CDN cache headers
├── public/
│   ├── images/                         # Project photos, portraits & verified certificates
│   ├── models/                         # Compressed 3D PCB & industrial geometry bundles
│   └── videos/                         # Hardware, robotics & 6-DOF motion demo reels
└── src/
    ├── main.js                         # App bootstrap, filters, modals, search & animations
    ├── audio/
    │   └── lusionAudio.js              # Web Audio API interactive sound synthesizer
    ├── data/
    │   ├── portfolioData.js            # 29 projects, 31 skills, 4 journey stages & CV data
    │   └── techIcons.js                # Custom vector technology icons
    ├── styles/
    │   └── style.css                   # Design tokens, responsive grids & print CV styles
    └── viewers/
        ├── card3DViewers.js            # Lazy-loaded 3D geometry viewers for project cards
        ├── circuit3DBg.js              # Full-viewport 3D motherboard & electron pulse engine
        ├── cmdPalette.js               # Ctrl+K / Cmd+K engineering command palette
        ├── elecPreloader.js            # HV capacitor bench & oscilloscope boot sequence
        ├── elecWorkbench.js            # Resistor decoder, PWM scope & 6-DOF Stewart sim
        ├── lusionCrossTunnel.js        # Scroll-driven 3D cross/portal journey tunnel
        ├── lusionFluidTrail.js         # GLSL fluid cursor trail shader
        ├── lusionPhysicsPlayground.js  # Sculpted 3D character & 35-part physics sandbox
        ├── pcbExplodedScroll.js        # Exploded 3D PCB model loader & layer animator
        └── sacredGeometry.js           # Geometric accent visuals
```

---

## Local Development

### Prerequisites
- **Node.js** `>= 18`
- **npm** `>= 9`

### Install & Run
```bash
# 1. Clone the repository
git clone https://github.com/NEDEER/PortfolioNeder.git
cd PortfolioNeder

# 2. Install dependencies
npm install

# 3. Start local Vite dev server (http://localhost:8080)
npm run dev
```

### Build & Preview Production Bundle
```bash
npm run build
npm run preview
```

---

## Deployment

Configured cleanly for **Vercel** via [`vercel.json`](vercel.json):
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Edge Caching**: `max-age=31536000, immutable` on `/assets/**` and `max-age=604800, stale-while-revalidate=86400` on `/images/**`, `/videos/**`, and `/models/**`.

---

## Contact

**Mejri Neder** — Embedded Systems, Robotics & Edge AI Engineer
- **Live Portfolio**: [portfolio-neder.vercel.app](https://portfolio-neder.vercel.app)
- **GitHub**: [github.com/NEDEER](https://github.com/NEDEER)
- **LinkedIn**: [linkedin.com/in/mejri-neder-321a402a2](https://www.linkedin.com/in/mejri-neder-321a402a2/)
- **Email**: [mejrynder@gmail.com](mailto:mejrynder@gmail.com)

# RIVOX 2.0 — Design Direction Contract (v3 · 6-Camera Mall & Optical Polish)

> Final locked contract aligning `WebsiteV1` 1-to-1 with RIVOX 2.0's indoor mall target deployment, optical post-processing bloom, adaptive framerate protection, opt-in Web Audio, and zero-warning Vercel production hygiene.

## 1. Visual Aesthetic & Prohibitions
**Swiss Architectural Editorial + Interactive GPU WebGL Lab**
- Deep obsidian `#05070c`, alabaster ink `#f4f6fb`, muted grey `#8994ab`, `1px` full-bleed hairlines (`rgba(248, 250, 252, 0.11)`), procedural film grain (`0.036`), and borderless directional scrims.
- Typography: **`Syne`** display + **`Instrument Serif`** italic accent + **`Inter Tight`** body + **`JetBrains Mono`** telemetry.
- **Strictly Forbidden:** Glass cards/boxes, purple/pink ambient gradients, Team/Contributors section, weapon-detection mentions, external CDN Spline/Rive/Lottie/audio fetches, and unverified claims of certified autonomous life-safety actuation.

## 2. Real RIVOX 2.0 Spatial Topology (`18m × 11m` Indoor Mall Concourse)
Shared single source of truth (`src/scene/canonicalBuilding.ts` + `src/scene/evacuationGraph.ts`):
- **6 Zones:** `CENTRAL CONCOURSE` (vaulted skylight atrium), `FOOD COURT`, `WEST RETAIL`, `EAST RETAIL`, `SERVICE CORRIDOR`, `SECURITY HUB`.
- **3 Tagged Exits:** `MAIN EXIT` (South), `NORTH EXIT` (North), `EAST EXIT` (East).
- **6 Physical CCTV Cameras (`CAM-01` → `CAM-06`):** Maps 1-to-1 onto Act 05 `Standalone (6+0)` and `Distributed (3+3)` splits (`Node 01: CAM-01..03`, `Node 02: CAM-04..06`).
- **Multi-Hazard Deterministic Routing:** Simultaneous toggles across `FOOD COURT`, `EAST RETAIL`, `SERVICE CORRIDOR`, and `NORTH EXIT APPROACH` plus `Reset`, dynamically splitting the 6,000-particle fire emitter pool and redirecting 5,000 emerald Dijkstra particles. If all 3 exits are compromised, escalates crisply to **`NO SAFE EXIT ROUTE — ESCALATE SHELTER-IN-PLACE`**.

## 3. WebGL Optical Depth, Bloom & Adaptive FPS Watchdog
- **Selective Bloom:** `EffectComposer` + `RenderPass` + `UnrealBloomPass` (`threshold: 0.72`, `strength: 0.34`, `radius: 0.42`) with full `<StrictMode>`-safe disposal.
- **Optical Distance Attenuation:** Fragment-shader depth fade for dimensional near/far particle hierarchy.
- **Adaptive FPS Watchdog:** After 2.0s settle, if rolling FPS drops below `35` for 2 consecutive seconds, cleanly disables `UnrealBloomPass` and halves particle draw counts via `geometry.setDrawRange(...)`.
- **Reduced Motion:** Bypasses preloader, bloom, curl-noise turbulence, and cursor vortex cleanly.

## 4. Pacing, Preloader & Opt-In Audio
- **0.8s Boot Preloader (`BootPreloader.tsx`):** Obsidian curtain with `RIVOX 2.0 // COMPILING SPATIAL SHADERS` + `00 → 100%` + `1px` cobalt hairline (bypasses instantly under `prefers-reduced-motion`).
- **Sticky Desktop Scrollytelling:** Acts `01` and `04` pin on desktop (`lg:min-h-[180vh]` / `lg:sticky lg:top-0 lg:min-h-screen`) and flow naturally on mobile (`< 1024px`).
- **Opt-In Web Audio (`src/audio/rivoxSynth.ts`):** `AUDIO: OFF` by default in `Navbar.tsx`; creates `AudioContext` only after explicit click. Zero external audio files.

## 5. Production Hygiene & All 6 Evidence States
- **0 TypeScript / Vite / LightningCSS warnings** (`:target-current` removed cleanly in favor of React `.target-current`).
- Custom SVG favicon (`public/favicon.svg`), complete Open Graph / Twitter metadata (`index.html`), and rendered preview image (`public/og-rivox-2.png`).
- All 6 Content States preserved: Loading, Empty (Act 05 zero-hallucination query), Error (inline login alert + `BuildingFallbackSvg`), Partial (on-demand `VITE_STUDIO_URL` probe + 6-Camera 2D-First Tactical Sandbox), Success, and Permission (`ADMIN`/`OPERATOR`/`VIEWER` RBAC modal).

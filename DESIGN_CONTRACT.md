# RIVOX 2.0 — Design Direction Contract (v2 · Particle-Physics Editorial Overhaul)

> Locked before overhaul implementation. Every shader, kinetic primitive, hairline layout, copy line, and verification check builds strictly against these constraints.

## 1. Visual Philosophy & Aesthetic
**Swiss Architectural Editorial + Interactive GPU WebGL Lab** (inspired by Awwwards SOTD spatial hardware launches, Lusion, Active Theory, and React Bits kinetic micro-interactions).

### Strictly Eliminated ("Anti-AI-Slop")
- **NO** floating rounded glass boxes/cards (`.editorial-panel`, blurred cards, nested stat containers).
- **NO** static boxed buttons or flat hover states — every primary/secondary control uses spring-damped `MagneticButton` attraction and crisp border/fill sweeps.
- **NO** purple/pink ambient gradients, glowing blurred orbs, Team/Contributors section, or excluded detection mentions (threat scope is strictly **Fire/Smoke** and **Violence/Fight** only).
- **NO** external CDN Spline/Rive/Lottie fetches that could 404 offline; 100% self-contained GLSL particle physics + local kinetic motion + documented `OptionalExternalSceneSlot`.

## 2. Purpose & Audience
Explain **RIVOX 2.0** end-to-end in under 90 seconds to technical evaluators, B.Tech jury panels, and security operations stakeholders:
1. 2D Floor Plan → OCR tag capture & text erasure → `2×2 Tiled Ultra` → 90° Manhattan **Canonical Building JSON**
2. Extruded **3D LiDAR Twin** & **MediaMTX single-stream 720p @ 15 FPS** 3-branch fan-out
3. **Cascaded 4-Model Threat AI** (`Fire/Smoke` 2-stage & `Violence/Fight` 3-stage, `1 FP16 CUDA Process`, `~3.3–4.2 GB VRAM`)
4. **Live Fire Particle Convection & Deterministic Dijkstra Evacuation Routing** (`evacuationGraph.ts`)
5. **Grounded Natural-Language Investigation** (strict JSON filter + empty/ambiguous guardrail) & **Dual-Laptop Cat6 LAN Failover** (`10s` heartbeat)
6. Role-gated **Operator Login** & decoupled **2D-First Tactical Twin Sandbox**

## 3. Typography & Signal Tokens (`src/styles/tokens.css`)
- **Canvas:** `#05070c` (Deep Obsidian — maximized contrast for additive GLSL bokeh particles)
- **Alabaster Ink:** `#f4f6fb`
- **Muted Technical Grey:** `#8994ab` (tuned >= 5.5:1 WCAG AA contrast on `#05070c`)
- **Hairline Rule:** `rgba(248, 250, 252, 0.10)` (full-bleed 1px Swiss grid rules)
- **Display Font:** `Syne` (`clamp(2.85rem, 6.4vw, 6.4rem)`, tracking `-0.04em`, leading `0.94`)
- **Editorial Accent Font:** `Instrument Serif` italic
- **Body / Controls:** `Inter Tight`
- **Telemetry / Indices / Live Coordinates:** `JetBrains Mono`
- **Signal Accents (strictly semantic on particles, active dots & hairlines):**
  - Scan / Blueprint Cobalt: `#38bdf8` / `#3b82f6`
  - Sensor / Photon Cyan: `#22d3ee`
  - Safe Dijkstra Emerald: `#10b981`
  - Door / Warning Amber: `#f59e0b`
  - Active Fire / Threat Crimson: `#ff3b30`

## 4. GPU Particle-Physics Engine (`src/scene/ParticleTwinEngine.tsx`)
- **Desktop:** `~60,000` GPU particles sampled mathematically from `canonicalBuilding.ts` + ultra-thin architectural hairline `LineSegments` contours.
- **Mobile (`< 768px`):** Automatically scales down to `~18,000` particles, DPR capped at `1.5`.
- **Vertex Shader Physics (GLSL):**
  1. 3D Simplex / curl-noise divergence-free turbulence flow field.
  2. Spring-damped morph targets (`aPosChaos`, `aPosBlueprint2D`, `aPosTwin3D`, `aPosCascade`, `aPosTactical`) with per-particle mass/phase arrival waves.
  3. Real-time pointer repulsion & swirl vortex (`uMouse3D`, `uMouseVelocity`) + click radial impulse shockwave (`uPulseOrigin`, `uPulseTime`).
  4. Gaussian laser wave sweep in Act 01 physically lifting wall/door/window particles.
  5. `6,000`-particle buoyant Fire/Smoke/Ember convection emitter inside active hazard room (`Act 04`).
  6. `5,000`-particle liquid-light Dijkstra evacuation stream locked onto live `evacuationGraph.ts` routes (`Act 04`).
  7. `4` volumetric photon-particle CCTV FOV cones + Act `03` floating neural particle sieve ring + Act `05` dual-node Cat6 compute clusters with failover sweep.

## 5. Accessibility, Motion & All 6 Evidence States
- **Motion:** `lenis` smooth inertia scroll synced with `requestAnimationFrame`; `prefers-reduced-motion: reduce` disables curl turbulence, pointer vortex, cursor reticle, marquee drift, and continuous ember flickers—snapping cleanly between crisp static point-cloud architectural states. Manual `Motion` / `Play` toggle retained (WCAG 2.2.2).
- **Accessibility:** Skip link, semantic landmarks (`<header>`, `<nav>`, `<main>`, `<search>`, `<footer>`), native `<dialog>` modal, explicit `<label for>`, high-contrast `:focus-visible` outline (`2px solid #38bdf8`), WCAG AA contrast, zero horizontal overflow on `390×844`.
- **6 Required States:** Loading (hydration hairline + native `<progress>` spinner), Empty (Act 05 ambiguous query zero-hallucination guardrail), Error (inline login alert + `BuildingFallbackSvg` if WebGL unavailable), Partial (on-demand `VITE_STUDIO_URL` probe + standalone 2D-First Tactical Sandbox), Success (laser shockwave, Dijkstra reroute, cascade confirm/dismiss, failover recovery, console entry + Logout), Permission (`ADMIN`/`OPERATOR`/`VIEWER` RBAC boundary table & `admin@rivox.ai` / `rivox2026` gate).

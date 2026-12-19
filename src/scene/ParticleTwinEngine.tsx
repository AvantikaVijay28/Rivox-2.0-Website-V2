import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  buildCctvPhotonCones,
  buildDijkstraFlowGeometry,
  buildFireConvectionSystem,
  buildHairlineArchitecture,
  buildLanPacketArc,
  buildMainArchitecturalParticles,
} from './particleFieldBuilder';
import { solveEvacuationRoutes } from './evacuationGraph';
import { EXIT_BEACONS, ROOM_ZONES, SPEAKER_POSITIONS } from './canonicalBuilding';
import { BuildingFallbackSvg } from '../components/BuildingFallbackSvg';
import type { ComputeMode, HazardRoomId, ThreatSimMode } from '../types/rivox';

interface ParticleTwinEngineProps {
  scrollProgress: number; // 0.0 -> 1.0
  activeHazardRoom: HazardRoomId;
  threatSimMode: ThreatSimMode;
  computeMode: ComputeMode;
  scanTriggerCount: number;
  reducedMotion: boolean;
  motionPaused: boolean;
  onReady?: () => void;
  onScanComplete?: () => void;
}

const MAIN_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aPosChaos;
  attribute vec3 aPosBlueprint;
  attribute vec3 aPosTwin3D;
  attribute vec3 aPosCascade;
  attribute vec3 aPosTactical;
  attribute vec3 aColor;
  attribute float aRole;
  attribute vec4 aRandom; // x=phase, y=mass/stagger, z=size, w=turbulence

  uniform float uTime;
  uniform float uProgress;      // 0..1 smoothed scroll progress
  uniform float uIntro;         // 0..1 mount condensation
  uniform float uStatic;        // 1 if reduced motion / paused
  uniform float uPixelRatio;
  uniform float uLaserX;        // -8.5..+8.5 sweeping laser center
  uniform float uLaserStrength; // 0..1
  uniform float uThreatMode;    // 0=normal, 1=false_alarm, 2=confirmed
  uniform float uComputeMode;   // 0=standalone, 1=distributed, 2=failover
  uniform float uHazardActive;  // 0..1 in Act 04
  uniform vec3 uMouse3D;
  uniform float uMouseVel;
  uniform float uMouseActive;
  uniform vec3 uPulseOrigin;
  uniform float uPulseAge;      // seconds since click shockwave (<3.5s active)

  varying vec3 vColor;
  varying float vAlpha;

  // Compact 3D hash-based trig curl-like divergence-free turbulence (fast on mobile & SwiftShader)
  vec3 curlField(vec3 p, float t) {
    float s1 = sin(p.y * 0.42 + t * 0.65) + cos(p.z * 0.37 - t * 0.52);
    float s2 = sin(p.z * 0.45 + t * 0.58) + cos(p.x * 0.41 + t * 0.49);
    float s3 = sin(p.x * 0.39 - t * 0.61) + cos(p.y * 0.44 + t * 0.54);
    return vec3(s1, s2, s3) * 0.5;
  }

  float staggerMix(float t, float mass) {
    // Lighter particles arrive slightly sooner creating organic architectural wave
    float delay = mass * 0.28;
    float local = clamp((t - delay) / (1.0 - 0.28), 0.0, 1.0);
    return local * local * (3.0 - 2.0 * local);
  }

  void main() {
    float mass = aRandom.y;
    float p = clamp(uProgress, 0.0, 1.0);
    float isStatic = uStatic;

    // 1. Piecewise staggered spring morph across the 7 scroll acts
    vec3 target = aPosTwin3D;
    float chaosMix = 0.0;

    if (p < 0.167) {
      // Act 00 Hero -> Act 01 2D Blueprint
      float t = staggerMix(smoothstep(0.03, 0.155, p), mass);
      target = mix(aPosTwin3D, aPosBlueprint, t);
      chaosMix = (1.0 - uIntro) * 0.92;
    } else if (p < 0.333) {
      // Act 01 2D Blueprint -> Act 02 Extruded 3D LiDAR Twin
      float t = staggerMix(smoothstep(0.19, 0.32, p), mass);
      target = mix(aPosBlueprint, aPosTwin3D, t);
    } else if (p < 0.5) {
      // Act 02 Twin -> Act 03 Cascade Neural Sieve Ring
      float t = staggerMix(smoothstep(0.36, 0.49, p), mass);
      target = mix(aPosTwin3D, aPosCascade, t);
    } else if (p < 0.667) {
      // Act 03 Sieve -> Act 04 Active Twin & Evacuation
      float t = staggerMix(smoothstep(0.52, 0.64, p), mass);
      target = mix(aPosCascade, aPosTwin3D, t);
    } else if (p < 0.833) {
      // Act 04 Evacuation -> Act 05 Isometric Dual-Node Tactical
      float t = staggerMix(smoothstep(0.69, 0.82, p), mass);
      target = mix(aPosTwin3D, aPosTactical, t);
    } else {
      // Act 05 Tactical -> Act 06 Serene Constellation Twin
      float t = staggerMix(smoothstep(0.86, 0.97, p), mass);
      target = mix(aPosTactical, aPosTwin3D, t);
    }

    vec3 pos = mix(target, aPosChaos, chaosMix);
    vec3 col = aColor;
    float alpha = 0.88;
    float sizeBoost = 1.0;

    // 2. Role-specific kinetic physics
    // Floating Neural Sieve Ring (role == 8) during Act 03
    float sieveWeight = smoothstep(0.38, 0.47, p) * (1.0 - smoothstep(0.54, 0.62, p));
    if (aRole > 7.5 && aRole < 8.5) {
      if (sieveWeight > 0.01) {
        float spin = (isStatic > 0.5 ? 0.0 : uTime * (uThreatMode > 1.5 ? 1.55 : 0.42)) * (0.6 + mass * 0.8);
        float c = cos(spin);
        float s = sin(spin);
        vec2 rot = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);
        pos.x = rot.x;
        pos.z = rot.y;

        if (uThreatMode > 0.5 && uThreatMode < 1.5) {
          // False alarm: amber candidate particles scatter outward and fade to harmless dust
          float disp = 0.85 + (isStatic > 0.5 ? 0.35 : sin(uTime * 2.1 + aRandom.x) * 0.5 + 0.5) * 1.9;
          pos.xz *= 1.0 + disp * 0.25;
          pos.y += disp * 0.55;
          col = mix(vec3(0.96, 0.62, 0.04), vec3(0.68, 0.74, 0.84), smoothstep(0.2, 0.9, mass));
          alpha = mix(0.85, 0.38, mass);
        } else if (uThreatMode > 1.5) {
          // Confirmed threat: collapse tight into spinning crimson lock core
          pos.xz *= 0.48 + 0.08 * sin(uTime * 3.0 + aRandom.x);
          pos.y = mix(pos.y, 4.75, 0.45);
          col = mix(vec3(1.0, 0.23, 0.19), vec3(1.0, 0.72, 0.5), 0.25 * sin(uTime * 5.0 + aRandom.x) + 0.25);
          sizeBoost = 1.45;
          alpha = 1.0;
        } else {
          col = vec3(0.14, 0.82, 0.96);
          alpha = 0.9;
        }
      } else {
        alpha = 0.32;
      }
    }

    // Node 2 Secondary Edge Cluster (role == 7) reacts to computeMode
    if (aRole > 6.5 && aRole < 7.5 && p > 0.7) {
      if (uComputeMode < 0.5) {
        // Standalone: dim inactive standby node
        col = vec3(0.25, 0.32, 0.42);
        alpha = 0.24;
      } else if (uComputeMode > 1.5) {
        // Failover disconnect: scatter outward in amber alert
        vec3 away = normalize(pos - vec3(9.2, 1.85, -0.9) + vec3(0.001));
        pos += away * (0.9 + mass * 1.6);
        col = vec3(0.96, 0.52, 0.08);
        alpha = 0.42;
      } else {
        col = vec3(0.13, 0.86, 0.96);
        alpha = 0.96;
        sizeBoost = 1.25;
      }
    }

    // 3. Roof particles lift softly during middle cutaway acts (Acts 01..05) so interiors shine
    if (aRole > 3.5 && aRole < 4.5) {
      float showRoof = max(1.0 - smoothstep(0.03, 0.12, p), smoothstep(0.89, 0.98, p));
      alpha *= showRoof * 0.95;
      if (showRoof < 0.98 && p < 0.5) {
        pos.y += (1.0 - showRoof) * 2.8;
      }
    }

    // 4. Act 01 Gaussian sweeping laser wave physically lifts particles & flashes semantics
    if (uLaserStrength > 0.01) {
      float distX = abs(pos.x - uLaserX);
      float band = exp(-distX * distX * 0.75) * uLaserStrength;
      pos.y += band * (0.95 + mass * 0.55);
      sizeBoost += band * 1.25;
      vec3 scanTint = vec3(0.22, 0.74, 0.98);
      if (aRole > 0.5 && aRole < 1.5) scanTint = vec3(1.0, 0.72, 0.15);      // amber doors flash
      else if (aRole > 1.5 && aRole < 2.5) scanTint = vec3(0.2, 0.95, 1.0);  // cyan windows flash
      else if (aRole > 2.5 && aRole < 3.5) scanTint = vec3(0.12, 0.92, 0.62);// emerald exits flash
      col = mix(col, scanTint, band * 0.92);
      alpha = min(1.0, alpha + band * 0.45);
    }

    // 5. Gentle living curl-noise turbulence (suppressed under reduced-motion)
    if (isStatic < 0.5) {
      float turbScale = chaosMix * 1.65 + (aRole > 4.5 && aRole < 5.5 ? 0.012 : 0.032) * (0.4 + aRandom.w * 0.8);
      pos += curlField(pos, uTime * 0.72 + aRandom.x * 0.12) * turbScale;
    }

    // 6. Interactive pointer repulsion & swirl vortex physics
    if (uMouseActive > 0.01 && isStatic < 0.5) {
      vec3 delta = pos - uMouse3D;
      float dist = length(delta.xz);
      float radius = 3.2;
      if (dist < radius && abs(delta.y) < 4.5) {
        float falloff = smoothstep(radius, 0.0, dist);
        vec2 dirXZ = delta.xz / max(0.05, dist);
        vec2 tangentXZ = vec2(-dirXZ.y, dirXZ.x);
        float push = falloff * (0.72 + min(1.3, uMouseVel * 0.4));
        pos.xz += dirXZ * push + tangentXZ * falloff * 0.35;
        pos.y += falloff * 0.48;
        col = mix(col, vec3(0.45, 0.88, 1.0), falloff * 0.55);
        sizeBoost += falloff * 0.45;
      }
    }

    // 7. Click / Scan radial impulse shockwave across the building
    if (uPulseAge >= 0.0 && uPulseAge < 3.2 && isStatic < 0.5) {
      float waveRadius = uPulseAge * 10.5;
      float distP = length(pos.xz - uPulseOrigin.xz);
      float ring = exp(-pow(distP - waveRadius, 2.0) * 0.35) * (1.0 - uPulseAge / 3.2);
      pos.y += ring * 1.15;
      col = mix(col, vec3(0.55, 0.92, 1.0), ring * 0.85);
      sizeBoost += ring * 1.1;
    }

    // 8. Slight floor grid calm-down during dense Act 05 overview
    if (aRole > 4.5 && aRole < 5.5) {
      alpha *= (0.48 + uLaserStrength * 0.32);
    }

    vColor = col;
    vAlpha = alpha;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float basePt = 28.0 * aRandom.z * sizeBoost * uPixelRatio;
    gl_PointSize = clamp(basePt / max(1.0, -mvPosition.z), 1.15, 11.5);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const MAIN_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float halo = smoothstep(0.5, 0.06, d);
    float core = smoothstep(0.24, 0.0, d);
    vec3 finalCol = vColor + vec3(0.32) * core;
    gl_FragColor = vec4(finalCol, halo * vAlpha);
  }
`;

const FLOW_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aSegA;
  attribute vec3 aSegB;
  attribute vec4 aFlowMeta; // x=offset, y=spreadX, z=spreadY, w=speed
  uniform float uTime;
  uniform float uStatic;
  uniform float uOpacity;
  uniform float uPixelRatio;
  varying float vEdgeFade;
  void main() {
    float t = uStatic > 0.5 ? aFlowMeta.x : fract(aFlowMeta.x + uTime * aFlowMeta.w);
    vec3 pos = mix(aSegA, aSegB, t);
    pos.x += aFlowMeta.y;
    pos.y += aFlowMeta.z + (uStatic > 0.5 ? 0.0 : sin(t * 6.283 + aFlowMeta.x * 10.0) * 0.05);
    pos.z += aFlowMeta.y * 0.5;
    vEdgeFade = smoothstep(0.0, 0.14, t) * smoothstep(1.0, 0.86, t);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp((34.0 * uPixelRatio) / max(1.0, -mv.z), 1.6, 9.5);
    gl_Position = projectionMatrix * mv;
  }
`;

const FLOW_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying float vEdgeFade;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.04, d);
    float core = smoothstep(0.22, 0.0, d);
    vec3 col = mix(vec3(0.06, 0.78, 0.52), vec3(0.75, 1.0, 0.9), core);
    gl_FragColor = vec4(col, soft * (0.45 + 0.55 * vEdgeFade) * uOpacity);
  }
`;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function sampleKeyframes(kf: Array<{ p: number; v: [number, number, number] }>, p: number, out: THREE.Vector3) {
  if (p <= kf[0].p) {
    out.set(...kf[0].v);
    return;
  }
  for (let i = 0; i < kf.length - 1; i++) {
    if (p <= kf[i + 1].p) {
      const t = smoothstep(kf[i].p, kf[i + 1].p, p);
      out.set(
        lerp(kf[i].v[0], kf[i + 1].v[0], t),
        lerp(kf[i].v[1], kf[i + 1].v[1], t),
        lerp(kf[i].v[2], kf[i + 1].v[2], t)
      );
      return;
    }
  }
  out.set(...kf[kf.length - 1].v);
}

// Camera choreography tailored for borderless Swiss editorial rhythm
const CAM_POS_DESKTOP: Array<{ p: number; v: [number, number, number] }> = [
  { p: 0.0, v: [14.6, 9.8, 19.6] },   // Act 00 Hero: iconic ¾ LiDAR constellation
  { p: 0.167, v: [0.4, 24.4, 9.6] },  // Act 01 Blueprint laser sweep
  { p: 0.333, v: [-14.2, 11.4, 15.8] }, // Act 02 Twin (building pushed left since text is RIGHT-aligned!)
  { p: 0.5, v: [13.2, 10.6, 15.4] },  // Act 03 Elevated particle sieve ring
  { p: 0.667, v: [8.8, 16.4, 15.6] }, // Act 04 Fire convection + emerald Dijkstra flow
  { p: 0.833, v: [0.8, 25.0, 15.6] }, // Act 05 Isometric dual-node Cat6 overview
  { p: 1.0, v: [-13.2, 9.8, 18.8] },  // Act 06 Serene constellation finale
];

const CAM_TARGET_DESKTOP: Array<{ p: number; v: [number, number, number] }> = [
  { p: 0.0, v: [-4.4, 1.35, 0.0] },
  { p: 0.167, v: [-4.2, 0.0, 0.0] },
  { p: 0.333, v: [4.9, 0.8, 0.0] },   // Building left, copy right with crisp open air
  { p: 0.5, v: [-3.2, 2.2, 0.0] },    // Frame neural sieve ring cleanly above twin
  { p: 0.667, v: [-3.8, 0.3, 0.0] },
  { p: 0.833, v: [0.0, -0.4, 0.0] },
  { p: 1.0, v: [0.0, 0.4, 0.0] },
];

const CAM_POS_MOBILE: Array<{ p: number; v: [number, number, number] }> = [
  { p: 0.0, v: [18.5, 14.5, 27.0] },
  { p: 0.167, v: [0.0, 31.0, 11.5] },
  { p: 0.333, v: [-17.5, 15.5, 22.0] },
  { p: 0.5, v: [16.5, 14.5, 21.5] },
  { p: 0.667, v: [10.5, 22.5, 21.5] },
  { p: 0.833, v: [0.0, 34.0, 19.5] },
  { p: 1.0, v: [-16.0, 13.5, 25.0] },
];

const CAM_TARGET_MOBILE: Array<{ p: number; v: [number, number, number] }> = [
  { p: 0.0, v: [0.0, -3.5, 0.0] },
  { p: 0.167, v: [0.0, 0.0, -2.2] },
  { p: 0.333, v: [0.0, -1.8, 0.0] },
  { p: 0.5, v: [0.0, 0.5, 0.0] },
  { p: 0.667, v: [0.0, -1.8, 0.0] },
  { p: 0.833, v: [0.0, 0.0, -2.0] },
  { p: 1.0, v: [0.0, -1.5, 0.0] },
];

const COL_CYAN = new THREE.Color('#22d3ee');
const COL_AMBER = new THREE.Color('#f59e0b');
const COL_CRIMSON = new THREE.Color('#ff3b30');
const COL_EMERALD = new THREE.Color('#10b981');

export function ParticleTwinEngine({
  scrollProgress,
  activeHazardRoom,
  threatSimMode,
  computeMode,
  scanTriggerCount,
  reducedMotion,
  motionPaused,
  onReady,
  onScanComplete,
}: ParticleTwinEngineProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const stateRef = useRef({
    scrollProgress,
    activeHazardRoom,
    threatSimMode,
    computeMode,
    reducedMotion,
    motionPaused,
  });
  stateRef.current = {
    scrollProgress,
    activeHazardRoom,
    threatSimMode,
    computeMode,
    reducedMotion,
    motionPaused,
  };

  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onScanCompleteRef = useRef(onScanComplete);
  onScanCompleteRef.current = onScanComplete;

  const manualPulseRef = useRef<{ startTime: number; origin: THREE.Vector3 }>({
    startTime: -10000,
    origin: new THREE.Vector3(0, 0, 0),
  });
  const manualScanRef = useRef<{ active: boolean; startTime: number }>({ active: false, startTime: 0 });
  const prevScanRef = useRef(scanTriggerCount);

  const flowPointsRef = useRef<THREE.Points | null>(null);
  const fireOriginRef = useRef<THREE.Vector3 | null>(null);
  const isMobileRef = useRef(false);
  const exitBeaconMatsRef = useRef<Record<string, THREE.MeshBasicMaterial>>({});
  const hazardRingRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    if (scanTriggerCount > prevScanRef.current) {
      prevScanRef.current = scanTriggerCount;
      manualScanRef.current = { active: true, startTime: performance.now() };
      manualPulseRef.current = { startTime: performance.now(), origin: new THREE.Vector3(0, 0, 0) };
    }
  }, [scanTriggerCount]);

  // Dynamically redirect 5,000-particle liquid-light Dijkstra stream & fire origin on room change
  useEffect(() => {
    const solution = solveEvacuationRoutes(activeHazardRoom);
    const zone = ROOM_ZONES.find((z) => z.id === activeHazardRoom);
    if (zone && fireOriginRef.current) {
      fireOriginRef.current.set(zone.center[0], 0.02, zone.center[1]);
    }
    if (zone && hazardRingRef.current) {
      hazardRingRef.current.position.set(zone.center[0], 0.05, zone.center[1]);
      hazardRingRef.current.scale.set(zone.xMax - zone.xMin - 0.3, zone.zMax - zone.zMin - 0.3, 1);
    }

    const flowPts = flowPointsRef.current;
    if (flowPts) {
      const oldGeo = flowPts.geometry;
      flowPts.geometry = buildDijkstraFlowGeometry(solution.routes, isMobileRef.current);
      oldGeo.dispose();
    }

    for (const eb of EXIT_BEACONS) {
      const mat = exitBeaconMatsRef.current[eb.id];
      if (mat) {
        mat.color.copy(solution.blockedExits.includes(eb.id) ? COL_CRIMSON : COL_EMERALD);
      }
    }
  }, [activeHazardRoom]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isMobile = (window.innerWidth || 1440) < 768;
    isMobileRef.current = isMobile;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL context unavailable in this environment.');
      return;
    }

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    renderer.setSize(width, height);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor('#05070c', 1);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#05070c', 0.011);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    camera.position.set(14.6, 9.8, 19.6);

    const root = new THREE.Group();
    scene.add(root);

    // 1. Main 60k / 18k GPU Architectural LiDAR Particle System
    const mainData = buildMainArchitecturalParticles(isMobile);
    const mainMat = new THREE.ShaderMaterial({
      vertexShader: MAIN_VERTEX_SHADER,
      fragmentShader: MAIN_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: stateRef.current.scrollProgress },
        uIntro: { value: stateRef.current.reducedMotion ? 1.0 : 0.2 },
        uStatic: { value: stateRef.current.reducedMotion ? 1.0 : 0.0 },
        uPixelRatio: { value: dpr },
        uLaserX: { value: -8.5 },
        uLaserStrength: { value: 0 },
        uThreatMode: { value: 0 },
        uComputeMode: { value: 1 },
        uHazardActive: { value: 0 },
        uMouse3D: { value: new THREE.Vector3(999, 999, 999) },
        uMouseVel: { value: 0 },
        uMouseActive: { value: 0 },
        uPulseOrigin: { value: new THREE.Vector3(0, 0, 0) },
        uPulseAge: { value: 10 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mainPoints = new THREE.Points(mainData.geometry, mainMat);
    mainPoints.frustumCulled = false;
    root.add(mainPoints);

    // 2. Ultra-thin hairline architectural wireframe contours
    const hairlines = buildHairlineArchitecture();
    root.add(hairlines.wallLines, hairlines.roofLines, hairlines.doorLines, hairlines.exitLines);

    // 3. Sweeping electric-blue Gaussian laser sheet bar (Act 01)
    const laserBarGeo = new THREE.PlaneGeometry(0.18, 12.6);
    laserBarGeo.rotateX(-Math.PI / 2);
    const laserBarMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const laserBar = new THREE.Mesh(laserBarGeo, laserBarMat);
    laserBar.position.y = 0.09;
    root.add(laserBar);

    // 4. 4 Volumetric Photon-Particle CCTV FOV Cones
    const cones = buildCctvPhotonCones(isMobile);
    root.add(cones.group);

    // 5. Exit beacons (MAIN EXIT / NORTH EXIT)
    const exitBeaconGeo = new THREE.RingGeometry(0.45, 0.54, 32);
    const exitDisposables: Array<{ dispose: () => void }> = [exitBeaconGeo];
    const exitRings: THREE.Mesh[] = [];
    for (const eb of EXIT_BEACONS) {
      const m = new THREE.MeshBasicMaterial({
        color: '#10b981',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      exitDisposables.push(m);
      exitBeaconMatsRef.current[eb.id] = m;
      const ring = new THREE.Mesh(exitBeaconGeo, m);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(eb.outside[0], 0.06, eb.outside[1]);
      root.add(ring);
      exitRings.push(ring);
    }

    // 6. Subtle hazard floor border ring (Act 04)
    const hazardRingGeo = new THREE.PlaneGeometry(1, 1);
    const hazardRingMat = new THREE.MeshBasicMaterial({
      color: '#ff3b30',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hazardRing = new THREE.Mesh(hazardRingGeo, hazardRingMat);
    hazardRing.rotation.x = -Math.PI / 2;
    const initZone = ROOM_ZONES.find((z) => z.id === stateRef.current.activeHazardRoom);
    if (initZone) {
      hazardRing.position.set(initZone.center[0], 0.05, initZone.center[1]);
      hazardRing.scale.set(initZone.xMax - initZone.xMin - 0.3, initZone.zMax - initZone.zMin - 0.3, 1);
    }
    root.add(hazardRing);
    hazardRingRef.current = hazardRing;

    // 7. 6,000-particle Buoyant Fire, Ember & Smoke convection emitter (Act 04)
    const fireSys = buildFireConvectionSystem(isMobile);
    const originVec = fireSys.material.uniforms.uOrigin.value as THREE.Vector3;
    fireOriginRef.current = originVec;
    if (initZone) originVec.set(initZone.center[0], 0.02, initZone.center[1]);
    root.add(fireSys.points);

    // 8. 5,000-particle Liquid-Light Dijkstra Evacuation Flow Stream (Act 04)
    const initSol = solveEvacuationRoutes(stateRef.current.activeHazardRoom);
    const flowGeo = buildDijkstraFlowGeometry(initSol.routes, isMobile);
    const flowMat = new THREE.ShaderMaterial({
      vertexShader: FLOW_VERTEX_SHADER,
      fragmentShader: FLOW_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uStatic: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: dpr },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const flowPoints = new THREE.Points(flowGeo, flowMat);
    flowPoints.frustumCulled = false;
    flowPointsRef.current = flowPoints;
    root.add(flowPoints);

    // 9. Expanding acoustic speaker shockwave rings (Act 04)
    const speakerGeo = new THREE.RingGeometry(0.4, 0.45, 32);
    const speakerDisposables: Array<{ dispose: () => void }> = [speakerGeo];
    const speakerRings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];
    for (let i = 0; i < SPEAKER_POSITIONS.length; i++) {
      const sp = SPEAKER_POSITIONS[i];
      const mat = new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      speakerDisposables.push(mat);
      const mesh = new THREE.Mesh(speakerGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(sp.pos[0], 2.75, sp.pos[1]);
      root.add(mesh);
      speakerRings.push({ mesh, mat, phase: i * 0.25 });
    }

    // 10. Dual-Laptop Cat6 LAN streaming packet arc (Act 05)
    const lanArc = buildLanPacketArc(isMobile);
    root.add(lanArc.points);

    // Raycaster pointer projection onto XZ ground plane (y = 1.0)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(99, 99);
    const hitPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.0);
    const hitPoint = new THREE.Vector3();
    const prevHit = new THREE.Vector3();
    let pointerActive = false;
    let smoothMouseVel = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerNdc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerNdc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
      pointerActive = true;
    };
    const handlePointerLeave = () => {
      pointerActive = false;
    };
    const handlePointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('button, a, input, dialog')) return;
      pointerNdc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerNdc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(hitPlane, hitPoint)) {
        manualPulseRef.current = { startTime: performance.now(), origin: hitPoint.clone() };
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });

    const handleResize = () => {
      if (!renderer || !container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL rendering context was lost.');
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // Animation loop
    let rafId = 0;
    let disposed = false;
    const mountTime = performance.now();
    let lastTime = mountTime;
    let elapsed = 0;
    let smoothProgress = stateRef.current.scrollProgress;
    const camPosVec = new THREE.Vector3();
    const camTargetVec = new THREE.Vector3();

    onReadyRef.current?.();

    const renderFrame = (now: number) => {
      if (disposed || !renderer) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const staticMode = s.reducedMotion || s.motionPaused;
      if (!staticMode) elapsed += dt;

      // Mount condensation intro (0 -> 1 over 1.4s; instant 1 under reduced motion)
      const introProgress = staticMode ? 1.0 : smoothstep(0.0, 1.45, (now - mountTime) / 1000);

      // Smooth scroll lerp (stepped snap under reduced motion)
      if (s.reducedMotion) {
        smoothProgress = Math.round(s.scrollProgress * 6) / 6;
      } else {
        smoothProgress += (s.scrollProgress - smoothProgress) * Math.min(1, dt * 6.8);
      }
      const p = clamp01(smoothProgress);

      // Viewport-aware camera choreography
      const mobileView = (container.clientWidth || window.innerWidth) < 1024;
      sampleKeyframes(mobileView ? CAM_POS_MOBILE : CAM_POS_DESKTOP, p, camPosVec);
      sampleKeyframes(mobileView ? CAM_TARGET_MOBILE : CAM_TARGET_DESKTOP, p, camTargetVec);

      const gentleOrbit = staticMode ? 0 : Math.sin(elapsed * 0.22) * 0.55;
      camera.position.set(camPosVec.x + gentleOrbit, camPosVec.y, camPosVec.z);
      camera.lookAt(camTargetVec);

      // Raycast pointer onto XZ plane for live vortex physics
      if (pointerActive && !staticMode) {
        raycaster.setFromCamera(pointerNdc, camera);
        if (raycaster.ray.intersectPlane(hitPlane, hitPoint)) {
          const vel = hitPoint.distanceTo(prevHit) / Math.max(dt, 0.016);
          prevHit.copy(hitPoint);
          smoothMouseVel += (Math.min(4.0, vel * 0.14) - smoothMouseVel) * Math.min(1, dt * 10);
          mainMat.uniforms.uMouse3D.value.lerp(hitPoint, Math.min(1, dt * 12));
          mainMat.uniforms.uMouseActive.value = Math.min(1, mainMat.uniforms.uMouseActive.value + dt * 5);
        }
      } else {
        mainMat.uniforms.uMouseActive.value = Math.max(0, mainMat.uniforms.uMouseActive.value - dt * 4);
        smoothMouseVel *= 0.9;
      }
      mainMat.uniforms.uMouseVel.value = smoothMouseVel;

      // Laser sweep (Act 01 continuous or on-demand Hero scan)
      let manualScanT = -1;
      if (manualScanRef.current.active) {
        const st = (now - manualScanRef.current.startTime) / 1450;
        if (st >= 1) {
          manualScanRef.current.active = false;
          onScanCompleteRef.current?.();
        } else {
          manualScanT = st;
        }
      }
      const inScanAct = p > 0.09 && p < 0.25;
      const laserStrength = manualScanT >= 0
        ? 1.0
        : inScanAct
          ? smoothstep(0.09, 0.135, p) * (1 - smoothstep(0.215, 0.25, p))
          : 0.0;
      const laserX = manualScanT >= 0
        ? lerp(-8.2, 8.2, manualScanT)
        : staticMode
          ? 0.2
          : lerp(-8.2, 8.2, (elapsed * 0.34) % 1);

      laserBar.position.x = laserX;
      laserBarMat.opacity = laserStrength * 0.85;

      // Update Main GLSL Uniforms
      mainMat.uniforms.uTime.value = elapsed;
      mainMat.uniforms.uProgress.value = p;
      mainMat.uniforms.uIntro.value = introProgress;
      mainMat.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
      mainMat.uniforms.uLaserX.value = laserX;
      mainMat.uniforms.uLaserStrength.value = laserStrength;
      mainMat.uniforms.uThreatMode.value = s.threatSimMode === 'false_alarm' ? 1.0 : s.threatSimMode === 'confirmed_threat' ? 2.0 : 0.0;
      mainMat.uniforms.uComputeMode.value = s.computeMode === 'standalone' ? 0.0 : s.computeMode === 'failover' ? 2.0 : 1.0;

      const pulseAge = (now - manualPulseRef.current.startTime) / 1000;
      mainMat.uniforms.uPulseOrigin.value.copy(manualPulseRef.current.origin);
      mainMat.uniforms.uPulseAge.value = pulseAge >= 0 && pulseAge < 3.2 ? pulseAge : 10.0;

      // Hairlines track act state subtly for crisp legibility
      const isFlat = p > 0.1 && p < 0.22;
      const wallScaleY = isFlat ? 0.025 : p < 0.33 ? lerp(0.025, 1.0, smoothstep(0.19, 0.32, p)) : 1.0;
      hairlines.wallLines.scale.y = wallScaleY;
      hairlines.doorLines.scale.y = wallScaleY;
      hairlines.exitLines.scale.y = wallScaleY;
      const roofVis = Math.max(1 - smoothstep(0.03, 0.12, p), smoothstep(0.89, 0.98, p));
      hairlines.roofLines.visible = roofVis > 0.04;
      (hairlines.roofLines.material as THREE.LineBasicMaterial).opacity = 0.28 * roofVis;

      // CCTV Volumetric Photon Cones (Act 02 -> Act 05)
      const coneOpacity = smoothstep(0.24, 0.35, p) * (1 - smoothstep(0.86, 0.95, p)) * 0.88;
      const inCascade = p >= 0.42 && p < 0.59;
      const inEvac = p >= 0.57 && p < 0.87;
      for (const cm of cones.materials) {
        cm.mat.uniforms.uTime.value = elapsed;
        cm.mat.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
        let targetCol = COL_CYAN;
        let op = coneOpacity;
        if (inEvac && cm.roomId === s.activeHazardRoom) {
          targetCol = COL_CRIMSON;
          op = Math.max(coneOpacity, 0.98);
        } else if (inCascade && cm.roomId === 'KITCHEN' && s.threatSimMode === 'false_alarm') {
          targetCol = COL_AMBER;
          op = 0.92;
        } else if (inCascade && cm.roomId === 'KITCHEN' && s.threatSimMode === 'confirmed_threat') {
          targetCol = COL_CRIMSON;
          op = 1.0;
        }
        cm.mat.uniforms.uColor.value.lerp(targetCol, staticMode ? 1 : Math.min(1, dt * 6));
        cm.mat.uniforms.uOpacity.value = op;
      }

      // Exit beacon rings pulse
      for (let i = 0; i < exitRings.length; i++) {
        const ring = exitRings[i];
        const pulse = staticMode ? 1.0 : 0.85 + Math.sin(elapsed * 2.5 + i * Math.PI) * 0.22;
        ring.scale.setScalar(pulse);
      }

      // Act 04 Fire Convection + Hazard Floor Glow + 5k Emerald Flow Stream
      const previewFire = inCascade && s.threatSimMode === 'confirmed_threat';
      const fireOpacity = previewFire
        ? 0.55
        : smoothstep(0.56, 0.64, p) * (1 - smoothstep(0.82, 0.89, p));
      if (previewFire) {
        const kz = ROOM_ZONES.find((z) => z.id === 'KITCHEN');
        if (kz && fireOriginRef.current) fireOriginRef.current.set(kz.center[0], 0.02, kz.center[1]);
      } else {
        const az = ROOM_ZONES.find((z) => z.id === s.activeHazardRoom);
        if (az && fireOriginRef.current) fireOriginRef.current.set(az.center[0], 0.02, az.center[1]);
      }
      fireSys.material.uniforms.uTime.value = elapsed;
      fireSys.material.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
      fireSys.material.uniforms.uOpacity.value = fireOpacity;
      hazardRingMat.opacity = fireOpacity * 0.14;
      mainMat.uniforms.uHazardActive.value = fireOpacity;

      // 5,000-particle Liquid-Light Dijkstra Flow
      const flowOpacity = smoothstep(0.57, 0.65, p) * (1 - smoothstep(0.85, 0.91, p));
      flowMat.uniforms.uTime.value = elapsed;
      flowMat.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
      flowMat.uniforms.uOpacity.value = flowOpacity;

      // Speaker alert rings
      const spkActive = p >= 0.59 && p <= 0.78;
      for (const sw of speakerRings) {
        if (spkActive) {
          const wt = staticMode ? 0.45 : (elapsed * 0.58 + sw.phase) % 1;
          sw.mesh.scale.setScalar(lerp(0.6, 4.8, wt));
          sw.mat.opacity = (1 - wt) * 0.36;
        } else {
          sw.mat.opacity = 0;
        }
      }

      // Act 05 Dual-Laptop Cat6 LAN packet arcs
      const lanOpacity = smoothstep(0.74, 0.81, p) * (1 - smoothstep(0.89, 0.95, p));
      lanArc.material.uniforms.uTime.value = elapsed;
      lanArc.material.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
      lanArc.material.uniforms.uMode.value = s.computeMode === 'standalone' ? 0.0 : s.computeMode === 'failover' ? 2.0 : 1.0;
      lanArc.material.uniforms.uOpacity.value = lanOpacity * 1.15;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('pointerdown', handlePointerDown);
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        mainData.geometry.dispose();
        mainMat.dispose();
        hairlines.dispose();
        laserBarGeo.dispose();
        laserBarMat.dispose();
        cones.dispose();
        fireSys.dispose();
        flowPoints.geometry.dispose();
        flowMat.dispose();
        hazardRingGeo.dispose();
        hazardRingMat.dispose();
        lanArc.dispose();
        for (const d of exitDisposables) d.dispose();
        for (const d of speakerDisposables) d.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      }
      flowPointsRef.current = null;
      fireOriginRef.current = null;
      hazardRingRef.current = null;
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none">
        <BuildingFallbackSvg
          activeHazardRoom={activeHazardRoom}
          showRoutes={scrollProgress >= 0.52}
          reason={webglError}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    />
  );
}

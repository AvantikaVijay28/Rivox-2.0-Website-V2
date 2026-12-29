import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  buildCctvPhotonCones,
  buildDijkstraFlowSystem,
  buildFireConvectionSystem,
  buildGroundDatumOverlay,
  buildHairlineArchitecture,
  buildLanPacketArc,
  buildMainArchitecturalParticles,
} from './particleFieldBuilder';
import { solveEvacuationRoutes } from './evacuationGraph';
import {
  BUILDING_DIMENSIONS,
  HAZARD_TOGGLE_LOCATIONS,
  ROOM_ZONES,
  SPEAKER_POSITIONS,
} from './canonicalBuilding';
import { BuildingFallbackSvg } from '../components/BuildingFallbackSvg';
import type {
  ComputeMode,
  HazardToggleId,
  ThreatPipelineType,
  ThreatSimMode,
} from '../types/rivox';

declare global {
  interface Window {
    __rivoxBounds?: {
      minX: number;
      maxX: number;
      minY: number;
      maxY: number;
      vw: number;
      vh: number;
      progress: number;
      watchdogTier: 0 | 1 | 2;
      particleCount: number;
    };
  }
}

interface ParticleTwinEngineProps {
  scrollProgress: number;
  activeHazards: HazardToggleId[];
  threatSimMode: ThreatSimMode;
  pipelineType: ThreatPipelineType;
  computeMode: ComputeMode;
  scanTriggerCount: number;
  reducedMotion: boolean;
  motionPaused: boolean;
  onReady?: () => void;
  onScanComplete?: () => void;
  onShockwave?: () => void;
}

const MAIN_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aPosChaos;
  attribute vec3 aPosBlueprint;
  attribute vec3 aPosTwin3D;
  attribute vec3 aPosCascade;
  attribute vec3 aPosTactical;
  attribute vec3 aColor;
  attribute float aRole;
  attribute vec4 aRandom;

  uniform float uTime;
  uniform float uProgress;
  uniform float uIntro;
  uniform float uStatic;
  uniform float uPixelRatio;
  uniform float uLaserX;
  uniform float uLaserStrength;
  uniform float uThreatMode;
  uniform float uPipelineType;
  uniform float uComputeMode;
  uniform float uEvacFocus;     // 0..1 dims non-hazard wall dust in Act 04 so fire + routes pop
  uniform vec3 uMouse3D;
  uniform float uMouseVel;
  uniform float uMouseActive;
  uniform vec3 uPulseOrigin;
  uniform float uPulseAge;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vDepth;

  vec3 curlField(vec3 p, float t) {
    float s1 = sin(p.y * 0.42 + t * 0.65) + cos(p.z * 0.37 - t * 0.52);
    float s2 = sin(p.z * 0.45 + t * 0.58) + cos(p.x * 0.41 + t * 0.49);
    float s3 = sin(p.x * 0.39 - t * 0.61) + cos(p.y * 0.44 + t * 0.54);
    return vec3(s1, s2, s3) * 0.5;
  }

  float staggerMix(float t, float mass) {
    float delay = mass * 0.28;
    float local = clamp((t - delay) / (1.0 - 0.28), 0.0, 1.0);
    return local * local * (3.0 - 2.0 * local);
  }

  void main() {
    float mass = aRandom.y;
    float p = clamp(uProgress, 0.0, 1.0);
    float isStatic = uStatic;

    vec3 target = aPosTwin3D;
    float chaosMix = 0.0;

    if (p < 0.21) {
      float t = staggerMix(smoothstep(0.03, 0.14, p), mass);
      target = mix(aPosTwin3D, aPosBlueprint, t);
      chaosMix = (1.0 - uIntro) * 0.9;
    } else if (p < 0.37) {
      float t = staggerMix(smoothstep(0.25, 0.36, p), mass);
      target = mix(aPosBlueprint, aPosTwin3D, t);
    } else if (p < 0.56) {
      float t = staggerMix(smoothstep(0.41, 0.495, p), mass);
      target = mix(aPosTwin3D, aPosCascade, t);
    } else if (p < 0.72) {
      float t = staggerMix(smoothstep(0.56, 0.64, p), mass);
      target = mix(aPosCascade, aPosTwin3D, t);
    } else if (p < 0.9) {
      float t = staggerMix(smoothstep(0.79, 0.86, p), mass);
      target = mix(aPosTwin3D, aPosTactical, t);
    } else {
      float t = staggerMix(smoothstep(0.91, 0.98, p), mass);
      target = mix(aPosTactical, aPosTwin3D, t);
    }

    vec3 pos = mix(target, aPosChaos, chaosMix);
    vec3 col = aColor;
    float alpha = 0.96;
    float sizeBoost = 1.0;

    // Slight Act 04 focus dimming strictly on wall dust (role 0) & floor dust (role 5)
    if (aRole < 0.5) {
      alpha *= mix(1.0, 0.56, uEvacFocus);
    }

    // Brighten doors (1), windows (2), and exits (3) so they are unmistakably pointable
    if (aRole > 0.5 && aRole < 3.5) {
      sizeBoost = 1.18;
      alpha = 1.0;
    }

    float sieveWeight = smoothstep(0.43, 0.495, p) * (1.0 - smoothstep(0.57, 0.63, p));

    // Inner Neural Verifier Sieve Rings (role == 8)
    if (aRole > 7.5 && aRole < 8.5) {
      if (sieveWeight > 0.01) {
        float spin = (isStatic > 0.5 ? 0.0 : uTime * (uThreatMode > 1.5 ? 1.55 : 0.42)) * (0.6 + mass * 0.8);
        float c = cos(spin), s = sin(spin);
        pos.xz = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);

        if (uThreatMode > 0.5 && uThreatMode < 1.5) {
          float disp = 0.85 + (isStatic > 0.5 ? 0.35 : sin(uTime * 2.1 + aRandom.x) * 0.5 + 0.5) * 1.9;
          pos.xz *= 1.0 + disp * 0.25;
          pos.y += disp * 0.55;
          col = mix(vec3(1.0, 0.68, 0.08), vec3(0.75, 0.82, 0.92), smoothstep(0.2, 0.9, mass));
          alpha = mix(0.92, 0.42, mass);
        } else if (uThreatMode > 1.5) {
          pos.xz *= 0.48 + 0.08 * sin(uTime * 3.0 + aRandom.x);
          pos.y = mix(pos.y, 5.2, 0.45);
          col = mix(vec3(1.0, 0.24, 0.19), vec3(1.0, 0.78, 0.55), 0.25 * sin(uTime * 5.0 + aRandom.x) + 0.25);
          sizeBoost = 1.52;
          alpha = 1.0;
        } else {
          col = uPipelineType > 0.5 ? vec3(0.22, 0.92, 1.0) : vec3(0.2, 0.82, 1.0);
          alpha = 0.95;
        }
      } else {
        alpha = 0.14;
      }
    }

    // Outer CPU MOG2 Motion-Spike Gate Ring (role == 9)
    if (aRole > 8.5) {
      if (sieveWeight > 0.01 && uPipelineType > 0.5) {
        float spin = isStatic > 0.5 ? 0.0 : -uTime * 0.55;
        float c = cos(spin), s = sin(spin);
        pos.xz = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);
        pos.y += isStatic > 0.5 ? 0.0 : sin(uTime * 2.4 + aRandom.x * 4.0) * 0.14;
        col = uThreatMode > 1.5 ? vec3(1.0, 0.44, 0.24) : vec3(1.0, 0.72, 0.16);
        alpha = 0.95;
        sizeBoost = 1.28;
      } else {
        alpha = 0.06;
      }
    }

    // Node 1 & Node 2 Edge Compute Clusters (roles 6 & 7) appear cleanly in Act 05 only
    if (aRole > 5.5 && aRole < 7.5) {
      float nodeVis = smoothstep(0.74, 0.82, p) * (1.0 - smoothstep(0.92, 0.97, p));
      if (nodeVis < 0.01) {
        alpha = 0.0;
      } else if (aRole > 6.5) {
        if (uComputeMode < 0.5) {
          col = vec3(0.28, 0.36, 0.48);
          alpha = 0.28 * nodeVis;
        } else if (uComputeMode > 1.5) {
          vec3 away = normalize(pos - vec3(11.4, 2.0, -0.8) + vec3(0.001));
          pos += away * (1.0 + mass * 1.8);
          col = vec3(1.0, 0.56, 0.1);
          alpha = 0.62 * nodeVis;
        } else {
          col = vec3(0.16, 0.9, 1.0);
          alpha = nodeVis;
          sizeBoost = 1.32;
        }
      } else {
        alpha *= nodeVis;
      }
    }

    // Vaulted roof lifts softly during cutaway acts
    if (aRole > 3.5 && aRole < 4.5) {
      float showRoof = max(1.0 - smoothstep(0.03, 0.12, p), smoothstep(0.9, 0.98, p));
      alpha *= showRoof * 0.96;
      if (showRoof < 0.98 && p < 0.5) pos.y += (1.0 - showRoof) * 3.0;
    }

    // Act 01 Gaussian laser wave sweep physically lifts visible architectural particles
    if (uLaserStrength > 0.01 && alpha > 0.01) {
      float distX = abs(pos.x - uLaserX);
      float band = exp(-distX * distX * 0.58) * uLaserStrength;
      pos.y += band * (1.1 + mass * 0.55);
      sizeBoost += band * 1.35;
      vec3 scanTint = vec3(0.24, 0.78, 1.0);
      if (aRole > 0.5 && aRole < 1.5) scanTint = vec3(1.0, 0.76, 0.18);
      else if (aRole > 1.5 && aRole < 2.5) scanTint = vec3(0.24, 0.96, 1.0);
      else if (aRole > 2.5 && aRole < 3.5) scanTint = vec3(0.14, 0.95, 0.65);
      col = mix(col, scanTint, band * 0.92);
      alpha = min(1.0, alpha + band * 0.45);
    }

    // Gentle curl-noise turbulence
    if (isStatic < 0.5) {
      float turbScale = chaosMix * 1.65 + (aRole > 4.5 && aRole < 5.5 ? 0.01 : 0.024) * (0.4 + aRandom.w * 0.8);
      pos += curlField(pos, uTime * 0.72 + aRandom.x * 0.12) * turbScale;
    }

    // Interactive pointer repulsion & swirl vortex
    if (uMouseActive > 0.01 && isStatic < 0.5) {
      vec3 delta = pos - uMouse3D;
      float dist = length(delta.xz);
      float radius = 3.5;
      if (dist < radius && abs(delta.y) < 5.0) {
        float falloff = smoothstep(radius, 0.0, dist);
        vec2 dirXZ = delta.xz / max(0.05, dist);
        vec2 tangentXZ = vec2(-dirXZ.y, dirXZ.x);
        float push = falloff * (0.72 + min(1.3, uMouseVel * 0.4));
        pos.xz += dirXZ * push + tangentXZ * falloff * 0.36;
        pos.y += falloff * 0.48;
        col = mix(col, vec3(0.45, 0.88, 1.0), falloff * 0.55);
        sizeBoost += falloff * 0.45;
      }
    }

    // Click / CTA radial impulse shockwave
    if (uPulseAge >= 0.0 && uPulseAge < 3.2 && isStatic < 0.5) {
      float waveRadius = uPulseAge * 11.8;
      float distP = length(pos.xz - uPulseOrigin.xz);
      float ring = exp(-pow(distP - waveRadius, 2.0) * 0.32) * (1.0 - uPulseAge / 3.2);
      pos.y += ring * 1.25;
      col = mix(col, vec3(0.55, 0.94, 1.0), ring * 0.9);
      sizeBoost += ring * 1.15;
    }

    if (aRole > 4.5 && aRole < 5.5) alpha *= mix(0.54, 0.28, uEvacFocus);
    if (alpha <= 0.005) {
      vAlpha = 0.0;
      gl_PointSize = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vColor = col;
    vAlpha = alpha;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vDepth = -mvPosition.z;
    // Silky, crisp optical point sizing tuned for imposing close-up framing (~10% finer)
    float basePt = 35.5 * aRandom.z * sizeBoost * uPixelRatio;
    gl_PointSize = clamp(basePt / max(1.0, vDepth), 1.25, 6.8);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const MAIN_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vDepth;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float halo = smoothstep(0.5, 0.04, d);
    float core = smoothstep(0.28, 0.0, d);
    // Very gentle depth falloff so the FAR side of the mall stays vivid & pointable
    float depthAtten = 0.78 + 0.22 * smoothstep(72.0, 14.0, vDepth);
    // Gently cap per-particle luminance so additive stacking never fogs #05070c under selective bloom
    vec3 finalCol = min(vColor * 0.96 + vec3(0.34) * core, vec3(1.08));
    gl_FragColor = vec4(finalCol, halo * vAlpha * depthAtten);
  }
`;

const FLOW_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aSegA;
  attribute vec3 aSegB;
  attribute vec4 aFlowMeta;
  uniform float uTime;
  uniform float uStatic;
  uniform float uPixelRatio;
  varying float vEdgeFade;
  void main() {
    float t = uStatic > 0.5 ? aFlowMeta.x : fract(aFlowMeta.x + uTime * aFlowMeta.w);
    vec3 pos = mix(aSegA, aSegB, t);
    pos.x += aFlowMeta.y;
    pos.y += aFlowMeta.z + (uStatic > 0.5 ? 0.0 : sin(t * 6.283 + aFlowMeta.x * 10.0) * 0.06);
    pos.z += aFlowMeta.y * 0.45;
    vEdgeFade = smoothstep(0.0, 0.1, t) * smoothstep(1.0, 0.9, t);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp((48.0 * uPixelRatio) / max(1.0, -mv.z), 1.8, 9.5);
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
    float core = smoothstep(0.26, 0.0, d);
    vec3 col = mix(vec3(0.08, 0.92, 0.6), vec3(0.88, 1.0, 0.95), core);
    gl_FragColor = vec4(col, soft * (0.62 + 0.38 * vEdgeFade) * uOpacity);
  }
`;

function clamp01(v: number): number { return Math.max(0, Math.min(1, v)); }
function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}
function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }

function sampleKeyframes(kf: Array<{ p: number; v: [number, number, number] }>, p: number, out: THREE.Vector3) {
  if (p <= kf[0].p) { out.set(...kf[0].v); return; }
  for (let i = 0; i < kf.length - 1; i++) {
    if (p <= kf[i + 1].p) {
      const t = smoothstep(kf[i].p, kf[i + 1].p, p);
      out.set(lerp(kf[i].v[0], kf[i + 1].v[0], t), lerp(kf[i].v[1], kf[i + 1].v[1], t), lerp(kf[i].v[2], kf[i + 1].v[2], t));
      return;
    }
  }
  out.set(...kf[kf.length - 1].v);
}

function sampleScalarKeyframes(kf: Array<{ p: number; v: number }>, p: number): number {
  if (p <= kf[0].p) return kf[0].v;
  for (let i = 0; i < kf.length - 1; i++) {
    if (p <= kf[i + 1].p) {
      const t = smoothstep(kf[i].p, kf[i + 1].p, p);
      return lerp(kf[i].v, kf[i + 1].v, t);
    }
  }
  return kf[kf.length - 1].v;
}

// Imposing ~20-25% closer framing matching target bounds on 1440×900 (horizontal split via setViewOffset!)
const CAM_POS_DESKTOP: Array<{ p: number; v: [number, number, number] }> = [
  { p: 0.0, v: [5.0, 24.4, 19.8] },     // Act 00 Hero: ~63% W × ~66% H
  { p: 0.115, v: [0.0, 29.4, 3.4] },    // Act 01 Ingestion blueprint: ~64% W × ~65% H
  { p: 0.25, v: [0.0, 29.4, 3.4] },     // Hold crisp top-down framing through pinned Act 01
  { p: 0.335, v: [-5.2, 24.6, 19.6] },  // Act 02 6-Camera Mall Twin (LEFT): ~63% W × ~66% H
  { p: 0.38, v: [-5.2, 24.6, 19.6] },
  { p: 0.475, v: [5.0, 24.2, 19.5] },   // Act 03 Sieve + MOG2 Ring: ~64% W × ~67% H
  { p: 0.515, v: [5.0, 24.2, 19.5] },
  { p: 0.62, v: [4.6, 25.0, 18.8] },    // Act 04 Multi-Hazard & Dijkstra Flow: ~64% W × ~67% H
  { p: 0.76, v: [4.6, 25.0, 18.8] },    // Hold bold egress framing through pinned Act 04
  { p: 0.873, v: [0.0, 22.0, 12.6] },   // Act 05 Isometric Overview (centered): ~84% W × ~71% H
  { p: 1.0, v: [-2.8, 22.8, 15.2] },    // Act 06 Heroic Finale (centered): ~75% W × ~75% H
];

const CAM_TARGET_DESKTOP: Array<{ p: number; v: [number, number, number] }> = [
  { p: 0.0, v: [0.0, 1.4, 0.0] },
  { p: 0.115, v: [0.0, 0.0, 0.0] },
  { p: 0.25, v: [0.0, 0.0, 0.0] },
  { p: 0.335, v: [0.0, 1.3, 0.0] },
  { p: 0.38, v: [0.0, 1.3, 0.0] },
  { p: 0.475, v: [0.0, 1.5, 0.0] },
  { p: 0.515, v: [0.0, 1.5, 0.0] },
  { p: 0.62, v: [0.0, 1.0, 0.0] },
  { p: 0.76, v: [0.0, 1.0, 0.0] },
  { p: 0.873, v: [0.0, 0.0, 0.0] },
  { p: 1.0, v: [0.0, 1.0, 0.0] },
];

// Normalized screen-X offset fraction (+shifts 3D RIGHT for Left-Text acts, -shifts LEFT for Right-Text Act 02)
const VIEW_OFFSET_X_DESKTOP: Array<{ p: number; v: number }> = [
  { p: 0.0, v: 0.184 },   // Act 00 Hero
  { p: 0.115, v: 0.168 }, // Act 01 Ingestion (20-32px gap, fits inside ~98% right edge!)
  { p: 0.25, v: 0.168 },
  { p: 0.335, v: -0.184 }, // Act 02 Twin (Right-aligned copy!)
  { p: 0.38, v: -0.184 },
  { p: 0.475, v: 0.184 }, // Act 03 Cascade
  { p: 0.515, v: 0.184 },
  { p: 0.62, v: 0.184 },  // Act 04 Evacuation
  { p: 0.76, v: 0.184 },
  { p: 0.873, v: 0.0 },   // Act 05 Search centered
  { p: 1.0, v: 0.0 },     // Act 06 Finale centered
];

const CAM_POS_MOBILE: Array<{ p: number; v: [number, number, number] }> = [
  { p: 0.0, v: [33.5, 33.5, 54.0] },    // ~96% W taller dramatic angle above Hero copy
  { p: 0.132, v: [0.0, 62.0, 20.0] },
  { p: 0.37, v: [-36.5, 31.0, 58.0] },
  { p: 0.503, v: [36.5, 31.0, 58.0] },
  { p: 0.635, v: [26.0, 44.0, 52.0] },
  { p: 0.873, v: [0.0, 64.0, 36.0] },
  { p: 1.0, v: [-34.5, 30.0, 57.5] },
];

const CAM_TARGET_MOBILE: Array<{ p: number; v: [number, number, number] }> = [
  { p: 0.0, v: [0.0, -8.5, 0.0] },
  { p: 0.132, v: [0.0, 0.0, -5.5] },
  { p: 0.37, v: [0.0, -6.5, 0.0] },
  { p: 0.503, v: [0.0, -3.5, 0.0] },
  { p: 0.635, v: [0.0, -6.5, 0.0] },
  { p: 0.873, v: [0.0, 0.0, -4.5] },
  { p: 1.0, v: [0.0, -6.0, 0.0] },
];

// Mall 8 world corners for exact screen bounding box & auto-pullback fit check
const MALL_CORNERS = [
  new THREE.Vector3(-BUILDING_DIMENSIONS.width / 2 - 0.5, 0, -BUILDING_DIMENSIONS.depth / 2 - 0.5),
  new THREE.Vector3(BUILDING_DIMENSIONS.width / 2 + 0.5, 0, -BUILDING_DIMENSIONS.depth / 2 - 0.5),
  new THREE.Vector3(-BUILDING_DIMENSIONS.width / 2 - 0.5, 0, BUILDING_DIMENSIONS.depth / 2 + 0.5),
  new THREE.Vector3(BUILDING_DIMENSIONS.width / 2 + 0.5, 0, BUILDING_DIMENSIONS.depth / 2 + 0.5),
  new THREE.Vector3(-BUILDING_DIMENSIONS.width / 2 - 0.5, BUILDING_DIMENSIONS.wallHeight, -BUILDING_DIMENSIONS.depth / 2 - 0.5),
  new THREE.Vector3(BUILDING_DIMENSIONS.width / 2 + 0.5, BUILDING_DIMENSIONS.wallHeight, -BUILDING_DIMENSIONS.depth / 2 - 0.5),
  new THREE.Vector3(-BUILDING_DIMENSIONS.width / 2 - 0.5, BUILDING_DIMENSIONS.wallHeight, BUILDING_DIMENSIONS.depth / 2 + 0.5),
  new THREE.Vector3(BUILDING_DIMENSIONS.width / 2 + 0.5, BUILDING_DIMENSIONS.wallHeight, BUILDING_DIMENSIONS.depth / 2 + 0.5),
];

const COL_CYAN = new THREE.Color('#22d3ee');
const COL_AMBER = new THREE.Color('#f59e0b');
const COL_CRIMSON = new THREE.Color('#ff3b30');

export function ParticleTwinEngine({
  scrollProgress,
  activeHazards,
  threatSimMode,
  pipelineType,
  computeMode,
  scanTriggerCount,
  reducedMotion,
  motionPaused,
  onReady,
  onScanComplete,
  onShockwave,
}: ParticleTwinEngineProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const stateRef = useRef({
    scrollProgress,
    activeHazards,
    threatSimMode,
    pipelineType,
    computeMode,
    reducedMotion,
    motionPaused,
  });
  stateRef.current = {
    scrollProgress,
    activeHazards,
    threatSimMode,
    pipelineType,
    computeMode,
    reducedMotion,
    motionPaused,
  };

  const onReadyRef = useRef(onReady); onReadyRef.current = onReady;
  const onScanCompleteRef = useRef(onScanComplete); onScanCompleteRef.current = onScanComplete;
  const onShockwaveRef = useRef(onShockwave); onShockwaveRef.current = onShockwave;

  const manualPulseRef = useRef<{ startTime: number; origin: THREE.Vector3 }>({
    startTime: -10000,
    origin: new THREE.Vector3(0, 0, 0),
  });
  const manualScanRef = useRef<{ active: boolean; startTime: number }>({ active: false, startTime: 0 });
  const prevScanRef = useRef(scanTriggerCount);

  const flowPointsRef = useRef<THREE.Points | null>(null);
  const guideContainerRef = useRef<THREE.Group | null>(null);
  const guideDisposeRef = useRef<(() => void) | null>(null);
  const flowCountRef = useRef(0);
  const fireMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const isMobileRef = useRef(false);
  const hazardOverlaysRef = useRef<THREE.Mesh[]>([]);
  const watchdogTierRef = useRef<0 | 1 | 2>(0);

  useEffect(() => {
    if (scanTriggerCount > prevScanRef.current) {
      prevScanRef.current = scanTriggerCount;
      manualScanRef.current = { active: true, startTime: performance.now() };
      manualPulseRef.current = { startTime: performance.now(), origin: new THREE.Vector3(0, 0, 0) };
    }
  }, [scanTriggerCount]);

  // Rebuild multi-hazard fire origins, overlays, 10.5k emerald flow & guide lines
  useEffect(() => {
    const solution = solveEvacuationRoutes(activeHazards);

    const fMat = fireMatRef.current;
    if (fMat) {
      const origins = fMat.uniforms.uOrigins.value as THREE.Vector3[];
      fMat.uniforms.uOriginCount.value = Math.min(4, activeHazards.length);
      for (let i = 0; i < 4; i++) {
        const hId = activeHazards[i];
        if (hId) {
          const [hx, hz] = HAZARD_TOGGLE_LOCATIONS[hId].pos;
          origins[i].set(hx, 0.02, hz);
        }
      }
    }

    const overlays = hazardOverlaysRef.current;
    for (let i = 0; i < overlays.length; i++) {
      const mesh = overlays[i];
      const hId = activeHazards[i];
      if (!hId) { mesh.visible = false; continue; }
      mesh.visible = true;
      const spec = HAZARD_TOGGLE_LOCATIONS[hId];
      const z = spec.zoneId ? ROOM_ZONES.find((r) => r.id === spec.zoneId) : undefined;
      if (z) {
        mesh.position.set(z.center[0], 0.05, z.center[1]);
        mesh.scale.set(z.xMax - z.xMin - 0.3, z.zMax - z.zMin - 0.3, 1);
      } else {
        mesh.position.set(spec.pos[0], 0.05, spec.pos[1]);
        mesh.scale.set(3.0, 1.4, 1);
      }
    }

    const flowPts = flowPointsRef.current;
    const guideContainer = guideContainerRef.current;
    if (flowPts && guideContainer) {
      const oldGeo = flowPts.geometry;
      guideDisposeRef.current?.();
      guideContainer.clear();

      const next = buildDijkstraFlowSystem(solution.routes, isMobileRef.current);
      flowCountRef.current = next.particleCount;
      if (watchdogTierRef.current === 2 && next.particleCount > 0) {
        next.flowGeo.setDrawRange(0, Math.floor(next.particleCount * 0.65));
      }
      flowPts.geometry = next.flowGeo;
      guideContainer.add(next.guideGroup);
      guideDisposeRef.current = next.disposeGuides;
      oldGeo.dispose();
    }
  }, [activeHazards]);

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
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Use scene.background so Three.js writes true linear #05070c into HalfFloat composer buffers
    // (avoiding WebGLRenderer.clear's double sRGB encoding that turned Tier 0 sky into #29313f).
    scene.background = new THREE.Color('#05070c');
    scene.fog = new THREE.FogExp2('#05070c', 0.0052);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 220);
    camera.position.set(18.5, 13.5, 29.0);

    // Restrained Selective Bloom (high threshold + OutputPass keeps #05070c pure obsidian!)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let outputPass: OutputPass | null = null;
    let bloomEnabled = !stateRef.current.reducedMotion;
    try {
      composer = new EffectComposer(renderer);
      const renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.22, 0.28, 0.78);
      // Cap HDR spikes from additively stacked particles BEFORE Gaussian mipmap blur
      // so selective LiDAR bloom never washes out the #05070c obsidian sky.
      bloomPass.materialHighPassFilter.fragmentShader =
        bloomPass.materialHighPassFilter.fragmentShader.replace(
          'gl_FragColor = mix( outputColor, texel, alpha );',
          'vec4 cappedTexel = vec4( min( texel.rgb, vec3( 1.15 ) ), 1.0 ); gl_FragColor = mix( outputColor, cappedTexel, alpha );'
        );
      bloomPass.materialHighPassFilter.needsUpdate = true;
      outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
      composer.setPixelRatio(dpr);
      composer.setSize(width, height);
    } catch {
      bloomEnabled = false;
      composer = null;
    }

    const root = new THREE.Group();
    scene.add(root);

    // 1. Main 100k desktop / 30k mobile GPU Architectural LiDAR particles
    const mainData = buildMainArchitecturalParticles(isMobile);
    const mainMat = new THREE.ShaderMaterial({
      vertexShader: MAIN_VERTEX_SHADER,
      fragmentShader: MAIN_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: stateRef.current.scrollProgress },
        uIntro: { value: stateRef.current.reducedMotion ? 1.0 : 0.25 },
        uStatic: { value: stateRef.current.reducedMotion ? 1.0 : 0.0 },
        uPixelRatio: { value: dpr },
        uLaserX: { value: -10.5 },
        uLaserStrength: { value: 0 },
        uThreatMode: { value: 0 },
        uPipelineType: { value: 0 },
        uComputeMode: { value: 1 },
        uEvacFocus: { value: 0 },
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

    // 2. Crisp hairline wireframe contours + subtle ground architectural datum ring
    const hairlines = buildHairlineArchitecture();
    root.add(hairlines.wallLines, hairlines.roofLines, hairlines.doorLines, hairlines.exitLines);
    const groundDatum = buildGroundDatumOverlay();
    root.add(groundDatum.lines);

    // 3. Sweeping laser bar (Act 01)
    const laserBarGeo = new THREE.PlaneGeometry(0.24, 14.0);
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

    // 4. 6 Volumetric CCTV Photon Cones (originating cleanly from wall corners)
    const cones = buildCctvPhotonCones(isMobile);
    root.add(cones.group);

    // 5. Pool of 4 hazard zone floor glow planes
    const hazardPlaneGeo = new THREE.PlaneGeometry(1, 1);
    const hazardPlaneMat = new THREE.MeshBasicMaterial({
      color: '#ff3b30',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hazardOverlays: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(hazardPlaneGeo, hazardPlaneMat);
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      root.add(m);
      hazardOverlays.push(m);
    }
    hazardOverlaysRef.current = hazardOverlays;

    // 7. Multi-origin Buoyant Fire/Ember/Smoke emitter (7,200 desktop)
    const fireSys = buildFireConvectionSystem(isMobile);
    fireMatRef.current = fireSys.material;
    root.add(fireSys.points);

    // 8. 10,500-particle continuous Emerald Dijkstra stream + rounded core guide lines & chevrons
    const initSol = solveEvacuationRoutes(stateRef.current.activeHazards);
    const flowData = buildDijkstraFlowSystem(initSol.routes, isMobile);
    flowCountRef.current = flowData.particleCount;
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
    const flowPoints = new THREE.Points(flowData.flowGeo, flowMat);
    flowPoints.frustumCulled = false;
    flowPointsRef.current = flowPoints;
    root.add(flowPoints);

    const guideContainer = new THREE.Group();
    guideContainer.add(flowData.guideGroup);
    guideContainerRef.current = guideContainer;
    guideDisposeRef.current = flowData.disposeGuides;
    root.add(guideContainer);

    // Seed initial hazard overlays & origins
    const initOrigins = fireSys.material.uniforms.uOrigins.value as THREE.Vector3[];
    fireSys.material.uniforms.uOriginCount.value = Math.min(4, stateRef.current.activeHazards.length);
    for (let i = 0; i < 4; i++) {
      const hId = stateRef.current.activeHazards[i];
      if (!hId) { hazardOverlays[i].visible = false; continue; }
      const spec = HAZARD_TOGGLE_LOCATIONS[hId];
      initOrigins[i].set(spec.pos[0], 0.02, spec.pos[1]);
      hazardOverlays[i].visible = true;
      const z = spec.zoneId ? ROOM_ZONES.find((r) => r.id === spec.zoneId) : undefined;
      if (z) {
        hazardOverlays[i].position.set(z.center[0], 0.05, z.center[1]);
        hazardOverlays[i].scale.set(z.xMax - z.xMin - 0.3, z.zMax - z.zMin - 0.3, 1);
      } else {
        hazardOverlays[i].position.set(spec.pos[0], 0.05, spec.pos[1]);
        hazardOverlays[i].scale.set(3.0, 1.4, 1);
      }
    }

    // 9. Speaker alert wave rings
    const speakerGeo = new THREE.RingGeometry(0.45, 0.52, 32);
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
      mesh.position.set(sp.pos[0], 3.15, sp.pos[1]);
      root.add(mesh);
      speakerRings.push({ mesh, mat, phase: i * 0.25 });
    }

    // 10. 6-Camera Cat6 LAN packet streams
    const lanArc = buildLanPacketArc(isMobile);
    root.add(lanArc.points);

    // Raycaster pointer interaction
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
    const handlePointerLeave = () => { pointerActive = false; };
    const handlePointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('button, a, input, dialog')) return;
      pointerNdc.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointerNdc.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      if (raycaster.ray.intersectPlane(hitPlane, hitPoint)) {
        manualPulseRef.current = { startTime: performance.now(), origin: hitPoint.clone() };
        onShockwaveRef.current?.();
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
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL rendering context was lost.');
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // Animation loop + Tiered Adaptive FPS Watchdog
    let rafId = 0;
    let disposed = false;
    const mountTime = performance.now();
    let lastTime = mountTime;
    let elapsed = 0;
    let smoothProgress = stateRef.current.scrollProgress;
    let firstFrameSignaled = false;
    const camPosVec = new THREE.Vector3();
    const camTargetVec = new THREE.Vector3();
    const projVec = new THREE.Vector3();

    // Tiered watchdog: Tier 1 disables bloom (<28 FPS for 3s), Tier 2 reduces drawRange to 65% (<24 FPS for +2s)
    let fpsSampleFrames = 0;
    let fpsSampleStart = mountTime + 2200; // Wait until preloader & cold compile finish
    let lowFpsStreakSec = 0;

    const renderFrame = (now: number) => {
      if (disposed || !renderer) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const staticMode = s.reducedMotion || s.motionPaused;
      if (!staticMode) elapsed += dt;

      if (watchdogTierRef.current < 2 && !s.reducedMotion && now > fpsSampleStart) {
        fpsSampleFrames++;
        const span = (now - fpsSampleStart) / 1000;
        if (span >= 1.0) {
          const avgFps = fpsSampleFrames / span;
          fpsSampleFrames = 0;
          fpsSampleStart = now;

          if (watchdogTierRef.current === 0) {
            if (avgFps < 28) lowFpsStreakSec += span;
            else lowFpsStreakSec = 0;
            if (lowFpsStreakSec >= 3.0) {
              watchdogTierRef.current = 1;
              bloomEnabled = false; // Step 1: drop bloom, KEEP 100% particle density!
              lowFpsStreakSec = 0;
            }
          } else if (watchdogTierRef.current === 1) {
            if (avgFps < 24) lowFpsStreakSec += span;
            else lowFpsStreakSec = 0;
            if (lowFpsStreakSec >= 2.0) {
              watchdogTierRef.current = 2; // Step 2: floor at 65% density
              mainData.geometry.setDrawRange(0, Math.floor(mainData.count * 0.65));
              fireSys.points.geometry.setDrawRange(0, Math.floor(fireSys.count * 0.65));
              if (flowPointsRef.current && flowCountRef.current > 0) {
                flowPointsRef.current.geometry.setDrawRange(0, Math.floor(flowCountRef.current * 0.65));
              }
            }
          }
        }
      }

      const introProgress = staticMode ? 1.0 : smoothstep(0.0, 1.15, (now - mountTime) / 1000);

      if (s.reducedMotion) {
        smoothProgress = Math.round(s.scrollProgress * 6) / 6;
      } else {
        smoothProgress += (s.scrollProgress - smoothProgress) * Math.min(1, dt * 6.8);
      }
      const p = clamp01(smoothProgress);

      const cw = Math.max(container.clientWidth, 1);
      const ch = Math.max(container.clientHeight, 1);
      const mobileView = cw < 1024;
      sampleKeyframes(mobileView ? CAM_POS_MOBILE : CAM_POS_DESKTOP, p, camPosVec);
      sampleKeyframes(mobileView ? CAM_TARGET_MOBILE : CAM_TARGET_DESKTOP, p, camTargetVec);

      const baseOffset = mobileView ? 0 : sampleScalarKeyframes(VIEW_OFFSET_X_DESKTOP, p);
      // Match 1440×900 1:1 while gently increasing horizontal split on narrower 1280px viewports
      const offsetScale = mobileView ? 0 : cw <= 1360 ? 1.08 : 1.0;
      const offsetFrac = baseOffset * offsetScale;
      const gentleOrbit = staticMode ? 0 : Math.sin(elapsed * 0.2) * 0.28;

      camera.position.set(camPosVec.x + gentleOrbit, camPosVec.y, camPosVec.z);
      camera.lookAt(camTargetVec);

      if (!mobileView && Math.abs(offsetFrac) > 0.002) {
        camera.setViewOffset(cw, ch, -offsetFrac * cw, 0, cw, ch);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      // Update lightweight read-only bounding box debug hook for quantitative zero-overlap tests
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const corner of MALL_CORNERS) {
        projVec.copy(corner).project(camera);
        const sx = (projVec.x * 0.5 + 0.5) * cw;
        const sy = (-projVec.y * 0.5 + 0.5) * ch;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
      }
      window.__rivoxBounds = {
        minX: Math.round(minX),
        maxX: Math.round(maxX),
        minY: Math.round(minY),
        maxY: Math.round(maxY),
        vw: cw,
        vh: ch,
        progress: Number(p.toFixed(3)),
        watchdogTier: watchdogTierRef.current,
        particleCount: mainData.count,
      };

      // Pointer raycast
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

      // Laser sweep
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
      const inScanAct = p > 0.08 && p < 0.3;
      const laserStrength = manualScanT >= 0
        ? 1.0
        : inScanAct
          ? smoothstep(0.08, 0.13, p) * (1 - smoothstep(0.26, 0.3, p))
          : 0.0;
      const laserX = manualScanT >= 0
        ? lerp(-9.8, 9.8, manualScanT)
        : staticMode
          ? 0.0
          : lerp(-9.8, 9.8, (elapsed * 0.32) % 1);
      laserBar.position.x = laserX;
      laserBarMat.opacity = laserStrength * 0.92;

      const evacFocus = smoothstep(0.57, 0.65, p) * (1 - smoothstep(0.8, 0.87, p));

      mainMat.uniforms.uTime.value = elapsed;
      mainMat.uniforms.uProgress.value = p;
      mainMat.uniforms.uIntro.value = introProgress;
      mainMat.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
      mainMat.uniforms.uLaserX.value = laserX;
      mainMat.uniforms.uLaserStrength.value = laserStrength;
      mainMat.uniforms.uThreatMode.value = s.threatSimMode === 'false_alarm' ? 1.0 : s.threatSimMode === 'confirmed_threat' ? 2.0 : 0.0;
      mainMat.uniforms.uPipelineType.value = s.pipelineType === 'violence' ? 1.0 : 0.0;
      mainMat.uniforms.uComputeMode.value = s.computeMode === 'standalone' ? 0.0 : s.computeMode === 'failover' ? 2.0 : 1.0;
      mainMat.uniforms.uEvacFocus.value = evacFocus;

      const pulseAge = (now - manualPulseRef.current.startTime) / 1000;
      mainMat.uniforms.uPulseOrigin.value.copy(manualPulseRef.current.origin);
      mainMat.uniforms.uPulseAge.value = pulseAge >= 0 && pulseAge < 3.2 ? pulseAge : 10.0;

      // Hairline contours soften slightly in Act 04 so fire + emerald routes jump cleanly
      const isFlat = p > 0.1 && p < 0.25;
      const wallScaleY = isFlat ? 0.025 : p < 0.37 ? lerp(0.025, 1.0, smoothstep(0.24, 0.36, p)) : 1.0;
      hairlines.wallLines.scale.y = wallScaleY;
      hairlines.doorLines.scale.y = wallScaleY;
      hairlines.exitLines.scale.y = wallScaleY;
      (hairlines.wallLines.material as THREE.LineBasicMaterial).opacity = lerp(0.21, 0.12, evacFocus);
      groundDatum.material.opacity = lerp(0.11, 0.05, evacFocus);
      const roofVis = Math.max(1 - smoothstep(0.03, 0.12, p), smoothstep(0.9, 0.98, p));
      hairlines.roofLines.visible = roofVis > 0.04;
      (hairlines.roofLines.material as THREE.LineBasicMaterial).opacity = 0.24 * roofVis;

      // 6 CCTV volumetric cones
      const coneOpacity = smoothstep(0.28, 0.38, p) * (1 - smoothstep(0.88, 0.96, p)) * 0.92;
      const inCascade = p >= 0.44 && p < 0.59;
      const inEvac = p >= 0.58 && p < 0.86;
      const activeZoneIds = new Set(
        s.activeHazards.map((h) => HAZARD_TOGGLE_LOCATIONS[h].zoneId).filter(Boolean)
      );
      if (s.activeHazards.includes('NORTH_EXIT_APPROACH')) activeZoneIds.add('FOOD_COURT');

      for (const cm of cones.materials) {
        cm.mat.uniforms.uTime.value = elapsed;
        cm.mat.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
        let targetCol = COL_CYAN;
        let op = coneOpacity * lerp(1.0, 0.44, evacFocus); // soften safe cones in Act 04
        if (inEvac && activeZoneIds.has(cm.zoneId as never)) {
          targetCol = COL_CRIMSON;
          op = 1.0;
        } else if (inCascade && cm.id === 'CAM-02' && s.threatSimMode === 'false_alarm') {
          targetCol = COL_AMBER;
          op = 0.96;
        } else if (inCascade && cm.id === 'CAM-02' && s.threatSimMode === 'confirmed_threat') {
          targetCol = COL_CRIMSON;
          op = 1.0;
        } else if (p > 0.78 && s.computeMode === 'failover' && cm.nodeGroup === 2) {
          targetCol = COL_AMBER;
          op = 0.8;
        }
        cm.mat.uniforms.uColor.value.lerp(targetCol, staticMode ? 1 : Math.min(1, dt * 6));
        cm.mat.uniforms.uOpacity.value = op;
      }

      // Multi-hazard fire convection
      const previewFire = inCascade && s.threatSimMode === 'confirmed_threat';
      const fireOpacity = previewFire
        ? 0.65
        : smoothstep(0.57, 0.64, p) * (1 - smoothstep(0.81, 0.88, p));
      fireSys.material.uniforms.uTime.value = elapsed;
      fireSys.material.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
      fireSys.material.uniforms.uOpacity.value = fireOpacity;
      hazardPlaneMat.opacity = fireOpacity * 0.18;

      // 10.5k emerald Dijkstra streams + rounded core guide lines & chevrons
      const flowOpacity = smoothstep(0.57, 0.64, p) * (1 - smoothstep(0.83, 0.89, p));
      flowMat.uniforms.uTime.value = elapsed;
      flowMat.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
      flowMat.uniforms.uOpacity.value = flowOpacity;
      guideContainer.visible = flowOpacity > 0.04;

      const spkActive = p >= 0.6 && p <= 0.8 && s.activeHazards.length > 0;
      for (const sw of speakerRings) {
        if (spkActive) {
          const wt = staticMode ? 0.45 : (elapsed * 0.58 + sw.phase) % 1;
          sw.mesh.scale.setScalar(lerp(0.6, 5.2, wt));
          sw.mat.opacity = (1 - wt) * 0.34;
        } else {
          sw.mat.opacity = 0;
        }
      }

      const lanOpacity = smoothstep(0.78, 0.85, p) * (1 - smoothstep(0.92, 0.97, p));
      lanArc.material.uniforms.uTime.value = elapsed;
      lanArc.material.uniforms.uStatic.value = staticMode ? 1.0 : 0.0;
      lanArc.material.uniforms.uMode.value = s.computeMode === 'standalone' ? 0.0 : s.computeMode === 'failover' ? 2.0 : 1.0;
      lanArc.material.uniforms.uOpacity.value = lanOpacity * 1.15;

      if (bloomEnabled && !s.reducedMotion && composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (!firstFrameSignaled) {
        firstFrameSignaled = true;
        onReadyRef.current?.();
      }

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
      delete window.__rivoxBounds;
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        mainData.geometry.dispose();
        mainMat.dispose();
        hairlines.dispose();
        groundDatum.dispose();
        laserBarGeo.dispose();
        laserBarMat.dispose();
        cones.dispose();
        fireSys.dispose();
        flowPoints.geometry.dispose();
        flowMat.dispose();
        guideDisposeRef.current?.();
        hazardPlaneGeo.dispose();
        hazardPlaneMat.dispose();
        lanArc.dispose();
        for (const d of speakerDisposables) d.dispose();
        if (bloomPass) bloomPass.dispose();
        if (outputPass) outputPass.dispose();
        if (composer) composer.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      }
      flowPointsRef.current = null;
      guideContainerRef.current = null;
      fireMatRef.current = null;
      hazardOverlaysRef.current = [];
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 z-0 pointer-events-none">
        <BuildingFallbackSvg
          activeHazards={activeHazards}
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

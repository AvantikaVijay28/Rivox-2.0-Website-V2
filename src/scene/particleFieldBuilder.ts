import * as THREE from 'three';
import {
  BUILDING_DIMENSIONS,
  CAMERAS,
  DOORS,
  EXIT_BEACONS,
  ROOM_ZONES,
  WALL_SEGMENTS,
  WINDOWS,
} from './canonicalBuilding';
import type { ComputedRoute } from './evacuationGraph';

/** Deterministic PRNG (Mulberry32) so architectural sampling is reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface MainParticleAttributes {
  count: number;
  geometry: THREE.BufferGeometry;
}

/**
 * Samples ~60,000 desktop / ~18,000 mobile GPU particles directly from
 * canonicalBuilding.ts geometry into 5 morph targets + semantic roles.
 */
export function buildMainArchitecturalParticles(isMobile: boolean): MainParticleAttributes {
  const totalCount = isMobile ? 18000 : 60000;
  const rng = mulberry32(20260402);

  const posChaos = new Float32Array(totalCount * 3);
  const posBlueprint = new Float32Array(totalCount * 3);
  const posTwin3D = new Float32Array(totalCount * 3);
  const posCascade = new Float32Array(totalCount * 3);
  const posTactical = new Float32Array(totalCount * 3);
  const colors = new Float32Array(totalCount * 3);
  const roles = new Float32Array(totalCount); // 0=wall,1=door,2=window,3=exit,4=roof,5=floor/grid,6=node1,7=node2,8=sieve
  const randoms = new Float32Array(totalCount * 4);

  const H = BUILDING_DIMENSIONS.wallHeight;
  const roofRise = 1.65;
  const halfDepth = 5.4;
  const roofLenX = 14.9;

  // Palette RGB tuples (normalized 0..1)
  const colWallExt = [0.36, 0.66, 0.98];   // Luminous architectural cobalt-ice
  const colWallInt = [0.56, 0.78, 1.0];    // Bright crisp alabaster-sky
  const colWallEdge = [0.85, 0.94, 1.0];   // White-hot LiDAR ridge edge
  const colDoor = [0.96, 0.62, 0.04];      // Amber door frame #f59e0b
  const colWindow = [0.13, 0.83, 0.93];    // Photon cyan #22d3ee
  const colExit = [0.06, 0.73, 0.51];      // Safe emerald #10b981
  const colRoof = [0.28, 0.56, 0.96];      // Deep cobalt architectural slope
  const colSkylight = [0.58, 0.96, 1.0];   // Glowing ridge skylight
  const colFloor = [0.18, 0.30, 0.48];     // Subtle slate blueprint grid
  const colNode1 = [0.24, 0.65, 1.0];      // Node 01 Command cobalt
  const colNode2 = [0.13, 0.86, 0.96];     // Node 02 Edge cyan
  const colSieve = [0.52, 0.76, 1.0];      // Floating neural sieve ring

  // Compute proportional particle budgets
  const bWalls = Math.floor(totalCount * 0.34);
  const bDoors = Math.floor(totalCount * 0.065);
  const bWindows = Math.floor(totalCount * 0.075);
  const bExits = Math.floor(totalCount * 0.045);
  const bRoof = Math.floor(totalCount * 0.14);
  const bFloor = Math.floor(totalCount * 0.135);
  const bSieve = Math.floor(totalCount * 0.12);
  const bNodes = totalCount - (bWalls + bDoors + bWindows + bExits + bRoof + bFloor + bSieve);

  let idx = 0;

  const pushParticle = (
    tx: number, ty: number, tz: number,
    bx: number, by: number, bz: number,
    col: number[],
    role: number,
    sizeMul = 1.0,
    cx?: number, cy?: number, cz?: number,
    tacX?: number, tacY?: number, tacZ?: number
  ) => {
    if (idx >= totalCount) return;
    const i3 = idx * 3;
    const i4 = idx * 4;

    // Chaos constellation shell (wide orbital cloud swirling around building)
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const radius = 5.5 + rng() * 14.5;
    posChaos[i3] = Math.sin(phi) * Math.cos(theta) * radius * 1.15;
    posChaos[i3 + 1] = Math.cos(phi) * radius * 0.52 + 2.2;
    posChaos[i3 + 2] = Math.sin(phi) * Math.sin(theta) * radius * 0.92;

    // 2D Blueprint target
    posBlueprint[i3] = bx;
    posBlueprint[i3 + 1] = by;
    posBlueprint[i3 + 2] = bz;

    // 3D LiDAR Twin target
    posTwin3D[i3] = tx;
    posTwin3D[i3 + 1] = ty;
    posTwin3D[i3 + 2] = tz;

    // Act 03 Cascade target (defaults to crisp twin, overridden for neural sieve)
    posCascade[i3] = cx ?? tx;
    posCascade[i3 + 1] = cy ?? ty;
    posCascade[i3 + 2] = cz ?? tz;

    // Act 05 Tactical target
    posTactical[i3] = tacX ?? tx;
    posTactical[i3 + 1] = tacY ?? ty;
    posTactical[i3 + 2] = tacZ ?? tz;

    // Slight natural per-particle luminance variance
    const jitter = 0.86 + rng() * 0.28;
    colors[i3] = Math.min(1, col[0] * jitter);
    colors[i3 + 1] = Math.min(1, col[1] * jitter);
    colors[i3 + 2] = Math.min(1, col[2] * jitter);

    roles[idx] = role;
    randoms[i4] = rng() * Math.PI * 2; // phase
    randoms[i4 + 1] = rng();           // mass / stagger
    randoms[i4 + 2] = sizeMul * (0.72 + rng() * 0.78); // size
    randoms[i4 + 3] = rng();           // turbulence affinity
    idx++;
  };

  // 1. WALLS (concentrate ~35% on crisp top/bottom edges for sharp LiDAR definition)
  for (let i = 0; i < bWalls; i++) {
    const seg = WALL_SEGMENTS[i % WALL_SEGMENTS.length];
    const isEdge = rng() < 0.36;
    const isXMajor = seg.w >= seg.d;
    const rx = (rng() - 0.5) * seg.w;
    const rz = (rng() - 0.5) * seg.d;
    let x = seg.x + rx;
    let z = seg.z + rz;
    let y = rng() * H;

    if (isEdge) {
      y = rng() < 0.68 ? H : 0.05;
      if (isXMajor) z = seg.z + (rng() < 0.5 ? -seg.d / 2 : seg.d / 2);
      else x = seg.x + (rng() < 0.5 ? -seg.w / 2 : seg.w / 2);
    }

    const col = isEdge ? colWallEdge : seg.exterior ? colWallExt : colWallInt;
    pushParticle(x, y, z, x, 0.04 + (rng() * 0.08), z, col, 0, isEdge ? 1.18 : 0.88);
  }

  // 2. AMBER DOORS (interior jambs + lintel)
  const interiorDoors = DOORS.filter((d) => !d.isExit);
  for (let i = 0; i < bDoors; i++) {
    const door = interiorDoors[i % interiorDoors.length];
    const part = rng();
    let localX = 0;
    let localZ = (rng() - 0.5) * 0.24;
    let y = 0;
    if (part < 0.38) {
      localX = -door.width / 2;
      y = rng() * BUILDING_DIMENSIONS.doorHeight;
    } else if (part < 0.76) {
      localX = door.width / 2;
      y = rng() * BUILDING_DIMENSIONS.doorHeight;
    } else {
      localX = (rng() - 0.5) * door.width;
      y = BUILDING_DIMENSIONS.doorHeight + (rng() - 0.5) * 0.1;
    }
    const wx = door.orientation === 'x' ? door.x + localX : door.x + localZ;
    const wz = door.orientation === 'x' ? door.z + localZ : door.z + localX;
    pushParticle(wx, y, wz, wx, 0.08 + rng() * 0.06, wz, colDoor, 1, 1.25);
  }

  // 3. CYAN WINDOWS (glass pane + mullions)
  for (let i = 0; i < bWindows; i++) {
    const win = WINDOWS[i % WINDOWS.length];
    const glassH = BUILDING_DIMENSIONS.windowTop - BUILDING_DIMENSIONS.windowSill;
    const isMullion = rng() < 0.32;
    const u = isMullion ? (rng() < 0.5 ? 0 : (rng() < 0.5 ? -0.5 : 0.5)) * win.width : (rng() - 0.5) * win.width;
    const y = BUILDING_DIMENSIONS.windowSill + rng() * glassH;
    const wx = win.orientation === 'x' ? win.x + u : win.x;
    const wz = win.orientation === 'x' ? win.z : win.z + u;
    pushParticle(wx, y, wz, wx, 0.08 + rng() * 0.05, wz, colWindow, 2, isMullion ? 1.2 : 0.92);
  }

  // 4. EMERALD EXITS (MAIN EXIT & NORTH EXIT portals + glowing exterior threshold beacon rings)
  for (let i = 0; i < bExits; i++) {
    const eb = EXIT_BEACONS[i % EXIT_BEACONS.length];
    if (rng() < 0.55) {
      // Doorway frame
      const door = DOORS.find((d) => d.exitId === eb.id)!;
      const part = rng();
      const lx = part < 0.35 ? -door.width / 2 : part < 0.7 ? door.width / 2 : (rng() - 0.5) * door.width;
      const y = part < 0.7 ? rng() * BUILDING_DIMENSIONS.doorHeight : BUILDING_DIMENSIONS.doorHeight;
      pushParticle(door.x + lx, y, door.z, door.x + lx, 0.1, door.z, colExit, 3, 1.38);
    } else {
      // Exterior ground halo ring
      const ang = rng() * Math.PI * 2;
      const rad = 0.25 + rng() * 0.78;
      const px = eb.outside[0] + Math.cos(ang) * rad;
      const pz = eb.outside[1] + Math.sin(ang) * rad;
      pushParticle(px, 0.08 + rng() * 0.35, pz, px, 0.08, pz, colExit, 3, 1.32);
    }
  }

  // 5. PITCHED ARCHITECTURAL ROOF & CLERESTORY SKYLIGHT (visible cleanly in Act 00 & Act 06!)
  for (let i = 0; i < bRoof; i++) {
    const isSkylight = rng() < 0.2;
    if (isSkylight) {
      const x = (rng() - 0.5) * 10.6;
      const z = (rng() - 0.5) * 0.56;
      const y = H + roofRise + 0.06;
      pushParticle(x, y, z, x, 0.02, z, colSkylight, 4, 1.25);
    } else {
      const side = rng() < 0.5 ? -1 : 1;
      const isSeam = rng() < 0.44;
      const x = isSeam
        ? -6.5 + Math.floor(rng() * 11) * 1.3
        : (rng() - 0.5) * roofLenX;
      const t = rng(); // 0=ridge, 1=eave
      const z = side * t * halfDepth;
      const y = H + roofRise * (1 - t);
      const col = t > 0.94 || t < 0.05 ? colWallEdge : colRoof;
      pushParticle(x, y, z, x, 0.02, z, col, 4, isSeam ? 1.08 : 0.85);
    }
  }

  // 6. PRECISION BLUEPRINT FLOOR GRID & ROOM OUTLINES
  for (let i = 0; i < bFloor; i++) {
    if (rng() < 0.55) {
      // Grid lines across 18m x 14m footprint
      const isMajorX = rng() < 0.5;
      if (isMajorX) {
        const x = Math.round((rng() - 0.5) * 18) * 1.0;
        const z = (rng() - 0.5) * 14.0;
        pushParticle(x, 0.0, z, x, 0.0, z, colFloor, 5, 0.72);
      } else {
        const z = Math.round((rng() - 0.5) * 14) * 1.0;
        const x = (rng() - 0.5) * 18.0;
        pushParticle(x, 0.0, z, x, 0.0, z, colFloor, 5, 0.72);
      }
    } else {
      // Room floor interior dusting
      const zone = ROOM_ZONES[i % ROOM_ZONES.length];
      const x = zone.xMin + 0.15 + rng() * (zone.xMax - zone.xMin - 0.3);
      const z = zone.zMin + 0.15 + rng() * (zone.zMax - zone.zMin - 0.3);
      pushParticle(x, 0.015, z, x, 0.02, z, colFloor, 5, 0.7);
    }
  }

  // 7. ACT 03 FLOATING NEURAL PARTICLE SIEVE RING (condenses above twin in Act 03!)
  for (let i = 0; i < bSieve; i++) {
    const ring = i % 3;
    const radius = ring === 0 ? 3.2 : ring === 1 ? 2.15 : 1.05;
    const ang = rng() * Math.PI * 2;
    const spread = (rng() - 0.5) * 0.32;
    const rx = Math.cos(ang) * (radius + spread);
    const rz = Math.sin(ang) * (radius + spread);
    const ry = 4.65 + (ring === 2 ? 0.35 : ring === 1 ? 0.1 : -0.15) + (rng() - 0.5) * 0.25;

    // Rest neatly along building perimeter in Hero/Blueprint/Twin modes
    const baseAng = rng() * Math.PI * 2;
    const baseX = Math.cos(baseAng) * (9.2 + rng() * 0.8);
    const baseZ = Math.sin(baseAng) * (7.1 + rng() * 0.6);

    pushParticle(
      baseX, 0.1 + rng() * 0.2, baseZ,
      baseX, 0.02, baseZ,
      colSieve, 8, ring === 2 ? 1.15 : 0.96,
      rx, ry, rz,
      rx * 1.4, 0.08, rz * 1.1
    );
  }

  // 8. DUAL-LAPTOP COMPUTE CLUSTERS (NODE 01 COMMAND & NODE 02 EDGE in Act 05)
  for (let i = 0; i < bNodes; i++) {
    const isNode1 = i % 2 === 0;
    const cx = isNode1 ? -9.2 : 9.2;
    const cz = isNode1 ? 0.9 : -0.9;
    const ang = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const rad = rng() < 0.72 ? 1.18 + (rng() - 0.5) * 0.18 : rng() * 1.05;
    const lx = Math.sin(phi) * Math.cos(ang) * rad;
    const ly = Math.cos(phi) * rad;
    const lz = Math.sin(phi) * Math.sin(ang) * rad;

    // In Hero/Blueprint, tuck subtly along outer orbit plinth corners
    const hx = cx * 0.88 + lx * 0.3;
    const hz = cz + lz * 0.3;
    pushParticle(
      hx, 0.25 + ly * 0.25, hz,
      hx, 0.03, hz,
      isNode1 ? colNode1 : colNode2,
      isNode1 ? 6 : 7,
      1.18,
      cx + lx * 0.45, 2.2 + ly * 0.45, cz + lz * 0.45,
      cx + lx, 1.85 + ly, cz + lz
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(posTwin3D, 3));
  geometry.setAttribute('aPosChaos', new THREE.BufferAttribute(posChaos, 3));
  geometry.setAttribute('aPosBlueprint', new THREE.BufferAttribute(posBlueprint, 3));
  geometry.setAttribute('aPosTwin3D', new THREE.BufferAttribute(posTwin3D, 3));
  geometry.setAttribute('aPosCascade', new THREE.BufferAttribute(posCascade, 3));
  geometry.setAttribute('aPosTactical', new THREE.BufferAttribute(posTactical, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aRole', new THREE.BufferAttribute(roles, 1));
  geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 4));
  geometry.computeBoundingSphere();

  return { count: totalCount, geometry };
}

/**
 * Ultra-thin hairline wireframe contours matching canonicalBuilding.ts so
 * room boundaries stay razor-legible behind additive bokeh particles.
 */
export function buildHairlineArchitecture(): {
  wallLines: THREE.LineSegments;
  roofLines: THREE.LineSegments;
  doorLines: THREE.LineSegments;
  exitLines: THREE.LineSegments;
  dispose: () => void;
} {
  const H = BUILDING_DIMENSIONS.wallHeight;
  const wallPts: number[] = [];
  const pushBoxEdges = (arr: number[], cx: number, cy: number, cz: number, w: number, h: number, d: number) => {
    const x0 = cx - w / 2, x1 = cx + w / 2;
    const y0 = cy, y1 = cy + h;
    const z0 = cz - d / 2, z1 = cz + d / 2;
    const p = [
      [x0, y0, z0], [x1, y0, z0], [x1, y0, z0], [x1, y0, z1],
      [x1, y0, z1], [x0, y0, z1], [x0, y0, z1], [x0, y0, z0],
      [x0, y1, z0], [x1, y1, z0], [x1, y1, z0], [x1, y1, z1],
      [x1, y1, z1], [x0, y1, z1], [x0, y1, z1], [x0, y1, z0],
      [x0, y0, z0], [x0, y1, z0], [x1, y0, z0], [x1, y1, z0],
      [x1, y0, z1], [x1, y1, z1], [x0, y0, z1], [x0, y1, z1],
    ];
    for (const v of p) arr.push(v[0], v[1], v[2]);
  };

  for (const seg of WALL_SEGMENTS) {
    pushBoxEdges(wallPts, seg.x, 0, seg.z, seg.w, H, seg.d);
  }
  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPts, 3));
  const wallMat = new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.22 });
  const wallLines = new THREE.LineSegments(wallGeo, wallMat);

  // Roof hairline seams
  const roofPts: number[] = [];
  const rise = 1.65;
  const hd = 5.4;
  for (let x = -7.45; x <= 7.46; x += 2.48) {
    roofPts.push(x, H, -hd, x, H + rise, 0, x, H + rise, 0, x, H, hd);
  }
  roofPts.push(-7.45, H + rise, 0, 7.45, H + rise, 0);
  roofPts.push(-7.45, H, -hd, 7.45, H, -hd, -7.45, H, hd, 7.45, H, hd);
  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(roofPts, 3));
  const roofMat = new THREE.LineBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.28 });
  const roofLines = new THREE.LineSegments(roofGeo, roofMat);

  // Amber door portal hairlines
  const doorPts: number[] = [];
  const exitPts: number[] = [];
  const DH = BUILDING_DIMENSIONS.doorHeight;
  for (const d of DOORS) {
    const arr = d.isExit ? exitPts : doorPts;
    const hw = d.width / 2;
    if (d.orientation === 'x') {
      arr.push(d.x - hw, 0, d.z, d.x - hw, DH, d.z);
      arr.push(d.x + hw, 0, d.z, d.x + hw, DH, d.z);
      arr.push(d.x - hw, DH, d.z, d.x + hw, DH, d.z);
    } else {
      arr.push(d.x, 0, d.z - hw, d.x, DH, d.z - hw);
      arr.push(d.x, 0, d.z + hw, d.x, DH, d.z + hw);
      arr.push(d.x, DH, d.z - hw, d.x, DH, d.z + hw);
    }
  }
  const doorGeo = new THREE.BufferGeometry();
  doorGeo.setAttribute('position', new THREE.Float32BufferAttribute(doorPts, 3));
  const doorMat = new THREE.LineBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.55 });
  const doorLines = new THREE.LineSegments(doorGeo, doorMat);

  const exitGeo = new THREE.BufferGeometry();
  exitGeo.setAttribute('position', new THREE.Float32BufferAttribute(exitPts, 3));
  const exitMat = new THREE.LineBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.8 });
  const exitLines = new THREE.LineSegments(exitGeo, exitMat);

  return {
    wallLines,
    roofLines,
    doorLines,
    exitLines,
    dispose: () => {
      wallGeo.dispose(); wallMat.dispose();
      roofGeo.dispose(); roofMat.dispose();
      doorGeo.dispose(); doorMat.dispose();
      exitGeo.dispose(); exitMat.dispose();
    },
  };
}

/**
 * Volumetric photon-particle cones for the 4 physical corner CCTV cameras.
 * Orientated strictly downward into each room center via canonicalBuilding math.
 */
export function buildCctvPhotonCones(isMobile: boolean): {
  group: THREE.Group;
  materials: Array<{ roomId: string; mat: THREE.ShaderMaterial }>;
  dispose: () => void;
} {
  const rng = mulberry32(990011);
  const perCam = isMobile ? 540 : 1450;
  const group = new THREE.Group();
  const materials: Array<{ roomId: string; mat: THREE.ShaderMaterial }> = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const coneVert = /* glsl */ `
    attribute vec4 aParams; // x=angle, y=radialNorm, z=offset, w=size
    uniform float uTime;
    uniform float uLength;
    uniform float uRadius;
    uniform float uStatic;
    varying float vFade;
    void main() {
      float t = fract(aParams.z + (uStatic > 0.5 ? 0.0 : uTime * 0.28));
      float r = sqrt(aParams.y) * uRadius * t;
      float swirl = aParams.x + (uStatic > 0.5 ? 0.0 : uTime * 0.35 * (0.5 + aParams.y));
      vec3 localPos = vec3(cos(swirl) * r, sin(swirl) * r, 0.14 + t * uLength);
      vFade = (1.0 - t * 0.78) * smoothstep(0.0, 0.08, t);
      vec4 mv = modelViewMatrix * vec4(localPos, 1.0);
      gl_PointSize = clamp((aParams.w * 46.0) / max(1.0, -mv.z), 1.8, 10.5);
      gl_Position = projectionMatrix * mv;
    }
  `;

  const coneFrag = /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying float vFade;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.04, d);
      gl_FragColor = vec4(uColor + vec3(0.22 * soft), soft * vFade * uOpacity);
    }
  `;

  for (const cam of CAMERAS) {
    const geo = new THREE.BufferGeometry();
    const dummyPos = new Float32Array(perCam * 3);
    const params = new Float32Array(perCam * 4);
    for (let i = 0; i < perCam; i++) {
      params[i * 4] = rng() * Math.PI * 2;
      params[i * 4 + 1] = rng() < 0.45 ? 0.85 + rng() * 0.15 : rng();
      params[i * 4 + 2] = rng();
      params[i * 4 + 3] = 0.7 + rng() * 0.9;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(dummyPos, 3));
    geo.setAttribute('aParams', new THREE.BufferAttribute(params, 4));
    disposables.push(geo);

    const mat = new THREE.ShaderMaterial({
      vertexShader: coneVert,
      fragmentShader: coneFrag,
      uniforms: {
        uTime: { value: 0 },
        uLength: { value: cam.range },
        uRadius: { value: Math.tan(cam.fovAngle) * cam.range },
        uStatic: { value: 0 },
        uColor: { value: new THREE.Color('#22d3ee') },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(mat);

    const pts = new THREE.Points(geo, mat);
    pts.position.set(...cam.position);
    pts.rotation.order = 'YXZ';
    pts.rotation.y = cam.baseYaw;
    pts.rotation.x = cam.pitch; // Positive tilts +Z downward into room!
    pts.frustumCulled = false;
    group.add(pts);

    // Subtle physical camera lens node dot
    const lensDotGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const lensDotMat = new THREE.MeshBasicMaterial({ color: '#f4f6fb' });
    disposables.push(lensDotGeo, lensDotMat);
    const lensDot = new THREE.Mesh(lensDotGeo, lensDotMat);
    lensDot.position.set(...cam.position);
    group.add(lensDot);

    materials.push({ roomId: cam.roomId, mat });
  }

  return {
    group,
    materials,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * 6,000-particle desktop / 2,200 mobile buoyant Fire, Ember & Smoke convection emitter.
 */
export function buildFireConvectionSystem(isMobile: boolean): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  dispose: () => void;
} {
  const count = isMobile ? 2200 : 6000;
  const rng = mulberry32(445566);

  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4); // x=lifeOffset, y=angle, z=radius, w=type (0=flame,0.6+=ember,0.85+=smoke)
  for (let i = 0; i < count; i++) {
    seed[i * 4] = rng();
    seed[i * 4 + 1] = rng() * Math.PI * 2;
    seed[i * 4 + 2] = rng();
    seed[i * 4 + 3] = rng();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));

  const vert = /* glsl */ `
    attribute vec4 aSeed;
    uniform float uTime;
    uniform float uStatic;
    uniform float uOpacity;
    uniform vec3 uOrigin;
    varying float vLife;
    varying float vType;
    void main() {
      float life = uStatic > 0.5 ? aSeed.x : fract(aSeed.x + uTime * (0.28 + aSeed.w * 0.25));
      float kind = aSeed.w;
      float rBase = sqrt(aSeed.z) * (kind > 0.8 ? 1.45 : kind > 0.6 ? 1.25 : 1.05);
      float taper = kind > 0.8 ? (1.0 + life * 1.4) : (1.0 - life * 0.72);
      float swayAngle = aSeed.y + sin(life * 5.0 + uTime * 1.6 + aSeed.x * 9.0) * 0.65;

      vec3 localPos;
      if (kind < 0.6) {
        // Buoyant curl-flame core
        localPos = vec3(
          cos(swayAngle) * rBase * taper,
          0.12 + life * 2.55,
          sin(swayAngle) * rBase * taper
        );
      } else if (kind < 0.84) {
        // Rising incandescent embers
        localPos = vec3(
          cos(aSeed.y + life * 2.8) * (rBase + life * 0.9),
          0.25 + life * 4.6,
          sin(aSeed.y + life * 2.4) * (rBase + life * 0.9)
        );
      } else {
        // Dissipating crimson-grey smoke column
        localPos = vec3(
          cos(aSeed.y + life * 1.2) * (rBase * taper),
          1.4 + life * 3.8,
          sin(aSeed.y + life * 1.2) * (rBase * taper)
        );
      }

      vec3 worldPos = uOrigin + localPos;
      vLife = life;
      vType = kind;
      vec4 mv = modelViewMatrix * vec4(worldPos, 1.0);
      float pSize = kind > 0.84 ? 105.0 : kind > 0.6 ? 42.0 : 62.0;
      gl_PointSize = clamp((pSize * (0.7 + aSeed.z * 0.7) * uOpacity) / max(1.0, -mv.z), 1.4, 18.0);
      gl_Position = projectionMatrix * mv;
    }
  `;

  const frag = /* glsl */ `
    uniform float uOpacity;
    varying float vLife;
    varying float vType;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.04, d);
      vec3 col;
      float alpha;
      if (vType < 0.6) {
        // Hot amber-white base -> crimson tongue
        col = mix(vec3(1.0, 0.92, 0.65), vec3(1.0, 0.23, 0.14), smoothstep(0.0, 0.72, vLife));
        alpha = (1.0 - vLife) * smoothstep(0.0, 0.12, vLife) * 0.88;
      } else if (vType < 0.84) {
        col = mix(vec3(1.0, 0.68, 0.18), vec3(1.0, 0.22, 0.14), vLife);
        alpha = (1.0 - vLife) * 0.92;
      } else {
        col = mix(vec3(0.52, 0.18, 0.18), vec3(0.32, 0.36, 0.44), vLife);
        alpha = sin(vLife * 3.14159) * 0.22;
      }
      gl_FragColor = vec4(col, soft * alpha * uOpacity);
    }
  `;

  const material = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uTime: { value: 0 },
      uStatic: { value: 0 },
      uOpacity: { value: 0 },
      uOrigin: { value: new THREE.Vector3(3.7, 0, 3.0) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;

  return {
    points,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

/**
 * 5,000-particle desktop / 2,000 mobile liquid-light Dijkstra flow stream locked
 * strictly onto live polyline segments from evacuationGraph.ts.
 */
export function buildDijkstraFlowGeometry(routes: ComputedRoute[], isMobile: boolean): THREE.BufferGeometry {
  const count = isMobile ? 2000 : 5000;
  const rng = mulberry32(771122);

  // Flatten all polyline edges weighted by length so density is uniform
  const edges: Array<{ ax: number; az: number; bx: number; bz: number; len: number; accum: number }> = [];
  let totalLen = 0;
  for (const r of routes) {
    for (let i = 0; i < r.points.length - 1; i++) {
      const [ax, az] = r.points[i];
      const [bx, bz] = r.points[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.01) continue;
      totalLen += len;
      edges.push({ ax, az, bx, bz, len, accum: totalLen });
    }
  }

  const pos = new Float32Array(count * 3);
  const segA = new Float32Array(count * 3);
  const segB = new Float32Array(count * 3);
  const flowMeta = new Float32Array(count * 4); // x=offset, y=spreadX, z=spreadY, w=speed

  if (edges.length > 0 && totalLen > 0) {
    for (let i = 0; i < count; i++) {
      const pick = rng() * totalLen;
      let edge = edges[edges.length - 1];
      for (const e of edges) {
        if (pick <= e.accum) {
          edge = e;
          break;
        }
      }
      const i3 = i * 3;
      const i4 = i * 4;
      segA[i3] = edge.ax;
      segA[i3 + 1] = 0.28;
      segA[i3 + 2] = edge.az;
      segB[i3] = edge.bx;
      segB[i3 + 1] = 0.28;
      segB[i3 + 2] = edge.bz;

      flowMeta[i4] = rng();                      // progress offset
      flowMeta[i4 + 1] = (rng() - 0.5) * 0.24;   // ribbon width
      flowMeta[i4 + 2] = (rng() - 0.5) * 0.16;   // ribbon height
      flowMeta[i4 + 3] = (0.48 + rng() * 0.42) / Math.max(0.8, edge.len * 0.35);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSegA', new THREE.BufferAttribute(segA, 3));
  geo.setAttribute('aSegB', new THREE.BufferAttribute(segB, 3));
  geo.setAttribute('aFlowMeta', new THREE.BufferAttribute(flowMeta, 4));
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Dual-Laptop Cat6 Gigabit LAN streaming particle arc (Act 05).
 */
export function buildLanPacketArc(isMobile: boolean): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  dispose: () => void;
} {
  const count = isMobile ? 480 : 1100;
  const rng = mulberry32(314159);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4); // x=offset, y=laneIndex(0..5), z=spread, w=size
  for (let i = 0; i < count; i++) {
    meta[i * 4] = rng();
    meta[i * 4 + 1] = i % 6; // 6 cameras!
    meta[i * 4 + 2] = (rng() - 0.5) * 0.18;
    meta[i * 4 + 3] = 0.8 + rng() * 0.9;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 4));

  const vert = /* glsl */ `
    attribute vec4 aMeta;
    uniform float uTime;
    uniform float uStatic;
    uniform float uMode; // 0=standalone, 1=distributed, 2=failover
    varying float vLane;
    varying float vFade;
    void main() {
      float lane = aMeta.y;
      // Camera source anchor inside building
      vec3 camSrc = vec3(-5.0 + mod(lane, 3.0) * 5.0, 1.4, lane < 3.0 ? 2.6 : -2.6);
      vec3 node1 = vec3(-9.2, 1.85, 0.9);
      vec3 node2 = vec3(9.2, 1.85, -0.9);

      bool toNode2 = (uMode > 0.5 && uMode < 1.5 && lane >= 3.0);
      vec3 dst = toNode2 ? node2 : node1;

      float t = fract(aMeta.x + (uStatic > 0.5 ? 0.0 : uTime * (uMode > 1.5 ? 0.55 : 0.36)));
      vec3 mid = (camSrc + dst) * 0.5 + vec3(0.0, 2.2 + mod(lane, 2.0) * 0.55, aMeta.z * 2.5);
      vec3 p = mix(mix(camSrc, mid, t), mix(mid, dst, t), t);
      p.y += aMeta.z * 0.5;

      vLane = toNode2 ? 1.0 : (uMode > 1.5 && lane >= 3.0 ? 2.0 : 0.0);
      vFade = sin(t * 3.14159);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = clamp((aMeta.w * 56.0) / max(1.0, -mv.z), 2.0, 11.5);
      gl_Position = projectionMatrix * mv;
    }
  `;

  const frag = /* glsl */ `
    uniform float uOpacity;
    varying float vLane;
    varying float vFade;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.05, d);
      vec3 col = vLane > 1.5
        ? vec3(0.96, 0.62, 0.04)  // failover amber sweep back to Node 1
        : vLane > 0.5
          ? vec3(0.13, 0.86, 0.96) // Node 2 cyan stream
          : vec3(0.24, 0.68, 1.0); // Node 1 cobalt stream
      gl_FragColor = vec4(col + vec3(0.15 * soft), soft * vFade * uOpacity);
    }
  `;

  const material = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      uTime: { value: 0 },
      uStatic: { value: 0 },
      uMode: { value: 1 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;

  return {
    points,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

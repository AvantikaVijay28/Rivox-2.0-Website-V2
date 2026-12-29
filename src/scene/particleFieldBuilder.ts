import * as THREE from 'three';
import {
  BUILDING_DIMENSIONS,
  CAMERAS,
  DOORS,
  ROOM_ZONES,
  SOUTH_VESTIBULE,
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
 * Samples ~100,000 desktop / ~30,000 mobile GPU particles directly from the
 * 6-zone, 6-camera, 3-exit indoor mall canonicalBuilding.ts geometry.
 *
 * Budget allocation (structural architecture >= 70%!):
 * - Walls (edge-weighted top cornice, floor baseboard & vertical corners): 47.5%
 * - Amber Interior Door Frames & Thresholds: 8.5%
 * - Cyan Storefront Windows & Mullions: 9%
 * - Emerald Architectural Exit Doorway Portals & Thresholds (no outside blobs): 3%
 * - Vaulted Atrium Skylight & Standing-Seam Roof: 9.5%
 * - Blueprint Grid & Floor Dusting: 6.5%
 * - Act 03 Inner Neural Sieve Rings: 7.5%
 * - Act 03 Outer CPU MOG2 Gate Ring: 4%
 * - Dual-Laptop Compute Clusters (Node 01 & Node 02): 4.5%
 */
export function buildMainArchitecturalParticles(isMobile: boolean): MainParticleAttributes {
  const totalCount = isMobile ? 30000 : 100000;
  const rng = mulberry32(20260704);

  const posChaos = new Float32Array(totalCount * 3);
  const posBlueprint = new Float32Array(totalCount * 3);
  const posTwin3D = new Float32Array(totalCount * 3);
  const posCascade = new Float32Array(totalCount * 3);
  const posTactical = new Float32Array(totalCount * 3);
  const colors = new Float32Array(totalCount * 3);
  // Roles: 0=wall, 1=door, 2=window, 3=exit, 4=roof/vault, 5=floor/grid, 6=node1, 7=node2, 8=sieve, 9=mog2_gate_ring
  const roles = new Float32Array(totalCount);
  const randoms = new Float32Array(totalCount * 4);

  const H = BUILDING_DIMENSIONS.wallHeight;
  const vaultRise = 1.7;
  const halfDepth = 5.9;
  const roofLenX = 18.8;

  // Vivid luminous architectural LiDAR palette
  const colWallExt = [0.42, 0.72, 1.0];    // Crisp luminous cobalt-ice
  const colWallInt = [0.62, 0.82, 1.0];    // Bright interior alabaster-sky
  const colWallEdge = [0.92, 0.97, 1.0];   // White-hot cornice / corner edge
  const colDoor = [1.0, 0.66, 0.08];       // Vivid amber door jambs #f59e0b
  const colWindow = [0.16, 0.88, 0.98];    // Vivid photon cyan #22d3ee
  const colExit = [0.08, 0.88, 0.58];      // Vivid safe emerald #10b981
  const colRoof = [0.30, 0.58, 0.98];
  const colSkylight = [0.68, 0.97, 1.0];
  const colFloor = [0.22, 0.34, 0.52];
  const colNode1 = [0.28, 0.72, 1.0];
  const colNode2 = [0.14, 0.90, 0.98];
  const colSieve = [0.56, 0.82, 1.0];
  const colMog2 = [1.0, 0.72, 0.16];

  const bWalls = Math.floor(totalCount * 0.475);
  const bDoors = Math.floor(totalCount * 0.085);
  const bWindows = Math.floor(totalCount * 0.09);
  const bExits = Math.floor(totalCount * 0.03);
  const bRoof = Math.floor(totalCount * 0.095);
  const bFloor = Math.floor(totalCount * 0.065);
  const bSieve = Math.floor(totalCount * 0.075);
  const bMog2 = Math.floor(totalCount * 0.04);
  const bNodes = totalCount - (bWalls + bDoors + bWindows + bExits + bRoof + bFloor + bSieve + bMog2);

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

    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const radius = 6.5 + rng() * 15.5;
    posChaos[i3] = Math.sin(phi) * Math.cos(theta) * radius * 1.15;
    posChaos[i3 + 1] = Math.cos(phi) * radius * 0.5 + 2.4;
    posChaos[i3 + 2] = Math.sin(phi) * Math.sin(theta) * radius * 0.88;

    posBlueprint[i3] = bx;
    posBlueprint[i3 + 1] = by;
    posBlueprint[i3 + 2] = bz;

    posTwin3D[i3] = tx;
    posTwin3D[i3 + 1] = ty;
    posTwin3D[i3 + 2] = tz;

    posCascade[i3] = cx ?? tx;
    posCascade[i3 + 1] = cy ?? ty;
    posCascade[i3 + 2] = cz ?? tz;

    posTactical[i3] = tacX ?? tx;
    posTactical[i3 + 1] = tacY ?? ty;
    posTactical[i3 + 2] = tacZ ?? tz;

    const jitter = 0.9 + rng() * 0.2;
    colors[i3] = Math.min(1, col[0] * jitter);
    colors[i3 + 1] = Math.min(1, col[1] * jitter);
    colors[i3 + 2] = Math.min(1, col[2] * jitter);

    roles[idx] = role;
    randoms[i4] = rng() * Math.PI * 2;
    randoms[i4 + 1] = rng();
    randoms[i4 + 2] = sizeMul * (0.8 + rng() * 0.56);
    randoms[i4 + 3] = rng();
    idx++;
  };

  // 1. Mall Walls — weighted by wall length so long concourse walls stay equally dense,
  // with ~36% tightly along top cornice, floor baseboard & vertical corner edges!
  const wallLengths = WALL_SEGMENTS.map((s) => Math.max(s.w, s.d));
  const totalWallLen = wallLengths.reduce((a, b) => a + b, 0);
  const wallAccum: number[] = [];
  let running = 0;
  for (const l of wallLengths) {
    running += l;
    wallAccum.push(running);
  }
  const pickWall = () => {
    const r = rng() * totalWallLen;
    for (let k = 0; k < wallAccum.length; k++) {
      if (r <= wallAccum[k]) return WALL_SEGMENTS[k];
    }
    return WALL_SEGMENTS[WALL_SEGMENTS.length - 1];
  };

  for (let i = 0; i < bWalls; i++) {
    const seg = pickWall();
    const isXMajor = seg.w >= seg.d;
    const edgeRoll = rng();
    let x = seg.x + (rng() - 0.5) * seg.w;
    let z = seg.z + (rng() - 0.5) * seg.d;
    let y = rng() * H;
    let col = seg.exterior ? colWallExt : colWallInt;
    let sz = 0.98;

    if (edgeRoll < 0.18) {
      // Crisp top cornice double edge
      y = H - rng() * 0.06;
      if (isXMajor) z = seg.z + (rng() < 0.5 ? -seg.d / 2 : seg.d / 2);
      else x = seg.x + (rng() < 0.5 ? -seg.w / 2 : seg.w / 2);
      col = colWallEdge;
      sz = 1.32;
    } else if (edgeRoll < 0.30) {
      // Crisp floor baseboard edge
      y = 0.04 + rng() * 0.05;
      if (isXMajor) z = seg.z + (rng() < 0.5 ? -seg.d / 2 : seg.d / 2);
      else x = seg.x + (rng() < 0.5 ? -seg.w / 2 : seg.w / 2);
      col = colWallEdge;
      sz = 1.24;
    } else if (edgeRoll < 0.38) {
      // Sharp vertical end corners
      if (isXMajor) {
        x = seg.x + (rng() < 0.5 ? -seg.w / 2 : seg.w / 2);
        z = seg.z + (rng() < 0.5 ? -seg.d / 2 : seg.d / 2);
      } else {
        z = seg.z + (rng() < 0.5 ? -seg.d / 2 : seg.d / 2);
        x = seg.x + (rng() < 0.5 ? -seg.w / 2 : seg.w / 2);
      }
      col = colWallEdge;
      sz = 1.28;
    } else {
      // Solid outer face volume (biased toward outer skin for thick plane readability)
      if (isXMajor) z = seg.z + (rng() < 0.5 ? -seg.d / 2 : seg.d / 2);
      else x = seg.x + (rng() < 0.5 ? -seg.w / 2 : seg.w / 2);
    }

    pushParticle(x, y, z, x, 0.05 + rng() * 0.09, z, col, 0, sz);
  }

  // 2. Dense Vivid Amber Interior Door Portals + Floor Thresholds
  const interiorDoors = DOORS.filter((d) => !d.isExit);
  for (let i = 0; i < bDoors; i++) {
    const door = interiorDoors[i % interiorDoors.length];
    const part = rng();
    let localX = 0;
    const localZ = (rng() - 0.5) * 0.28;
    let y = 0;
    if (part < 0.34) {
      localX = -door.width / 2 + (rng() - 0.5) * 0.08;
      y = rng() * BUILDING_DIMENSIONS.doorHeight;
    } else if (part < 0.68) {
      localX = door.width / 2 + (rng() - 0.5) * 0.08;
      y = rng() * BUILDING_DIMENSIONS.doorHeight;
    } else if (part < 0.88) {
      localX = (rng() - 0.5) * door.width;
      y = BUILDING_DIMENSIONS.doorHeight + (rng() - 0.5) * 0.1;
    } else {
      // Bright amber floor threshold strip
      localX = (rng() - 0.5) * door.width;
      y = 0.05 + rng() * 0.04;
    }
    const wx = door.orientation === 'x' ? door.x + localX : door.x + localZ;
    const wz = door.orientation === 'x' ? door.z + localZ : door.z + localX;
    pushParticle(wx, y, wz, wx, 0.09 + rng() * 0.07, wz, colDoor, 1, 1.42);
  }

  // 3. Dense Vivid Cyan Storefront Windows & Mullions
  for (let i = 0; i < bWindows; i++) {
    const win = WINDOWS[i % WINDOWS.length];
    const glassH = BUILDING_DIMENSIONS.windowTop - BUILDING_DIMENSIONS.windowSill;
    const roll = rng();
    let u = (rng() - 0.5) * win.width;
    let y = BUILDING_DIMENSIONS.windowSill + rng() * glassH;
    let sz = 1.05;
    if (roll < 0.24) {
      // Horizontal sill / header rails
      y = rng() < 0.5 ? BUILDING_DIMENSIONS.windowSill : BUILDING_DIMENSIONS.windowTop;
      sz = 1.32;
    } else if (roll < 0.44) {
      // Crisp vertical mullions
      u = (rng() < 0.33 ? -0.5 : rng() < 0.5 ? 0 : 0.5) * win.width;
      sz = 1.28;
    }
    const wx = win.orientation === 'x' ? win.x + u : win.x;
    const wz = win.orientation === 'x' ? win.z : win.z + u;
    pushParticle(wx, y, wz, wx, 0.09 + rng() * 0.06, wz, colWindow, 2, sz);
  }

  // 4. Clean Architectural Exit Doorway Jambs, Lintels & Thresholds (MAIN, NORTH, EAST)
  // Rectangular wall openings only — zero outside circular rings or beacon columns.
  const exitDoors = DOORS.filter((d) => d.isExit);
  for (let i = 0; i < bExits; i++) {
    const door = exitDoors[i % exitDoors.length];
    const part = rng();
    let localX = 0;
    const localZ = (rng() - 0.5) * 0.24;
    let y = 0;
    if (part < 0.34) {
      localX = -door.width / 2 + (rng() - 0.5) * 0.08;
      y = rng() * BUILDING_DIMENSIONS.doorHeight;
    } else if (part < 0.68) {
      localX = door.width / 2 + (rng() - 0.5) * 0.08;
      y = rng() * BUILDING_DIMENSIONS.doorHeight;
    } else if (part < 0.88) {
      localX = (rng() - 0.5) * door.width;
      y = BUILDING_DIMENSIONS.doorHeight + (rng() - 0.5) * 0.08;
    } else {
      localX = (rng() - 0.5) * door.width;
      y = 0.05 + rng() * 0.04;
    }
    const px = door.orientation === 'x' ? door.x + localX : door.x + localZ;
    const pz = door.orientation === 'x' ? door.z + localZ : door.z + localX;
    pushParticle(px, y, pz, px, 0.09 + rng() * 0.06, pz, colExit, 3, 1.38);
  }

  // 5. Vaulted Atrium Skylight & Roof Seams (bright crisp ridge)
  for (let i = 0; i < bRoof; i++) {
    const isAtriumSkylight = rng() < 0.42;
    if (isAtriumSkylight) {
      const x = (rng() - 0.5) * 16.4;
      const t = (rng() - 0.5) * 2.0;
      const z = t * 1.55;
      const archY = H + 0.55 + Math.cos(t * Math.PI * 0.5) * 1.35;
      pushParticle(x, archY, z, x, 0.02, z, colSkylight, 4, 1.28);
    } else {
      const side = rng() < 0.5 ? -1 : 1;
      const isSeam = rng() < 0.5;
      const x = isSeam ? -8.5 + Math.floor(rng() * 11) * 1.7 : (rng() - 0.5) * roofLenX;
      const t = rng();
      const z = side * (1.55 + t * (halfDepth - 1.55));
      const y = H + vaultRise * 0.38 * (1 - t);
      const col = t > 0.9 ? colWallEdge : colRoof;
      pushParticle(x, y, z, x, 0.02, z, col, 4, isSeam ? 1.16 : 0.88);
    }
  }

  // 6. Precision Blueprint Floor Grid
  for (let i = 0; i < bFloor; i++) {
    if (rng() < 0.62) {
      if (rng() < 0.5) {
        const x = Math.round((rng() - 0.5) * 20);
        const z = (rng() - 0.5) * 14;
        pushParticle(x, 0.0, z, x, 0.0, z, colFloor, 5, 0.78);
      } else {
        const z = Math.round((rng() - 0.5) * 14);
        const x = (rng() - 0.5) * 20;
        pushParticle(x, 0.0, z, x, 0.0, z, colFloor, 5, 0.78);
      }
    } else if (i % 7 === 0) {
      const x = SOUTH_VESTIBULE.xMin + rng() * (SOUTH_VESTIBULE.xMax - SOUTH_VESTIBULE.xMin);
      const z = SOUTH_VESTIBULE.zMin + rng() * (SOUTH_VESTIBULE.zMax - SOUTH_VESTIBULE.zMin);
      pushParticle(x, 0.02, z, x, 0.02, z, colFloor, 5, 0.76);
    } else {
      const zone = ROOM_ZONES[i % ROOM_ZONES.length];
      const x = zone.xMin + 0.2 + rng() * (zone.xMax - zone.xMin - 0.4);
      const z = zone.zMin + 0.2 + rng() * (zone.zMax - zone.zMin - 0.4);
      pushParticle(x, 0.02, z, x, 0.02, z, colFloor, 5, 0.74);
    }
  }

  // 7. Act 03 Inner Neural Verifier Sieve Rings (role == 8)
  for (let i = 0; i < bSieve; i++) {
    const ring = i % 2;
    const radius = ring === 0 ? 2.55 : 1.18;
    const ang = rng() * Math.PI * 2;
    const spread = (rng() - 0.5) * 0.28;
    const rx = Math.cos(ang) * (radius + spread);
    const rz = Math.sin(ang) * (radius + spread);
    const ry = 5.15 + (ring === 1 ? 0.35 : 0.0) + (rng() - 0.5) * 0.2;

    const baseAng = rng() * Math.PI * 2;
    const bx = Math.cos(baseAng) * (11.2 + rng() * 0.7);
    const bz = Math.sin(baseAng) * (7.6 + rng() * 0.5);

    pushParticle(
      bx, 0.1 + rng() * 0.18, bz,
      bx, 0.02, bz,
      colSieve, 8, ring === 1 ? 1.24 : 1.04,
      rx, ry, rz,
      rx * 1.4, 0.08, rz * 1.1
    );
  }

  // 8. Act 03 Outer CPU MOG2 Motion-Spike Gate Ring (role == 9)
  for (let i = 0; i < bMog2; i++) {
    const radius = 4.28 + (rng() - 0.5) * 0.36;
    const ang = rng() * Math.PI * 2;
    const rx = Math.cos(ang) * radius;
    const rz = Math.sin(ang) * radius;
    const ry = 4.88 + Math.sin(ang * 8.0) * 0.18;

    const baseAng = rng() * Math.PI * 2;
    const bx = Math.cos(baseAng) * (11.8 + rng() * 0.5);
    const bz = Math.sin(baseAng) * (8.1 + rng() * 0.4);

    pushParticle(
      bx, 0.06, bz,
      bx, 0.02, bz,
      colMog2, 9, 1.18,
      rx, ry, rz,
      bx, 0.06, bz
    );
  }

  // 9. Dual-Laptop Compute Clusters (NODE 01 COMMAND & NODE 02 EDGE in Act 05)
  for (let i = 0; i < bNodes; i++) {
    const isNode1 = i % 2 === 0;
    const cx = isNode1 ? -11.4 : 11.4;
    const cz = isNode1 ? 0.8 : -0.8;
    const ang = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const rad = rng() < 0.72 ? 1.25 + (rng() - 0.5) * 0.2 : rng() * 1.1;
    const lx = Math.sin(phi) * Math.cos(ang) * rad;
    const ly = Math.cos(phi) * rad;
    const lz = Math.sin(phi) * Math.sin(ang) * rad;

    const hx = cx * 0.92 + lx * 0.28;
    const hz = cz + lz * 0.28;
    pushParticle(
      hx, 0.28 + ly * 0.25, hz,
      hx, 0.03, hz,
      isNode1 ? colNode1 : colNode2,
      isNode1 ? 6 : 7,
      1.26,
      cx + lx * 0.4, 2.5 + ly * 0.4, cz + lz * 0.4,
      cx + lx, 2.0 + ly, cz + lz
    );
  }

  // Fisher-Yates deterministic shuffle so tiered setDrawRange keeps ALL zones uniformly sampled
  const swap3 = (arr: Float32Array, a: number, b: number) => {
    const a3 = a * 3, b3 = b * 3;
    const t0 = arr[a3], t1 = arr[a3 + 1], t2 = arr[a3 + 2];
    arr[a3] = arr[b3]; arr[a3 + 1] = arr[b3 + 1]; arr[a3 + 2] = arr[b3 + 2];
    arr[b3] = t0; arr[b3 + 1] = t1; arr[b3 + 2] = t2;
  };
  const swap4 = (arr: Float32Array, a: number, b: number) => {
    const a4 = a * 4, b4 = b * 4;
    const t0 = arr[a4], t1 = arr[a4 + 1], t2 = arr[a4 + 2], t3 = arr[a4 + 3];
    arr[a4] = arr[b4]; arr[a4 + 1] = arr[b4 + 1]; arr[a4 + 2] = arr[b4 + 2]; arr[a4 + 3] = arr[b4 + 3];
    arr[b4] = t0; arr[b4 + 1] = t1; arr[b4 + 2] = t2; arr[b4 + 3] = t3;
  };
  for (let i = idx - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    if (i === j) continue;
    swap3(posChaos, i, j);
    swap3(posBlueprint, i, j);
    swap3(posTwin3D, i, j);
    swap3(posCascade, i, j);
    swap3(posTactical, i, j);
    swap3(colors, i, j);
    const tr = roles[i]; roles[i] = roles[j]; roles[j] = tr;
    swap4(randoms, i, j);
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
 * Crisp architectural hairline wireframe contours (softens gently in Act 04 so
 * fire + emerald routes dominate cleanly).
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
  const pushBox = (arr: number[], cx: number, cy: number, cz: number, w: number, h: number, d: number) => {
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

  for (const seg of WALL_SEGMENTS) pushBox(wallPts, seg.x, 0, seg.z, seg.w, H, seg.d);
  const wallGeo = new THREE.BufferGeometry();
  wallGeo.setAttribute('position', new THREE.Float32BufferAttribute(wallPts, 3));
  const wallMat = new THREE.LineBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.24 });
  const wallLines = new THREE.LineSegments(wallGeo, wallMat);

  const roofPts: number[] = [];
  for (let x = -8.2; x <= 8.21; x += 2.73) {
    roofPts.push(x, H + 0.55, -1.55, x, H + 1.9, 0, x, H + 1.9, 0, x, H + 0.55, 1.55);
  }
  roofPts.push(-8.2, H + 1.9, 0, 8.2, H + 1.9, 0);
  roofPts.push(-9.3, H, -5.8, 9.3, H, -5.8, -9.3, H, 5.8, 9.3, H, 5.8);
  roofPts.push(-9.3, H, -5.8, -9.3, H, 5.8, 9.3, H, -5.8, 9.3, H, 5.8);
  const roofGeo = new THREE.BufferGeometry();
  roofGeo.setAttribute('position', new THREE.Float32BufferAttribute(roofPts, 3));
  const roofMat = new THREE.LineBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.26 });
  const roofLines = new THREE.LineSegments(roofGeo, roofMat);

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
  const doorMat = new THREE.LineBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.68 });
  const doorLines = new THREE.LineSegments(doorGeo, doorMat);

  const exitGeo = new THREE.BufferGeometry();
  exitGeo.setAttribute('position', new THREE.Float32BufferAttribute(exitPts, 3));
  const exitMat = new THREE.LineBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.92 });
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
 * Edge-Defined Volumetric Photon-Particle FOV Cones for the 6 CCTV channels.
 * Cones originate cleanly from wall corners with zero floating marker spheres or halo rings.
 */
export function buildCctvPhotonCones(isMobile: boolean): {
  group: THREE.Group;
  materials: Array<{ id: string; zoneId: string; nodeGroup: 1 | 2; mat: THREE.ShaderMaterial }>;
  dispose: () => void;
} {
  const rng = mulberry32(990077);
  const perCam = isMobile ? 540 : 1550;
  const group = new THREE.Group();
  const materials: Array<{
    id: string;
    zoneId: string;
    nodeGroup: 1 | 2;
    mat: THREE.ShaderMaterial;
  }> = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const coneVert = /* glsl */ `
    attribute vec4 aParams;
    uniform float uTime;
    uniform float uLength;
    uniform float uRadius;
    uniform float uStatic;
    varying float vFade;
    void main() {
      float t = fract(aParams.z + (uStatic > 0.5 ? 0.0 : uTime * 0.28));
      float r = sqrt(aParams.y) * uRadius * t;
      float swirl = aParams.x + (uStatic > 0.5 ? 0.0 : uTime * 0.3 * (0.5 + aParams.y));
      vec3 localPos = vec3(cos(swirl) * r, sin(swirl) * r, 0.04 + t * uLength);
      vFade = (1.0 - t * 0.7) * smoothstep(0.0, 0.08, t);
      vec4 mv = modelViewMatrix * vec4(localPos, 1.0);
      gl_PointSize = clamp((aParams.w * 48.0) / max(1.0, -mv.z), 1.6, 8.5);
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
      gl_FragColor = vec4(uColor + vec3(0.24 * soft), soft * vFade * uOpacity);
    }
  `;

  for (const cam of CAMERAS) {
    const geo = new THREE.BufferGeometry();
    const dummyPos = new Float32Array(perCam * 3);
    const params = new Float32Array(perCam * 4);
    for (let i = 0; i < perCam; i++) {
      params[i * 4] = rng() * Math.PI * 2;
      // Weight ~65% onto the outer cone shell so edges read razor-sharp!
      params[i * 4 + 1] = rng() < 0.65 ? 0.90 + rng() * 0.10 : rng();
      params[i * 4 + 2] = rng();
      params[i * 4 + 3] = 0.75 + rng() * 0.85;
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
    pts.rotation.x = cam.pitch;
    pts.frustumCulled = false;
    group.add(pts);

    materials.push({ id: cam.id, zoneId: cam.zoneId, nodeGroup: cam.nodeGroup, mat });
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
 * Multi-Origin Buoyant Fire, Ember & Smoke convection emitter (7,200 desktop / 2,600 mobile).
 */
export function buildFireConvectionSystem(isMobile: boolean): {
  count: number;
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  dispose: () => void;
} {
  const count = isMobile ? 2600 : 7200;
  const rng = mulberry32(445599);

  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const slot = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    seed[i * 4] = rng();
    seed[i * 4 + 1] = rng() * Math.PI * 2;
    seed[i * 4 + 2] = rng();
    seed[i * 4 + 3] = rng();
    slot[i] = i % 4;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  geo.setAttribute('aSlot', new THREE.BufferAttribute(slot, 1));

  const vert = /* glsl */ `
    attribute vec4 aSeed;
    attribute float aSlot;
    uniform float uTime;
    uniform float uStatic;
    uniform float uOpacity;
    uniform vec3 uOrigins[4];
    uniform float uOriginCount;
    varying float vLife;
    varying float vType;
    varying float vActive;
    void main() {
      if (uOriginCount < 0.5) {
        vActive = 0.0;
        gl_PointSize = 0.0;
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      vActive = 1.0;
      int idx = int(mod(aSlot, max(1.0, uOriginCount)));
      vec3 origin = uOrigins[0];
      if (idx == 1) origin = uOrigins[1];
      else if (idx == 2) origin = uOrigins[2];
      else if (idx == 3) origin = uOrigins[3];

      float life = uStatic > 0.5 ? aSeed.x : fract(aSeed.x + uTime * (0.32 + aSeed.w * 0.25));
      float kind = aSeed.w;
      float rBase = sqrt(aSeed.z) * (kind > 0.8 ? 1.55 : kind > 0.6 ? 1.3 : 1.12);
      float taper = kind > 0.8 ? (1.0 + life * 1.45) : (1.0 - life * 0.72);
      float swayAngle = aSeed.y + sin(life * 5.0 + uTime * 1.6 + aSeed.x * 9.0) * 0.65;

      vec3 localPos;
      if (kind < 0.62) {
        localPos = vec3(cos(swayAngle) * rBase * taper, 0.14 + life * 3.1, sin(swayAngle) * rBase * taper);
      } else if (kind < 0.85) {
        localPos = vec3(cos(aSeed.y + life * 2.8) * (rBase + life * 0.95), 0.28 + life * 5.2, sin(aSeed.y + life * 2.4) * (rBase + life * 0.95));
      } else {
        localPos = vec3(cos(aSeed.y + life * 1.2) * (rBase * taper), 1.6 + life * 4.2, sin(aSeed.y + life * 1.2) * (rBase * taper));
      }

      vec4 mv = modelViewMatrix * vec4(origin + localPos, 1.0);
      vLife = life;
      vType = kind;
      float pSize = kind > 0.85 ? 120.0 : kind > 0.62 ? 56.0 : 96.0;
      gl_PointSize = clamp((pSize * (0.72 + aSeed.z * 0.65) * uOpacity) / max(1.0, -mv.z), 1.6, 16.0);
      gl_Position = projectionMatrix * mv;
    }
  `;

  const frag = /* glsl */ `
    uniform float uOpacity;
    varying float vLife;
    varying float vType;
    varying float vActive;
    void main() {
      if (vActive < 0.5) discard;
      float d = length(gl_PointCoord - 0.5);
      if (d > 0.5) discard;
      float soft = smoothstep(0.5, 0.04, d);
      vec3 col;
      float alpha;
      if (vType < 0.62) {
        col = mix(vec3(1.0, 0.94, 0.68), vec3(1.0, 0.22, 0.14), smoothstep(0.0, 0.72, vLife));
        alpha = (1.0 - vLife) * smoothstep(0.0, 0.1, vLife) * 0.96;
      } else if (vType < 0.85) {
        col = mix(vec3(1.0, 0.72, 0.2), vec3(1.0, 0.22, 0.14), vLife);
        alpha = (1.0 - vLife) * 0.96;
      } else {
        col = mix(vec3(0.58, 0.18, 0.18), vec3(0.36, 0.4, 0.48), vLife);
        alpha = sin(vLife * 3.14159) * 0.26;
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
      uOrigins: {
        value: [
          new THREE.Vector3(0, 0.02, -3.45),
          new THREE.Vector3(0, 0.02, -3.45),
          new THREE.Vector3(0, 0.02, -3.45),
          new THREE.Vector3(0, 0.02, -3.45),
        ],
      },
      uOriginCount: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;

  return {
    count,
    points,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

/**
 * 10,500-particle desktop / 4,000 mobile continuous emerald Dijkstra flow stream
 * PLUS glowing rounded-corner core guide lines & directional arrowheads/chevrons!
 */
export function buildDijkstraFlowSystem(
  routes: ComputedRoute[],
  isMobile: boolean
): {
  particleCount: number;
  flowGeo: THREE.BufferGeometry;
  guideGroup: THREE.Group;
  disposeGuides: () => void;
} {
  const count = isMobile ? 4000 : 10500;
  const rng = mulberry32(771199);

  const edges: Array<{ ax: number; az: number; bx: number; bz: number; len: number; accum: number }> = [];
  let totalLen = 0;
  const guideGroup = new THREE.Group();
  const guideDisposables: Array<{ dispose: () => void }> = [];

  const guideLineMat = new THREE.LineBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.92,
  });
  const chevronMat = new THREE.MeshBasicMaterial({
    color: '#ecfdf5',
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
  });
  guideDisposables.push(guideLineMat, chevronMat);

  // Small directional arrowhead triangle (points along +Z in local space)
  const chevronGeo = new THREE.ConeGeometry(0.24, 0.52, 3);
  chevronGeo.rotateX(Math.PI / 2);
  guideDisposables.push(chevronGeo);

  for (const r of routes) {
    if (r.points.length < 2) continue;

    // Build crisp rounded-corner polyline guide curve
    const curvePts: THREE.Vector3[] = [];
    for (let i = 0; i < r.points.length; i++) {
      const [px, pz] = r.points[i];
      if (i > 0 && i < r.points.length - 1) {
        const [ax, az] = r.points[i - 1];
        const [bx, bz] = r.points[i + 1];
        const v1x = px - ax, v1z = pz - az;
        const v2x = bx - px, v2z = bz - pz;
        const l1 = Math.hypot(v1x, v1z);
        const l2 = Math.hypot(v2x, v2z);
        const cut = Math.min(0.45, l1 * 0.3, l2 * 0.3);
        const sX = px - (v1x / Math.max(l1, 0.01)) * cut;
        const sZ = pz - (v1z / Math.max(l1, 0.01)) * cut;
        const eX = px + (v2x / Math.max(l2, 0.01)) * cut;
        const eZ = pz + (v2z / Math.max(l2, 0.01)) * cut;
        const bez = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(sX, 0.36, sZ),
          new THREE.Vector3(px, 0.36, pz),
          new THREE.Vector3(eX, 0.36, eZ)
        );
        curvePts.push(...bez.getPoints(6));
      } else {
        curvePts.push(new THREE.Vector3(px, 0.36, pz));
      }
    }

    const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
    guideDisposables.push(lineGeo);
    guideGroup.add(new THREE.Line(lineGeo, guideLineMat));

    // Place directional glowing chevrons along route edges pointing toward safe exit
    for (let i = 0; i < r.points.length - 1; i++) {
      const [ax, az] = r.points[i];
      const [bx, bz] = r.points[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.01) continue;
      totalLen += len;
      edges.push({ ax, az, bx, bz, len, accum: totalLen });

      if (len >= 2.1) {
        const chev = new THREE.Mesh(chevronGeo, chevronMat);
        chev.position.set((ax + bx) / 2, 0.44, (az + bz) / 2);
        chev.rotation.y = Math.atan2(bx - ax, bz - az);
        guideGroup.add(chev);
      }
    }
  }

  const pos = new Float32Array(count * 3);
  const segA = new Float32Array(count * 3);
  const segB = new Float32Array(count * 3);
  const flowMeta = new Float32Array(count * 4);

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
      segA[i3 + 1] = 0.36;
      segA[i3 + 2] = edge.az;
      segB[i3] = edge.bx;
      segB[i3 + 1] = 0.36;
      segB[i3 + 2] = edge.bz;

      flowMeta[i4] = rng();
      flowMeta[i4 + 1] = (rng() - 0.5) * 0.36;
      flowMeta[i4 + 2] = (rng() - 0.5) * 0.2;
      flowMeta[i4 + 3] = (0.52 + rng() * 0.42) / Math.max(0.8, edge.len * 0.3);
    }
  }

  const flowGeo = new THREE.BufferGeometry();
  flowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  flowGeo.setAttribute('aSegA', new THREE.BufferAttribute(segA, 3));
  flowGeo.setAttribute('aSegB', new THREE.BufferAttribute(segB, 3));
  flowGeo.setAttribute('aFlowMeta', new THREE.BufferAttribute(flowMeta, 4));
  flowGeo.computeBoundingSphere();

  return {
    particleCount: edges.length > 0 ? count : 0,
    flowGeo,
    guideGroup,
    disposeGuides: () => {
      for (const d of guideDisposables) d.dispose();
    },
  };
}

/**
 * 6-Camera Cat6 Gigabit LAN streaming packet arcs.
 */
export function buildLanPacketArc(isMobile: boolean): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  dispose: () => void;
} {
  const count = isMobile ? 600 : 1400;
  const rng = mulberry32(314159);
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const camSrcArr = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const camIdx = i % CAMERAS.length;
    const cam = CAMERAS[camIdx];
    camSrcArr[i * 3] = cam.position[0];
    camSrcArr[i * 3 + 1] = cam.position[1];
    camSrcArr[i * 3 + 2] = cam.position[2];

    meta[i * 4] = rng();
    meta[i * 4 + 1] = camIdx;
    meta[i * 4 + 2] = (rng() - 0.5) * 0.22;
    meta[i * 4 + 3] = 0.9 + rng() * 0.9;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aCamSrc', new THREE.BufferAttribute(camSrcArr, 3));
  geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 4));

  const vert = /* glsl */ `
    attribute vec3 aCamSrc;
    attribute vec4 aMeta;
    uniform float uTime;
    uniform float uStatic;
    uniform float uMode;
    varying float vLane;
    varying float vFade;
    void main() {
      float camIdx = aMeta.y;
      vec3 node1 = vec3(-11.4, 2.0, 0.8);
      vec3 node2 = vec3(11.4, 2.0, -0.8);

      bool toNode2 = (uMode > 0.5 && uMode < 1.5 && camIdx >= 3.0);
      vec3 dst = toNode2 ? node2 : node1;

      float t = fract(aMeta.x + (uStatic > 0.5 ? 0.0 : uTime * (uMode > 1.5 ? 0.58 : 0.36)));
      vec3 mid = (aCamSrc + dst) * 0.5 + vec3(0.0, 2.8 + mod(camIdx, 2.0) * 0.65, aMeta.z * 2.5);
      vec3 p = mix(mix(aCamSrc, mid, t), mix(mid, dst, t), t);
      p.y += aMeta.z * 0.5;

      vLane = toNode2 ? 1.0 : (uMode > 1.5 && camIdx >= 3.0 ? 2.0 : 0.0);
      vFade = sin(t * 3.14159);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = clamp((aMeta.w * 50.0) / max(1.0, -mv.z), 1.8, 9.5);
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
        ? vec3(0.96, 0.62, 0.04)
        : vLane > 0.5
          ? vec3(0.14, 0.9, 0.98)
          : vec3(0.28, 0.72, 1.0);
      gl_FragColor = vec4(col + vec3(0.18 * soft), soft * vFade * uOpacity);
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

/**
 * Subtle architectural ground compass/datum rings, cardinal ticks, and outer
 * footprint brackets at y = 0.01 for grounded close-up LiDAR presentation.
 */
export function buildGroundDatumOverlay(): {
  lines: THREE.LineSegments;
  material: THREE.LineBasicMaterial;
  dispose: () => void;
} {
  const pts: number[] = [];
  const y = 0.01;

  const pushCircle = (r: number, segs: number, dashSkip = 0) => {
    for (let i = 0; i < segs; i++) {
      if (dashSkip > 0 && i % dashSkip === 0) continue;
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      pts.push(Math.cos(a0) * r, y, Math.sin(a0) * r, Math.cos(a1) * r, y, Math.sin(a1) * r);
    }
  };

  // Concentric architectural datum rings framing the 18m × 11m mall footprint
  pushCircle(11.6, 96, 0);
  pushCircle(13.0, 96, 4);

  // Subtle cardinal & diagonal compass radial ticks outside inner ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const isCardinal = i % 2 === 0;
    const r0 = isCardinal ? 11.2 : 11.6;
    const r1 = isCardinal ? 13.8 : 13.1;
    pts.push(Math.cos(a) * r0, y, Math.sin(a) * r0, Math.cos(a) * r1, y, Math.sin(a) * r1);
  }

  // Crisp CAD corner framing brackets around the 18m × 11m mall base
  const bx = BUILDING_DIMENSIONS.width / 2 + 0.9;
  const bz = BUILDING_DIMENSIONS.depth / 2 + 0.9;
  const arm = 1.65;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = sx * bx;
      const z = sz * bz;
      pts.push(x, y, z, x - sx * arm, y, z);
      pts.push(x, y, z, x, y, z - sz * arm);
    }
  }

  // Faint longitudinal/cross datum axes outside footprint only
  pts.push(-14.2, y, 0, -bx - 0.6, y, 0);
  pts.push(bx + 0.6, y, 0, 14.2, y, 0);
  pts.push(0, y, -13.6, 0, y, -bz - 0.6);
  pts.push(0, y, bz + 0.6, 0, y, 13.6);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const material = new THREE.LineBasicMaterial({
    color: '#60a5fa',
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, material);

  return {
    lines,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

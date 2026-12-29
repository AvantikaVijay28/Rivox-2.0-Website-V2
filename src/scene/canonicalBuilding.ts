import type { ExitId, HazardToggleId, ZoneId } from '../types/rivox';

export interface RectZone {
  id: ZoneId;
  label: string;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  center: [number, number];
  floorTint: string;
  cameraId: string;
}

export interface WallSegment {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  exterior: boolean;
  delay: number;
}

export interface DoorOpening {
  id: string;
  x: number;
  z: number;
  orientation: 'x' | 'z';
  width: number;
  isExit: boolean;
  exitId?: ExitId;
  label?: string;
}

export interface WindowOpening {
  id: string;
  x: number;
  z: number;
  orientation: 'x' | 'z';
  width: number;
}

export interface CameraSpec {
  id: string;
  label: string;
  zoneId: ZoneId;
  position: [number, number, number];
  baseYaw: number;
  pitch: number;
  fovAngle: number;
  range: number;
  coversExit?: ExitId;
  nodeGroup: 1 | 2;
}

/**
 * Canonical Building JSON — 6-Zone, 6-Camera, 3-Exit Indoor Mall Concourse.
 * Single spatial source of truth shared across:
 * - GPU Particle-Physics LiDAR Engine (particleFieldBuilder.ts / ParticleTwinEngine.tsx)
 * - Deterministic Multi-Hazard Dijkstra Graph (evacuationGraph.ts)
 * - 2D-First Tactical Twin Sandbox (ConsoleHandoffView.tsx)
 * - Static Architectural SVG WebGL Fallback (BuildingFallbackSvg.tsx)
 */
export const BUILDING_DIMENSIONS = {
  width: 18,
  depth: 11,
  wallHeight: 3.3,
  wallThickness: 0.24,
  doorHeight: 2.35,
  windowSill: 1.0,
  windowTop: 2.45,
} as const;

export const ROOM_ZONES: RectZone[] = [
  {
    id: 'WEST_RETAIL',
    label: 'WEST RETAIL',
    xMin: -9.0,
    xMax: -3.2,
    zMin: -5.5,
    zMax: -1.4,
    center: [-6.1, -3.45],
    floorTint: '#0e1421',
    cameraId: 'CAM-03',
  },
  {
    id: 'FOOD_COURT',
    label: 'FOOD COURT',
    xMin: -3.2,
    xMax: 3.2,
    zMin: -5.5,
    zMax: -1.4,
    center: [0.0, -3.45],
    floorTint: '#101726',
    cameraId: 'CAM-02',
  },
  {
    id: 'EAST_RETAIL',
    label: 'EAST RETAIL',
    xMin: 3.2,
    xMax: 9.0,
    zMin: -5.5,
    zMax: -1.4,
    center: [6.1, -3.45],
    floorTint: '#0e1421',
    cameraId: 'CAM-04',
  },
  {
    id: 'CENTRAL_CONCOURSE',
    label: 'CENTRAL CONCOURSE',
    xMin: -9.0,
    xMax: 9.0,
    zMin: -1.4,
    zMax: 1.8,
    center: [0.0, 0.2],
    floorTint: '#11192a',
    cameraId: 'CAM-01',
  },
  {
    id: 'SERVICE_CORRIDOR',
    label: 'SERVICE CORRIDOR',
    xMin: -9.0,
    xMax: -2.4,
    zMin: 1.8,
    zMax: 5.5,
    center: [-5.7, 3.65],
    floorTint: '#0d131f',
    cameraId: 'CAM-05',
  },
  {
    id: 'SECURITY_HUB',
    label: 'SECURITY HUB',
    xMin: 2.4,
    xMax: 9.0,
    zMin: 1.8,
    zMax: 5.5,
    center: [5.7, 3.65],
    floorTint: '#0d1320',
    cameraId: 'CAM-06',
  },
];

// South Atrium vestibule bounds (open continuation of CENTRAL_CONCOURSE to MAIN EXIT)
export const SOUTH_VESTIBULE = {
  xMin: -2.4,
  xMax: 2.4,
  zMin: 1.8,
  zMax: 5.5,
  center: [0.0, 3.65] as [number, number],
};

export const DOORS: DoorOpening[] = [
  // 3 Tagged Exterior Exits
  { id: 'MAIN_EXIT_DOOR', x: 0.0, z: 5.5, orientation: 'x', width: 2.2, isExit: true, exitId: 'MAIN_EXIT', label: 'MAIN EXIT' },
  { id: 'NORTH_EXIT_DOOR', x: 0.0, z: -5.5, orientation: 'x', width: 2.0, isExit: true, exitId: 'NORTH_EXIT', label: 'NORTH EXIT' },
  { id: 'EAST_EXIT_DOOR', x: 9.0, z: 0.1, orientation: 'z', width: 1.8, isExit: true, exitId: 'EAST_EXIT', label: 'EAST EXIT' },

  // Interior Portals
  { id: 'D_WC', x: -6.1, z: -1.4, orientation: 'x', width: 1.5, isExit: false },
  { id: 'D_FC', x: 0.0, z: -1.4, orientation: 'x', width: 1.9, isExit: false },
  { id: 'D_EC', x: 6.1, z: -1.4, orientation: 'x', width: 1.5, isExit: false },
  { id: 'D_WF', x: -3.2, z: -3.45, orientation: 'z', width: 1.35, isExit: false },
  { id: 'D_FE', x: 3.2, z: -3.45, orientation: 'z', width: 1.35, isExit: false },
  { id: 'D_SVC', x: -5.8, z: 1.8, orientation: 'x', width: 1.4, isExit: false },
  { id: 'D_SV_S', x: -2.4, z: 3.65, orientation: 'z', width: 1.3, isExit: false },
  { id: 'D_SHC', x: 5.7, z: 1.8, orientation: 'x', width: 1.4, isExit: false },
  { id: 'D_SH_S', x: 2.4, z: 3.65, orientation: 'z', width: 1.3, isExit: false },
];

export const WINDOWS: WindowOpening[] = [
  { id: 'WIN_WEST_N', x: -6.1, z: -5.5, orientation: 'x', width: 2.8 },
  { id: 'WIN_EAST_N', x: 6.1, z: -5.5, orientation: 'x', width: 2.8 },
  { id: 'WIN_WEST_W1', x: -9.0, z: -3.45, orientation: 'z', width: 2.2 },
  { id: 'WIN_CONC_W', x: -9.0, z: 0.2, orientation: 'z', width: 2.0 },
  { id: 'WIN_EAST_E1', x: 9.0, z: -3.45, orientation: 'z', width: 2.2 },
  { id: 'WIN_SEC_E', x: 9.0, z: 3.65, orientation: 'z', width: 2.2 },
  { id: 'WIN_SEC_S', x: 5.7, z: 5.5, orientation: 'x', width: 2.8 },
  { id: 'WIN_SVC_S', x: -5.8, z: 5.5, orientation: 'x', width: 2.6 },
];

const T = BUILDING_DIMENSIONS.wallThickness;

function segX(id: string, x1: number, x2: number, z: number, exterior: boolean, delay: number): WallSegment {
  return { id, x: (x1 + x2) / 2, z, w: Math.abs(x2 - x1), d: T, exterior, delay };
}

function segZ(id: string, z1: number, z2: number, x: number, exterior: boolean, delay: number): WallSegment {
  return { id, x, z: (z1 + z2) / 2, w: T, d: Math.abs(z2 - z1), exterior, delay };
}

export const WALL_SEGMENTS: WallSegment[] = [
  // North exterior (z = -5.5): gaps for WIN_WEST_N (-7.5..-4.7), NORTH_EXIT (-1.0..1.0), WIN_EAST_N (4.7..7.5)
  segX('WN_1', -9.12, -7.5, -5.5, true, 0.0),
  segX('WN_2', -4.7, -1.0, -5.5, true, 0.05),
  segX('WN_3', 1.0, 4.7, -5.5, true, 0.1),
  segX('WN_4', 7.5, 9.12, -5.5, true, 0.15),

  // South exterior (z = +5.5): gaps for WIN_SVC_S (-7.1..-4.5), MAIN_EXIT (-1.1..1.1), WIN_SEC_S (4.3..7.1)
  segX('WS_1', -9.12, -7.1, 5.5, true, 0.06),
  segX('WS_2', -4.5, -1.1, 5.5, true, 0.12),
  segX('WS_3', 1.1, 4.3, 5.5, true, 0.18),
  segX('WS_4', 7.1, 9.12, 5.5, true, 0.24),

  // West exterior (x = -9.0): gaps for WIN_WEST_W1 (-4.55..-2.35), WIN_CONC_W (-0.8..1.2)
  segZ('WW_1', -5.5, -4.55, -9.0, true, 0.04),
  segZ('WW_2', -2.35, -0.8, -9.0, true, 0.11),
  segZ('WW_3', 1.2, 5.5, -9.0, true, 0.2),

  // East exterior (x = +9.0): gaps for WIN_EAST_E1 (-4.55..-2.35), EAST_EXIT (-0.8..1.0), WIN_SEC_E (2.55..4.75)
  segZ('WE_1', -5.5, -4.55, 9.0, true, 0.16),
  segZ('WE_2', -2.35, -0.8, 9.0, true, 0.22),
  segZ('WE_3', 1.0, 2.55, 9.0, true, 0.28),
  segZ('WE_4', 4.75, 5.5, 9.0, true, 0.34),

  // North concourse divider (z = -1.4): gaps for D_WC (-6.85..-5.35), D_FC (-0.95..0.95), D_EC (5.35..6.85)
  segX('WI_N1', -9.0, -6.85, -1.4, false, 0.38),
  segX('WI_N2', -5.35, -0.95, -1.4, false, 0.44),
  segX('WI_N3', 0.95, 5.35, -1.4, false, 0.5),
  segX('WI_N4', 6.85, 9.0, -1.4, false, 0.54),

  // North vertical partitions (x = -3.2 & x = +3.2): gaps for D_WF & D_FE (-4.125..-2.775)
  segZ('WI_WF1', -5.5, -4.125, -3.2, false, 0.56),
  segZ('WI_WF2', -2.775, -1.4, -3.2, false, 0.6),
  segZ('WI_FE1', -5.5, -4.125, 3.2, false, 0.58),
  segZ('WI_FE2', -2.775, -1.4, 3.2, false, 0.62),

  // South concourse divider (z = +1.8): OPEN central atrium (-2.4..+2.4)! Gaps for D_SVC (-6.5..-5.1) & D_SHC (5.0..6.4)
  segX('WI_S1', -9.0, -6.5, 1.8, false, 0.42),
  segX('WI_S2', -5.1, -2.4, 1.8, false, 0.48),
  segX('WI_S3', 2.4, 5.0, 1.8, false, 0.52),
  segX('WI_S4', 6.4, 9.0, 1.8, false, 0.56),

  // South vertical walls (x = -2.4 & x = +2.4): gaps for D_SV_S & D_SH_S (3.0..4.3)
  segZ('WI_SV1', 1.8, 3.0, -2.4, false, 0.64),
  segZ('WI_SV2', 4.3, 5.5, -2.4, false, 0.68),
  segZ('WI_SH1', 1.8, 3.0, 2.4, false, 0.66),
  segZ('WI_SH2', 4.3, 5.5, 2.4, false, 0.7),
];

function makeCam(
  id: string,
  label: string,
  zoneId: ZoneId,
  pos: [number, number, number],
  target: [number, number],
  fovAngle: number,
  range: number,
  nodeGroup: 1 | 2,
  coversExit?: ExitId
): CameraSpec {
  const dx = target[0] - pos[0];
  const dz = target[1] - pos[2];
  return {
    id,
    label,
    zoneId,
    position: pos,
    baseYaw: Math.atan2(dx, dz),
    pitch: Math.atan2(pos[1] - 0.18, Math.hypot(dx, dz)),
    fovAngle,
    range,
    coversExit,
    nodeGroup,
  };
}

/**
 * 6 Physical CCTV Cameras mapping 1-to-1 with Act 05 compute splits:
 * - Standalone (6 + 0): CAM-01..CAM-06 on Node 01
 * - Distributed (3 + 3): CAM-01..03 on Node 01, CAM-04..06 on Node 02
 */
export const CAMERAS: CameraSpec[] = [
  makeCam('CAM-01', 'Central Concourse W', 'CENTRAL_CONCOURSE', [-8.35, 2.95, 1.15], [-1.5, 0.2], 0.34, 5.6, 1, 'MAIN_EXIT'),
  makeCam('CAM-02', 'Food Court N', 'FOOD_COURT', [-2.55, 2.95, -4.95], [0.2, -2.9], 0.36, 4.5, 1, 'NORTH_EXIT'),
  makeCam('CAM-03', 'West Retail NW', 'WEST_RETAIL', [-8.4, 2.95, -4.95], [-5.7, -3.1], 0.35, 4.3, 1),
  makeCam('CAM-04', 'East Retail NE', 'EAST_RETAIL', [8.4, 2.95, -4.95], [5.8, -3.0], 0.35, 4.3, 2, 'EAST_EXIT'),
  makeCam('CAM-05', 'Service Corridor SW', 'SERVICE_CORRIDOR', [-8.4, 2.95, 4.95], [-5.4, 3.3], 0.35, 4.4, 2),
  makeCam('CAM-06', 'Security Hub SE', 'SECURITY_HUB', [8.4, 2.95, 4.95], [5.5, 3.3], 0.35, 4.4, 2),
];

export const SPEAKER_POSITIONS: Array<{ id: string; zoneId: ZoneId; pos: [number, number] }> = [
  { id: 'SPK-CONC-W', zoneId: 'CENTRAL_CONCOURSE', pos: [-5.2, 0.2] },
  { id: 'SPK-CONC-C', zoneId: 'CENTRAL_CONCOURSE', pos: [0.0, 0.2] },
  { id: 'SPK-CONC-E', zoneId: 'CENTRAL_CONCOURSE', pos: [5.4, 0.2] },
  { id: 'SPK-SOUTH', zoneId: 'CENTRAL_CONCOURSE', pos: [0.0, 3.6] },
];

export const EXIT_BEACONS: Array<{ id: ExitId; label: string; pos: [number, number]; outside: [number, number] }> = [
  { id: 'MAIN_EXIT', label: 'MAIN EXIT', pos: [0.0, 5.5], outside: [0.0, 6.75] },
  { id: 'NORTH_EXIT', label: 'NORTH EXIT', pos: [0.0, -5.5], outside: [0.0, -6.75] },
  { id: 'EAST_EXIT', label: 'EAST EXIT', pos: [9.0, 0.1], outside: [10.35, 0.1] },
];

export const HAZARD_TOGGLE_LOCATIONS: Record<HazardToggleId, { label: string; pos: [number, number]; zoneId?: ZoneId }> = {
  FOOD_COURT: { label: 'Food Court', pos: [0.0, -3.45], zoneId: 'FOOD_COURT' },
  EAST_RETAIL: { label: 'East Retail', pos: [6.1, -3.45], zoneId: 'EAST_RETAIL' },
  SERVICE_CORRIDOR: { label: 'Service Corridor', pos: [-5.7, 3.65], zoneId: 'SERVICE_CORRIDOR' },
  NORTH_EXIT_APPROACH: { label: 'North Exit Approach', pos: [0.0, -5.25] },
};

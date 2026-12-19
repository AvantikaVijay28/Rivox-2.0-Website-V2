import type { ExitId, RoomId } from '../types/rivox';

export interface RectZone {
  id: RoomId;
  label: string;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  center: [number, number];
  floorTint: string;
  cameraId?: string;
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
  roomId: RoomId;
  position: [number, number, number];
  baseYaw: number;
  pitch: number;
  fovAngle: number;
  range: number;
  coversExit?: ExitId;
}

/**
 * Canonical Building JSON — single spatial source of truth shared across:
 * - Three.js 3D Digital Twin (buildingGeometry.ts)
 * - Deterministic Dijkstra Evacuation Graph (evacuationGraph.ts)
 * - 2D-First Tactical Twin Sandbox (ConsoleHandoffView.tsx)
 * - Static Architectural SVG WebGL Fallback (BuildingFallbackSvg.tsx)
 */
export const BUILDING_DIMENSIONS = {
  width: 14,
  depth: 10,
  wallHeight: 2.85,
  wallThickness: 0.22,
  doorHeight: 2.12,
  windowSill: 0.92,
  windowTop: 2.15,
} as const;

export const ROOM_ZONES: RectZone[] = [
  {
    id: 'BEDROOM',
    label: 'BEDROOM',
    xMin: -7.0,
    xMax: -0.5,
    zMin: -5.0,
    zMax: -0.8,
    center: [-3.75, -2.9],
    floorTint: '#11192a',
    cameraId: 'CAM-03',
  },
  {
    id: 'STUDY',
    label: 'STUDY',
    xMin: -0.5,
    xMax: 7.0,
    zMin: -5.0,
    zMax: -0.8,
    center: [3.25, -2.9],
    floorTint: '#101829',
    cameraId: 'CAM-04',
  },
  {
    id: 'CORRIDOR',
    label: 'CORRIDOR',
    xMin: -7.0,
    xMax: 7.0,
    zMin: -0.8,
    zMax: 1.0,
    center: [0.0, 0.1],
    floorTint: '#0f1727',
  },
  {
    id: 'LIVING_ROOM',
    label: 'LIVING ROOM',
    xMin: -7.0,
    xMax: 0.4,
    zMin: 1.0,
    zMax: 5.0,
    center: [-3.3, 3.0],
    floorTint: '#111a2c',
    cameraId: 'CAM-01',
  },
  {
    id: 'KITCHEN',
    label: 'KITCHEN',
    xMin: 0.4,
    xMax: 7.0,
    zMin: 1.0,
    zMax: 5.0,
    center: [3.7, 3.0],
    floorTint: '#10192b',
    cameraId: 'CAM-02',
  },
];

export const DOORS: DoorOpening[] = [
  {
    id: 'MAIN_EXIT_DOOR',
    x: -3.3,
    z: 5.0,
    orientation: 'x',
    width: 1.45,
    isExit: true,
    exitId: 'MAIN_EXIT',
    label: 'MAIN EXIT',
  },
  {
    id: 'NORTH_EXIT_DOOR',
    x: 3.25,
    z: -5.0,
    orientation: 'x',
    width: 1.45,
    isExit: true,
    exitId: 'NORTH_EXIT',
    label: 'NORTH EXIT',
  },
  { id: 'D_BC', x: -3.4, z: -0.8, orientation: 'x', width: 1.18, isExit: false },
  { id: 'D_SC', x: 3.25, z: -0.8, orientation: 'x', width: 1.18, isExit: false },
  { id: 'D_BS', x: -0.5, z: -2.9, orientation: 'z', width: 1.12, isExit: false },
  { id: 'D_LC', x: -3.3, z: 1.0, orientation: 'x', width: 1.24, isExit: false },
  { id: 'D_KC', x: 3.6, z: 1.0, orientation: 'x', width: 1.18, isExit: false },
  { id: 'D_LK', x: 0.4, z: 3.0, orientation: 'z', width: 1.25, isExit: false },
];

export const WINDOWS: WindowOpening[] = [
  { id: 'WIN_BED_N', x: -3.75, z: -5.0, orientation: 'x', width: 2.3 },
  { id: 'WIN_BED_W', x: -7.0, z: -2.9, orientation: 'z', width: 1.9 },
  { id: 'WIN_STUDY_E', x: 7.0, z: -2.9, orientation: 'z', width: 1.9 },
  { id: 'WIN_CORR_W', x: -7.0, z: 0.1, orientation: 'z', width: 0.9 },
  { id: 'WIN_CORR_E', x: 7.0, z: 0.1, orientation: 'z', width: 0.9 },
  { id: 'WIN_LIVING_W', x: -7.0, z: 3.0, orientation: 'z', width: 2.1 },
  { id: 'WIN_KITCHEN_S', x: 3.9, z: 5.0, orientation: 'x', width: 2.4 },
  { id: 'WIN_KITCHEN_E', x: 7.0, z: 3.0, orientation: 'z', width: 1.8 },
];

const T = BUILDING_DIMENSIONS.wallThickness;

function segX(id: string, x1: number, x2: number, z: number, exterior: boolean, delay: number): WallSegment {
  return { id, x: (x1 + x2) / 2, z, w: Math.abs(x2 - x1), d: T, exterior, delay };
}

function segZ(id: string, z1: number, z2: number, x: number, exterior: boolean, delay: number): WallSegment {
  return { id, x, z: (z1 + z2) / 2, w: T, d: Math.abs(z2 - z1), exterior, delay };
}

export const WALL_SEGMENTS: WallSegment[] = [
  // North exterior wall (z = -5.0): gap for NORTH_EXIT_DOOR (2.525..3.975) & WIN_BED_N (-4.9..-2.6)
  segX('WN_1', -7.11, -4.9, -5.0, true, 0.0),
  segX('WN_2', -2.6, 2.525, -5.0, true, 0.06),
  segX('WN_3', 3.975, 7.11, -5.0, true, 0.12),

  // South exterior wall (z = +5.0): gap for MAIN_EXIT_DOOR (-4.025..-2.575) & WIN_KITCHEN_S (2.7..5.1)
  segX('WS_1', -7.11, -4.025, 5.0, true, 0.08),
  segX('WS_2', -2.575, 2.7, 5.0, true, 0.14),
  segX('WS_3', 5.1, 7.11, 5.0, true, 0.2),

  // West exterior wall (x = -7.0): gaps for WIN_BED_W (-3.85..-1.95), WIN_CORR_W (-0.35..0.55), WIN_LIVING_W (1.95..4.05)
  segZ('WW_1', -5.0, -3.85, -7.0, true, 0.04),
  segZ('WW_2', -1.95, -0.35, -7.0, true, 0.1),
  segZ('WW_3', 0.55, 1.95, -7.0, true, 0.16),
  segZ('WW_4', 4.05, 5.0, -7.0, true, 0.22),

  // East exterior wall (x = +7.0): gaps for WIN_STUDY_E (-3.85..-1.95), WIN_CORR_E (-0.35..0.55), WIN_KITCHEN_E (2.1..3.9)
  segZ('WE_1', -5.0, -3.85, 7.0, true, 0.18),
  segZ('WE_2', -1.95, -0.35, 7.0, true, 0.24),
  segZ('WE_3', 0.55, 2.1, 7.0, true, 0.3),
  segZ('WE_4', 3.9, 5.0, 7.0, true, 0.34),

  // Interior North Divider (z = -0.8): gaps for D_BC (-3.99..-2.81) & D_SC (2.66..3.84)
  segX('WI_N1', -7.0, -3.99, -0.8, false, 0.38),
  segX('WI_N2', -2.81, 2.66, -0.8, false, 0.44),
  segX('WI_N3', 3.84, 7.0, -0.8, false, 0.5),

  // Interior South Divider (z = +1.0): gaps for D_LC (-3.92..-2.68) & D_KC (3.01..4.19)
  segX('WI_S1', -7.0, -3.92, 1.0, false, 0.42),
  segX('WI_S2', -2.68, 3.01, 1.0, false, 0.48),
  segX('WI_S3', 4.19, 7.0, 1.0, false, 0.54),

  // Interior North Partition (x = -0.5, z = -5.0..-0.8): gap for D_BS (-3.46..-2.34)
  segZ('WI_BS1', -5.0, -3.46, -0.5, false, 0.56),
  segZ('WI_BS2', -2.34, -0.8, -0.5, false, 0.6),

  // Interior South Partition (x = +0.4, z = +1.0..+5.0): gap for D_LK (2.375..3.625)
  segZ('WI_LK1', 1.0, 2.375, 0.4, false, 0.58),
  segZ('WI_LK2', 3.625, 5.0, 0.4, false, 0.62),
];

export const CAMERAS: CameraSpec[] = [
  {
    id: 'CAM-01',
    label: 'Living Room NW',
    roomId: 'LIVING_ROOM',
    position: [-6.45, 2.52, 1.48],
    baseYaw: Math.atan2(-3.3 - -6.45, 3.0 - 1.48),
    pitch: Math.atan2(2.52 - 0.15, Math.hypot(-3.3 - -6.45, 3.0 - 1.48)),
    fovAngle: 0.36,
    range: 4.1,
    coversExit: 'MAIN_EXIT',
  },
  {
    id: 'CAM-02',
    label: 'Kitchen NE',
    roomId: 'KITCHEN',
    position: [6.45, 2.52, 1.48],
    baseYaw: Math.atan2(3.4 - 6.45, 2.9 - 1.48),
    pitch: Math.atan2(2.52 - 0.15, Math.hypot(3.4 - 6.45, 2.9 - 1.48)),
    fovAngle: 0.36,
    range: 4.0,
  },
  {
    id: 'CAM-03',
    label: 'Bedroom NW',
    roomId: 'BEDROOM',
    position: [-6.45, 2.52, -4.45],
    baseYaw: Math.atan2(-3.4 - -6.45, -2.85 - -4.45),
    pitch: Math.atan2(2.52 - 0.15, Math.hypot(-3.4 - -6.45, -2.85 - -4.45)),
    fovAngle: 0.36,
    range: 4.0,
  },
  {
    id: 'CAM-04',
    label: 'Study SE',
    roomId: 'STUDY',
    position: [6.45, 2.52, -1.3],
    baseYaw: Math.atan2(3.25 - 6.45, -3.05 - -1.3),
    pitch: Math.atan2(2.52 - 0.15, Math.hypot(3.25 - 6.45, -3.05 - -1.3)),
    fovAngle: 0.37,
    range: 4.2,
    coversExit: 'NORTH_EXIT',
  },
];

export const SPEAKER_POSITIONS: Array<{ id: string; roomId: RoomId; pos: [number, number] }> = [
  { id: 'SPK-CORR-W', roomId: 'CORRIDOR', pos: [-3.3, 0.1] },
  { id: 'SPK-CORR-E', roomId: 'CORRIDOR', pos: [3.25, 0.1] },
  { id: 'SPK-BED', roomId: 'BEDROOM', pos: [-3.4, -2.5] },
  { id: 'SPK-STUDY', roomId: 'STUDY', pos: [3.25, -2.6] },
];

export const EXIT_BEACONS: Array<{ id: ExitId; label: string; pos: [number, number]; outside: [number, number] }> = [
  { id: 'MAIN_EXIT', label: 'MAIN EXIT', pos: [-3.3, 5.0], outside: [-3.3, 6.15] },
  { id: 'NORTH_EXIT', label: 'NORTH EXIT', pos: [3.25, -5.0], outside: [3.25, -6.15] },
];

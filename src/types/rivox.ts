export type RoomId = 'LIVING_ROOM' | 'KITCHEN' | 'CORRIDOR' | 'BEDROOM' | 'STUDY';

export type HazardRoomId = 'KITCHEN' | 'LIVING_ROOM' | 'STUDY';

export type ExitId = 'MAIN_EXIT' | 'NORTH_EXIT';

export type ThreatSimMode = 'normal' | 'false_alarm' | 'confirmed_threat';

export type ComputeMode = 'standalone' | 'distributed' | 'failover';

export type UserRole = 'ADMIN' | 'OPERATOR' | 'VIEWER';

export interface AuthenticatedSession {
  email: string;
  role: UserRole;
  name: string;
  authenticatedAt: string;
}

export interface ActDefinition {
  index: number;
  code: string;
  id: string;
  shortLabel: string;
  title: string;
}

export const ACTS: ActDefinition[] = [
  { index: 0, code: '00', id: 'act-hero', shortLabel: 'Overview', title: 'Spatial Surveillance Reveal' },
  { index: 1, code: '01', id: 'act-ingestion', shortLabel: 'Ingestion', title: '2D Floor Plan to Canonical JSON' },
  { index: 2, code: '02', id: 'act-twin', shortLabel: '3D Twin', title: 'Twin Assembly & MediaMTX Fan-Out' },
  { index: 3, code: '03', id: 'act-cascade', shortLabel: 'AI Cascade', title: 'Cascaded Threat Intelligence' },
  { index: 4, code: '04', id: 'act-evacuation', shortLabel: 'Evacuation', title: 'Hazard Lock & Dijkstra Routing' },
  { index: 5, code: '05', id: 'act-search', shortLabel: 'Search & LAN', title: 'Grounded Search & Dual-Laptop Failover' },
  { index: 6, code: '06', id: 'act-launch', shortLabel: 'Console', title: 'Launch Operations Console' },
];

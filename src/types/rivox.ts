export type ZoneId =
  | 'CENTRAL_CONCOURSE'
  | 'FOOD_COURT'
  | 'WEST_RETAIL'
  | 'EAST_RETAIL'
  | 'SERVICE_CORRIDOR'
  | 'SECURITY_HUB';

export type HazardToggleId =
  | 'FOOD_COURT'
  | 'EAST_RETAIL'
  | 'SERVICE_CORRIDOR'
  | 'NORTH_EXIT_APPROACH';

export type ExitId = 'MAIN_EXIT' | 'NORTH_EXIT' | 'EAST_EXIT';

export type ThreatSimMode = 'normal' | 'false_alarm' | 'confirmed_threat';

export type ThreatPipelineType = 'fire' | 'violence';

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
  { index: 2, code: '02', id: 'act-twin', shortLabel: '3D Twin', title: '6-Camera Mall Twin & MediaMTX' },
  { index: 3, code: '03', id: 'act-cascade', shortLabel: 'AI Cascade', title: 'Cascaded Threat Intelligence' },
  { index: 4, code: '04', id: 'act-evacuation', shortLabel: 'Evacuation', title: 'Multi-Hazard Lock & Dijkstra Flow' },
  { index: 5, code: '05', id: 'act-search', shortLabel: 'Search & LAN', title: 'Grounded Search & 3+3 Failover' },
  { index: 6, code: '06', id: 'act-launch', shortLabel: 'Console', title: 'Launch Operations Console' },
];

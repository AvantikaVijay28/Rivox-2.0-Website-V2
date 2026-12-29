import type { ExitId, HazardToggleId, ZoneId } from '../types/rivox';

export interface GraphNode {
  id: string;
  x: number;
  z: number;
  zoneId: ZoneId | 'EXIT';
  exitId?: ExitId;
}

export interface ComputedRoute {
  originZone: ZoneId;
  originLabel: string;
  exitId: ExitId;
  nodeIds: string[];
  points: Array<[number, number]>;
  distanceMeters: number;
}

export interface EvacuationSolution {
  activeHazards: HazardToggleId[];
  blockedNodes: string[];
  activeExits: ExitId[];
  blockedExits: ExitId[];
  allExitsCompromised: boolean;
  routes: ComputedRoute[];
  shortestPathMeters: number;
  longestPathMeters: number;
  averagePathMeters: number;
  summary: string;
}

/**
 * Deterministic spatial navigation graph aligned precisely with door centers
 * of the 6-zone, 3-exit indoor mall concourse (canonicalBuilding.ts).
 */
const GRAPH_NODES: Record<string, GraphNode> = {
  WEST_RETAIL: { id: 'WEST_RETAIL', x: -6.1, z: -3.45, zoneId: 'WEST_RETAIL' },
  FOOD_COURT: { id: 'FOOD_COURT', x: 0.0, z: -3.45, zoneId: 'FOOD_COURT' },
  EAST_RETAIL: { id: 'EAST_RETAIL', x: 6.1, z: -3.45, zoneId: 'EAST_RETAIL' },
  CONCOURSE_W: { id: 'CONCOURSE_W', x: -6.0, z: 0.2, zoneId: 'CENTRAL_CONCOURSE' },
  CONCOURSE_C: { id: 'CONCOURSE_C', x: 0.0, z: 0.2, zoneId: 'CENTRAL_CONCOURSE' },
  CONCOURSE_E: { id: 'CONCOURSE_E', x: 6.0, z: 0.2, zoneId: 'CENTRAL_CONCOURSE' },
  SOUTH_VESTIBULE: { id: 'SOUTH_VESTIBULE', x: 0.0, z: 3.65, zoneId: 'CENTRAL_CONCOURSE' },
  SERVICE_CORRIDOR: { id: 'SERVICE_CORRIDOR', x: -5.7, z: 3.65, zoneId: 'SERVICE_CORRIDOR' },
  SECURITY_HUB: { id: 'SECURITY_HUB', x: 5.7, z: 3.65, zoneId: 'SECURITY_HUB' },
  NORTH_EXIT_APPROACH: { id: 'NORTH_EXIT_APPROACH', x: 0.0, z: -5.1, zoneId: 'FOOD_COURT' },

  // Door waypoints centered in wall openings
  D_WC: { id: 'D_WC', x: -6.1, z: -1.4, zoneId: 'CENTRAL_CONCOURSE' },
  D_FC: { id: 'D_FC', x: 0.0, z: -1.4, zoneId: 'CENTRAL_CONCOURSE' },
  D_EC: { id: 'D_EC', x: 6.1, z: -1.4, zoneId: 'CENTRAL_CONCOURSE' },
  D_WF: { id: 'D_WF', x: -3.2, z: -3.45, zoneId: 'CENTRAL_CONCOURSE' },
  D_FE: { id: 'D_FE', x: 3.2, z: -3.45, zoneId: 'CENTRAL_CONCOURSE' },
  D_SVC: { id: 'D_SVC', x: -5.8, z: 1.8, zoneId: 'CENTRAL_CONCOURSE' },
  D_SV_S: { id: 'D_SV_S', x: -2.4, z: 3.65, zoneId: 'CENTRAL_CONCOURSE' },
  D_SHC: { id: 'D_SHC', x: 5.7, z: 1.8, zoneId: 'CENTRAL_CONCOURSE' },
  D_SH_S: { id: 'D_SH_S', x: 2.4, z: 3.65, zoneId: 'CENTRAL_CONCOURSE' },

  // 3 Exterior Exits
  MAIN_EXIT: { id: 'MAIN_EXIT', x: 0.0, z: 6.75, zoneId: 'EXIT', exitId: 'MAIN_EXIT' },
  NORTH_EXIT: { id: 'NORTH_EXIT', x: 0.0, z: -6.75, zoneId: 'EXIT', exitId: 'NORTH_EXIT' },
  EAST_EXIT: { id: 'EAST_EXIT', x: 10.35, z: 0.1, zoneId: 'EXIT', exitId: 'EAST_EXIT' },
};

const RAW_EDGES: Array<[string, string]> = [
  ['WEST_RETAIL', 'D_WC'],
  ['D_WC', 'CONCOURSE_W'],
  ['WEST_RETAIL', 'D_WF'],
  ['D_WF', 'FOOD_COURT'],
  ['FOOD_COURT', 'NORTH_EXIT_APPROACH'],
  ['NORTH_EXIT_APPROACH', 'NORTH_EXIT'],
  ['FOOD_COURT', 'D_FC'],
  ['D_FC', 'CONCOURSE_C'],
  ['FOOD_COURT', 'D_FE'],
  ['D_FE', 'EAST_RETAIL'],
  ['EAST_RETAIL', 'D_EC'],
  ['D_EC', 'CONCOURSE_E'],
  ['CONCOURSE_W', 'CONCOURSE_C'],
  ['CONCOURSE_C', 'CONCOURSE_E'],
  ['CONCOURSE_E', 'EAST_EXIT'],
  ['CONCOURSE_W', 'D_SVC'],
  ['D_SVC', 'SERVICE_CORRIDOR'],
  ['SERVICE_CORRIDOR', 'D_SV_S'],
  ['D_SV_S', 'SOUTH_VESTIBULE'],
  ['CONCOURSE_C', 'SOUTH_VESTIBULE'],
  ['SOUTH_VESTIBULE', 'MAIN_EXIT'],
  ['CONCOURSE_E', 'D_SHC'],
  ['D_SHC', 'SECURITY_HUB'],
  ['SECURITY_HUB', 'D_SH_S'],
  ['D_SH_S', 'SOUTH_VESTIBULE'],
];

const ADJACENCY: Record<string, Array<{ to: string; weight: number }>> = {};
for (const key of Object.keys(GRAPH_NODES)) ADJACENCY[key] = [];
for (const [a, b] of RAW_EDGES) {
  const na = GRAPH_NODES[a];
  const nb = GRAPH_NODES[b];
  const weight = Math.hypot(nb.x - na.x, nb.z - na.z);
  ADJACENCY[a].push({ to: b, weight });
  ADJACENCY[b].push({ to: a, weight });
}

function buildBlockedSet(hazards: HazardToggleId[]): Set<string> {
  const blocked = new Set<string>();
  for (const h of hazards) {
    if (h === 'FOOD_COURT') {
      blocked.add('FOOD_COURT');
      blocked.add('D_FC');
      blocked.add('D_WF');
      blocked.add('D_FE');
      blocked.add('NORTH_EXIT_APPROACH');
      blocked.add('NORTH_EXIT');
    } else if (h === 'NORTH_EXIT_APPROACH') {
      blocked.add('NORTH_EXIT_APPROACH');
      blocked.add('NORTH_EXIT');
    } else if (h === 'EAST_RETAIL') {
      blocked.add('EAST_RETAIL');
      blocked.add('D_EC');
      blocked.add('D_FE');
      blocked.add('EAST_EXIT');
    } else if (h === 'SERVICE_CORRIDOR') {
      blocked.add('SERVICE_CORRIDOR');
      blocked.add('D_SVC');
      blocked.add('D_SV_S');
      blocked.add('MAIN_EXIT');
    }
  }
  return blocked;
}

function runDijkstra(
  startId: string,
  blocked: Set<string>,
  activeExits: ExitId[]
): { path: string[]; distance: number; exitId: ExitId } | null {
  if (activeExits.length === 0 || blocked.has(startId)) return null;

  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const unvisited = new Set<string>();

  for (const id of Object.keys(GRAPH_NODES)) {
    if (blocked.has(id)) continue;
    dist[id] = Infinity;
    prev[id] = null;
    unvisited.add(id);
  }

  dist[startId] = 0;

  while (unvisited.size > 0) {
    let bestId: string | null = null;
    let bestDist = Infinity;
    for (const id of unvisited) {
      if (dist[id] < bestDist) {
        bestDist = dist[id];
        bestId = id;
      }
    }
    if (bestId === null || bestDist === Infinity) break;
    unvisited.delete(bestId);

    if (activeExits.includes(bestId as ExitId)) {
      const path: string[] = [];
      let curr: string | null = bestId;
      while (curr !== null) {
        path.unshift(curr);
        curr = prev[curr];
      }
      return { path, distance: Number(bestDist.toFixed(1)), exitId: bestId as ExitId };
    }

    for (const edge of ADJACENCY[bestId]) {
      if (!unvisited.has(edge.to)) continue;
      const cand = bestDist + edge.weight;
      if (cand < dist[edge.to]) {
        dist[edge.to] = cand;
        prev[edge.to] = bestId;
      }
    }
  }

  return null;
}

const ORIGIN_ZONES: Array<{ nodeId: string; zoneId: ZoneId; label: string }> = [
  { nodeId: 'WEST_RETAIL', zoneId: 'WEST_RETAIL', label: 'WEST RETAIL' },
  { nodeId: 'FOOD_COURT', zoneId: 'FOOD_COURT', label: 'FOOD COURT' },
  { nodeId: 'EAST_RETAIL', zoneId: 'EAST_RETAIL', label: 'EAST RETAIL' },
  { nodeId: 'CONCOURSE_W', zoneId: 'CENTRAL_CONCOURSE', label: 'CONCOURSE W' },
  { nodeId: 'CONCOURSE_C', zoneId: 'CENTRAL_CONCOURSE', label: 'CONCOURSE' },
  { nodeId: 'SERVICE_CORRIDOR', zoneId: 'SERVICE_CORRIDOR', label: 'SERVICE CORRIDOR' },
  { nodeId: 'SECURITY_HUB', zoneId: 'SECURITY_HUB', label: 'SECURITY HUB' },
];

export function solveEvacuationRoutes(activeHazards: HazardToggleId[]): EvacuationSolution {
  const blocked = buildBlockedSet(activeHazards);
  const allExits: ExitId[] = ['MAIN_EXIT', 'NORTH_EXIT', 'EAST_EXIT'];
  const activeExits = allExits.filter((e) => !blocked.has(e));
  const blockedExits = allExits.filter((e) => blocked.has(e));
  const allExitsCompromised = activeExits.length === 0;

  const routes: ComputedRoute[] = [];
  if (!allExitsCompromised) {
    for (const orig of ORIGIN_ZONES) {
      if (blocked.has(orig.nodeId)) continue;
      const res = runDijkstra(orig.nodeId, blocked, activeExits);
      if (!res) continue;
      routes.push({
        originZone: orig.zoneId,
        originLabel: orig.label,
        exitId: res.exitId,
        nodeIds: res.path,
        points: res.path.map((id) => [GRAPH_NODES[id].x, GRAPH_NODES[id].z]),
        distanceMeters: res.distance,
      });
    }
  }

  const distances = routes.map((r) => r.distanceMeters);
  const shortestPathMeters = distances.length > 0 ? Math.min(...distances) : 0;
  const longestPathMeters = distances.length > 0 ? Math.max(...distances) : 0;
  const averagePathMeters =
    distances.length > 0
      ? Number((distances.reduce((a, b) => a + b, 0) / distances.length).toFixed(1))
      : 0;

  let summary = '';
  if (allExitsCompromised) {
    summary =
      'All three exit vectors are compromised. Deterministic solver halts egress dispatch and escalates immediately to Shelter-in-Place protocol.';
  } else if (activeHazards.length === 0) {
    summary = 'All 6 zones nominal. Occupants disperse evenly across Main, North, and East exits.';
  } else {
    const exitList = activeExits.map((e) => e.replace('_EXIT', '')).join(' & ');
    const blockedList = activeHazards.map((h) => h.replace(/_/g, ' ')).join(', ');
    summary = `Sealed: ${blockedList}. Safe zones dynamically funnel to surviving ${exitList} exit${activeExits.length > 1 ? 's' : ''}.`;
  }

  return {
    activeHazards,
    blockedNodes: Array.from(blocked),
    activeExits,
    blockedExits,
    allExitsCompromised,
    routes,
    shortestPathMeters,
    longestPathMeters,
    averagePathMeters,
    summary,
  };
}

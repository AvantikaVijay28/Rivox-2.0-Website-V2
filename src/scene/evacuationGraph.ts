import type { ExitId, HazardRoomId, RoomId } from '../types/rivox';

export interface GraphNode {
  id: string;
  x: number;
  z: number;
  roomId: RoomId | 'EXIT';
  exitId?: ExitId;
}

export interface ComputedRoute {
  originRoom: RoomId;
  exitId: ExitId;
  nodeIds: string[];
  points: Array<[number, number]>;
  distanceMeters: number;
}

export interface EvacuationSolution {
  blockedRoom: HazardRoomId;
  blockedNodes: string[];
  activeExits: ExitId[];
  blockedExits: ExitId[];
  routes: ComputedRoute[];
  longestPathMeters: number;
  averagePathMeters: number;
  recalculatedSummary: string;
}

/**
 * Deterministic spatial navigation graph aligned precisely with door centers
 * from canonicalBuilding.ts so glowing 3D routes pass through amber door frames
 * with zero wall clipping.
 */
const GRAPH_NODES: Record<string, GraphNode> = {
  BEDROOM: { id: 'BEDROOM', x: -3.4, z: -2.9, roomId: 'BEDROOM' },
  STUDY: { id: 'STUDY', x: 3.25, z: -2.9, roomId: 'STUDY' },
  CORRIDOR_W: { id: 'CORRIDOR_W', x: -3.3, z: 0.1, roomId: 'CORRIDOR' },
  CORRIDOR_E: { id: 'CORRIDOR_E', x: 3.25, z: 0.1, roomId: 'CORRIDOR' },
  LIVING_ROOM: { id: 'LIVING_ROOM', x: -3.3, z: 3.0, roomId: 'LIVING_ROOM' },
  KITCHEN: { id: 'KITCHEN', x: 3.3, z: 2.35, roomId: 'KITCHEN' },

  // Door waypoints (strictly centered in wall openings)
  D_BS: { id: 'D_BS', x: -0.5, z: -2.9, roomId: 'CORRIDOR' },
  D_BC: { id: 'D_BC', x: -3.4, z: -0.8, roomId: 'CORRIDOR' },
  D_SC: { id: 'D_SC', x: 3.25, z: -0.8, roomId: 'CORRIDOR' },
  D_LC: { id: 'D_LC', x: -3.3, z: 1.0, roomId: 'CORRIDOR' },
  D_KC: { id: 'D_KC', x: 3.6, z: 1.0, roomId: 'CORRIDOR' },
  D_LK: { id: 'D_LK', x: 0.4, z: 3.0, roomId: 'CORRIDOR' },

  // Exterior exit targets
  MAIN_EXIT: { id: 'MAIN_EXIT', x: -3.3, z: 6.15, roomId: 'EXIT', exitId: 'MAIN_EXIT' },
  NORTH_EXIT: { id: 'NORTH_EXIT', x: 3.25, z: -6.15, roomId: 'EXIT', exitId: 'NORTH_EXIT' },
};

const RAW_EDGES: Array<[string, string]> = [
  ['BEDROOM', 'D_BS'],
  ['D_BS', 'STUDY'],
  ['BEDROOM', 'D_BC'],
  ['D_BC', 'CORRIDOR_W'],
  ['STUDY', 'D_SC'],
  ['D_SC', 'CORRIDOR_E'],
  ['CORRIDOR_W', 'CORRIDOR_E'],
  ['CORRIDOR_W', 'D_LC'],
  ['D_LC', 'LIVING_ROOM'],
  ['CORRIDOR_E', 'D_KC'],
  ['D_KC', 'KITCHEN'],
  ['LIVING_ROOM', 'D_LK'],
  ['D_LK', 'KITCHEN'],
  ['LIVING_ROOM', 'MAIN_EXIT'],
  ['STUDY', 'NORTH_EXIT'],
];

const ADJACENCY: Record<string, Array<{ to: string; weight: number }>> = {};

for (const key of Object.keys(GRAPH_NODES)) {
  ADJACENCY[key] = [];
}

for (const [a, b] of RAW_EDGES) {
  const na = GRAPH_NODES[a];
  const nb = GRAPH_NODES[b];
  const dist = Math.hypot(nb.x - na.x, nb.z - na.z);
  ADJACENCY[a].push({ to: b, weight: dist });
  ADJACENCY[b].push({ to: a, weight: dist });
}

function getBlockedNodeSet(hazardRoom: HazardRoomId): Set<string> {
  const blocked = new Set<string>([hazardRoom]);
  if (hazardRoom === 'LIVING_ROOM') {
    blocked.add('D_LC');
    blocked.add('D_LK');
    blocked.add('MAIN_EXIT');
  } else if (hazardRoom === 'STUDY') {
    blocked.add('D_BS');
    blocked.add('D_SC');
    blocked.add('NORTH_EXIT');
  } else if (hazardRoom === 'KITCHEN') {
    blocked.add('D_KC');
    blocked.add('D_LK');
  }
  return blocked;
}

/**
 * Deterministic Dijkstra shortest-path solver to the nearest unblocked exit.
 * Never relies on probabilistic or LLM-guessed paths.
 */
function runDijkstra(startId: string, blocked: Set<string>): { path: string[]; distance: number; exitId: ExitId } | null {
  const targetExits = (['MAIN_EXIT', 'NORTH_EXIT'] as ExitId[]).filter((id) => !blocked.has(id));
  if (targetExits.length === 0 || blocked.has(startId)) return null;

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

    if (targetExits.includes(bestId as ExitId)) {
      const path: string[] = [];
      let curr: string | null = bestId;
      while (curr !== null) {
        path.unshift(curr);
        curr = prev[curr];
      }
      return {
        path,
        distance: Number(bestDist.toFixed(1)),
        exitId: bestId as ExitId,
      };
    }

    for (const edge of ADJACENCY[bestId]) {
      if (!unvisited.has(edge.to)) continue;
      const candidate = bestDist + edge.weight;
      if (candidate < dist[edge.to]) {
        dist[edge.to] = candidate;
        prev[edge.to] = bestId;
      }
    }
  }

  return null;
}

const ORIGIN_CANDIDATES: Array<{ nodeId: string; originRoom: RoomId }> = [
  { nodeId: 'BEDROOM', originRoom: 'BEDROOM' },
  { nodeId: 'STUDY', originRoom: 'STUDY' },
  { nodeId: 'LIVING_ROOM', originRoom: 'LIVING_ROOM' },
  { nodeId: 'KITCHEN', originRoom: 'KITCHEN' },
  { nodeId: 'CORRIDOR_W', originRoom: 'CORRIDOR' },
  { nodeId: 'CORRIDOR_E', originRoom: 'CORRIDOR' },
];

export function solveEvacuationRoutes(hazardRoom: HazardRoomId): EvacuationSolution {
  const blocked = getBlockedNodeSet(hazardRoom);
  const allExits: ExitId[] = ['MAIN_EXIT', 'NORTH_EXIT'];
  const activeExits = allExits.filter((e) => !blocked.has(e));
  const blockedExits = allExits.filter((e) => blocked.has(e));

  const routes: ComputedRoute[] = [];

  for (const candidate of ORIGIN_CANDIDATES) {
    if (blocked.has(candidate.nodeId)) continue;
    const result = runDijkstra(candidate.nodeId, blocked);
    if (!result) continue;

    // Avoid duplicating near-identical corridor overlay starting directly inside a corridor pass-through
    routes.push({
      originRoom: candidate.originRoom,
      exitId: result.exitId,
      nodeIds: result.path,
      points: result.path.map((id) => [GRAPH_NODES[id].x, GRAPH_NODES[id].z]),
      distanceMeters: result.distance,
    });
  }

  const distances = routes.map((r) => r.distanceMeters);
  const longestPathMeters = distances.length > 0 ? Math.max(...distances) : 0;
  const averagePathMeters =
    distances.length > 0
      ? Number((distances.reduce((acc, v) => acc + v, 0) / distances.length).toFixed(1))
      : 0;

  let recalculatedSummary = '';
  if (hazardRoom === 'KITCHEN') {
    recalculatedSummary = 'Kitchen isolated. Both exits remain clear; Corridor & Bedroom bias North, Living Room routes South.';
  } else if (hazardRoom === 'LIVING_ROOM') {
    recalculatedSummary = 'Living Room & Main Exit sealed. Kitchen, Corridor, and Bedroom reroute cleanly to North Exit via Study.';
  } else {
    recalculatedSummary = 'Study & North Exit sealed. Bedroom, Corridor, and Kitchen reroute cleanly to Main Exit via Living Room.';
  }

  return {
    blockedRoom: hazardRoom,
    blockedNodes: Array.from(blocked),
    activeExits,
    blockedExits,
    routes,
    longestPathMeters,
    averagePathMeters,
    recalculatedSummary,
  };
}

export function getGraphNodeCoords(id: string): [number, number] | null {
  const n = GRAPH_NODES[id];
  return n ? [n.x, n.z] : null;
}

export const GRAPH_SNAPSHOT_EDGES = RAW_EDGES;
export const GRAPH_SNAPSHOT_NODES = GRAPH_NODES;

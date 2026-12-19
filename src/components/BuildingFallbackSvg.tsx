import { BUILDING_DIMENSIONS, DOORS, EXIT_BEACONS, ROOM_ZONES, WALL_SEGMENTS } from '../scene/canonicalBuilding';
import { solveEvacuationRoutes } from '../scene/evacuationGraph';
import type { HazardRoomId } from '../types/rivox';

interface BuildingFallbackSvgProps {
  activeHazardRoom: HazardRoomId;
  showRoutes?: boolean;
  reason?: string;
}

const PAD = 2.2;
const VIEW_W = BUILDING_DIMENSIONS.width + PAD * 2;
const VIEW_H = BUILDING_DIMENSIONS.depth + PAD * 2;
const ox = (x: number) => x + BUILDING_DIMENSIONS.width / 2 + PAD;
const oz = (z: number) => z + BUILDING_DIMENSIONS.depth / 2 + PAD;

export function BuildingFallbackSvg({ activeHazardRoom, showRoutes = true, reason }: BuildingFallbackSvgProps) {
  const solution = solveEvacuationRoutes(activeHazardRoom);

  return (
    <div className="w-full h-full flex items-center justify-center blueprint-backdrop p-4">
      <div className="max-w-3xl w-full text-center">
        <svg
          role="img"
          aria-label={`Architectural 2D fallback blueprint showing active hazard in ${activeHazardRoom.replace('_', ' ')} and safe Dijkstra evacuation routes`}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full h-auto max-h-[70vh]"
        >
          <title>RIVOX 2.0 Canonical Architectural Floor Plan</title>

          {/* Rooms */}
          {ROOM_ZONES.map((z) => {
            const isHazard = z.id === activeHazardRoom && showRoutes;
            return (
              <g key={z.id}>
                <rect
                  x={ox(z.xMin)}
                  y={oz(z.zMin)}
                  width={z.xMax - z.xMin}
                  height={z.zMax - z.zMin}
                  fill={isHazard ? 'rgba(239, 68, 68, 0.22)' : 'rgba(13, 19, 34, 0.9)'}
                  stroke={isHazard ? '#ef4444' : '#1c2538'}
                  strokeWidth={isHazard ? 0.12 : 0.05}
                />
                <text
                  x={ox((z.xMin + z.xMax) / 2)}
                  y={oz((z.zMin + z.zMax) / 2)}
                  fill={isHazard ? '#fca5a5' : '#93c5fd'}
                  fontSize="0.46"
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                >
                  {z.label}
                </text>
              </g>
            );
          })}

          {/* Walls */}
          {WALL_SEGMENTS.map((seg) => (
            <rect
              key={seg.id}
              x={ox(seg.x - seg.w / 2)}
              y={oz(seg.z - seg.d / 2)}
              width={seg.w}
              height={seg.d}
              fill="#334155"
              stroke="#60a5fa"
              strokeWidth="0.03"
            />
          ))}

          {/* Doors */}
          {DOORS.map((door) => (
            <rect
              key={door.id}
              x={ox(door.x - (door.orientation === 'x' ? door.width / 2 : 0.12))}
              y={oz(door.z - (door.orientation === 'z' ? door.width / 2 : 0.12))}
              width={door.orientation === 'x' ? door.width : 0.24}
              height={door.orientation === 'z' ? door.width : 0.24}
              fill={door.isExit ? '#10b981' : '#f59e0b'}
              opacity={0.75}
            />
          ))}

          {/* Evacuation paths */}
          {showRoutes &&
            solution.routes.map((r) => (
              <polyline
                key={r.originRoom + r.nodeIds.join('-')}
                fill="none"
                stroke="#10b981"
                strokeWidth="0.16"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={r.points.map(([x, z]) => `${ox(x)},${oz(z)}`).join(' ')}
              />
            ))}

          {/* Exit beacons */}
          {EXIT_BEACONS.map((eb) => {
            const blocked = solution.blockedExits.includes(eb.id);
            return (
              <g key={eb.id}>
                <circle
                  cx={ox(eb.outside[0])}
                  cy={oz(eb.outside[1])}
                  r="0.34"
                  fill={blocked ? '#ef4444' : '#10b981'}
                  opacity="0.9"
                />
                <text
                  x={ox(eb.outside[0])}
                  y={oz(eb.outside[1]) + (eb.id === 'MAIN_EXIT' ? 0.85 : -0.65)}
                  fill={blocked ? '#fca5a5' : '#6ee7b7'}
                  fontSize="0.38"
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {eb.label}
                </text>
              </g>
            );
          })}
        </svg>

        {reason && (
          <p className="mt-3 text-xs font-mono-tech text-[#94a3b8]">
            Static 2D architectural fallback active — {reason}
          </p>
        )}
      </div>
    </div>
  );
}

import {
  BUILDING_DIMENSIONS,
  DOORS,
  EXIT_BEACONS,
  HAZARD_TOGGLE_LOCATIONS,
  ROOM_ZONES,
  WALL_SEGMENTS,
} from '../scene/canonicalBuilding';
import { solveEvacuationRoutes } from '../scene/evacuationGraph';
import type { HazardToggleId } from '../types/rivox';

interface BuildingFallbackSvgProps {
  activeHazards: HazardToggleId[];
  showRoutes?: boolean;
  reason?: string;
}

const PAD = 2.6;
const VIEW_W = BUILDING_DIMENSIONS.width + PAD * 2;
const VIEW_H = BUILDING_DIMENSIONS.depth + PAD * 2;
const ox = (x: number) => x + BUILDING_DIMENSIONS.width / 2 + PAD;
const oz = (z: number) => z + BUILDING_DIMENSIONS.depth / 2 + PAD;

export function BuildingFallbackSvg({ activeHazards, showRoutes = true, reason }: BuildingFallbackSvgProps) {
  const solution = solveEvacuationRoutes(activeHazards);
  const hazardZones = new Set(activeHazards.map((h) => HAZARD_TOGGLE_LOCATIONS[h].zoneId).filter(Boolean));

  return (
    <div className="w-full h-full flex items-center justify-center blueprint-backdrop p-4">
      <div className="max-w-4xl w-full text-center">
        <svg
          role="img"
          aria-label="2D architectural fallback floor plan of the 6-zone, 6-camera, 3-exit mall concourse"
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full h-auto max-h-[70vh]"
        >
          <title>RIVOX 2.0 Canonical Mall Floor Plan</title>

          {ROOM_ZONES.map((z) => {
            const isHazard = showRoutes && hazardZones.has(z.id);
            return (
              <rect
                key={z.id}
                x={ox(z.xMin)}
                y={oz(z.zMin)}
                width={z.xMax - z.xMin}
                height={z.zMax - z.zMin}
                fill={isHazard ? 'rgba(255, 59, 48, 0.22)' : 'rgba(11, 15, 25, 0.92)'}
                stroke={isHazard ? '#ff3b30' : 'rgba(248, 250, 252, 0.08)'}
                strokeWidth={isHazard ? 0.12 : 0.04}
              />
            );
          })}

          {WALL_SEGMENTS.map((seg) => (
            <rect
              key={seg.id}
              x={ox(seg.x - seg.w / 2)}
              y={oz(seg.z - seg.d / 2)}
              width={seg.w}
              height={seg.d}
              fill="#293548"
            />
          ))}

          {DOORS.map((door) => (
            <rect
              key={door.id}
              x={ox(door.x - (door.orientation === 'x' ? door.width / 2 : 0.12))}
              y={oz(door.z - (door.orientation === 'z' ? door.width / 2 : 0.12))}
              width={door.orientation === 'x' ? door.width : 0.24}
              height={door.orientation === 'z' ? door.width : 0.24}
              fill={door.isExit ? '#10b981' : '#f59e0b'}
            />
          ))}

          {showRoutes &&
            solution.routes.map((r) => (
              <polyline
                key={r.originLabel}
                fill="none"
                stroke="#10b981"
                strokeWidth="0.16"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={r.points.map(([x, z]) => `${ox(x)},${oz(z)}`).join(' ')}
              />
            ))}

          {ROOM_ZONES.map((z) => (
            <text
              key={`t-${z.id}`}
              x={ox((z.xMin + z.xMax) / 2)}
              y={oz((z.zMin + z.zMax) / 2)}
              fill="#f4f6fb"
              fontSize="0.38"
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
            >
              {z.label}
            </text>
          ))}

          {EXIT_BEACONS.map((eb) => {
            const blocked = solution.blockedExits.includes(eb.id);
            return (
              <circle
                key={eb.id}
                cx={ox(eb.outside[0])}
                cy={oz(eb.outside[1])}
                r="0.34"
                fill={blocked ? '#ff3b30' : '#10b981'}
              />
            );
          })}
        </svg>

        {reason && (
          <p className="mt-3 text-xs font-mono-tech text-[#8994ab]">
            Static 2D architectural fallback active — {reason}
          </p>
        )}
      </div>
    </div>
  );
}

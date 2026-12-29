import { useState } from 'react';
import {
  LogOut,
  ExternalLink,
  WifiOff,
  Wifi,
  RefreshCw,
  Flame,
  ShieldCheck,
  Video,
  Route,
  ArrowLeft,
  RotateCcw,
  AlertOctagon,
} from 'lucide-react';
import {
  BUILDING_DIMENSIONS,
  CAMERAS,
  DOORS,
  EXIT_BEACONS,
  HAZARD_TOGGLE_LOCATIONS,
  ROOM_ZONES,
  WALL_SEGMENTS,
} from '../scene/canonicalBuilding';
import { solveEvacuationRoutes } from '../scene/evacuationGraph';
import { MagneticButton } from './kinetic/MagneticButton';
import type { AuthenticatedSession, HazardToggleId } from '../types/rivox';

interface ConsoleHandoffViewProps {
  session: AuthenticatedSession;
  activeHazards: HazardToggleId[];
  onToggleHazard: (id: HazardToggleId) => void;
  onResetHazards: () => void;
  onLogout: () => void;
  onBackToShowcase: () => void;
}

const STUDIO_URL = (import.meta.env.VITE_STUDIO_URL as string | undefined) || 'http://127.0.0.1:5173';
const PAD = 3.0;
const VW = BUILDING_DIMENSIONS.width + PAD * 2;
const VH = BUILDING_DIMENSIONS.depth + PAD * 2;
const ox = (x: number) => x + BUILDING_DIMENSIONS.width / 2 + PAD;
const oz = (z: number) => z + BUILDING_DIMENSIONS.depth / 2 + PAD;

const TOGGLES: Array<{ id: HazardToggleId; label: string }> = [
  { id: 'FOOD_COURT', label: 'Food Court' },
  { id: 'EAST_RETAIL', label: 'East Retail' },
  { id: 'SERVICE_CORRIDOR', label: 'Service Corridor' },
  { id: 'NORTH_EXIT_APPROACH', label: 'North Exit Approach' },
];

export function ConsoleHandoffView({
  session,
  activeHazards,
  onToggleHazard,
  onResetHazards,
  onLogout,
  onBackToShowcase,
}: ConsoleHandoffViewProps) {
  const [studioState, setStudioState] = useState<'offline' | 'checking' | 'online'>('offline');
  const [studioMessage, setStudioMessage] = useState<string>(
    `External 3dmodel studio (${STUDIO_URL}) is running decoupled. Using built-in 6-Camera 2D-First Tactical Sandbox.`
  );

  const solution = solveEvacuationRoutes(activeHazards);
  const hazardZones = new Set(activeHazards.map((h) => HAZARD_TOGGLE_LOCATIONS[h].zoneId).filter(Boolean));
  if (activeHazards.includes('NORTH_EXIT_APPROACH')) hazardZones.add('FOOD_COURT');

  const handleProbeStudio = async () => {
    setStudioState('checking');
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1600);
    try {
      await fetch(STUDIO_URL, { mode: 'no-cors', signal: controller.signal });
      window.clearTimeout(timer);
      setStudioState('online');
      setStudioMessage(`Local studio reachable at ${STUDIO_URL}. Launch in a new tab to inspect live WebRTC/3D feeds.`);
    } catch {
      window.clearTimeout(timer);
      setStudioState('offline');
      setStudioMessage(
        `No local studio responded at ${STUDIO_URL}. Start your separate 06-3dmodel dev server or continue in the 2D-First Tactical Sandbox.`
      );
    }
  };

  return (
    <div className="min-h-[100svh] bg-[#05070c] text-[#f4f6fb] blueprint-backdrop">
      <div className="film-grain" aria-hidden="true" />

      <header className="sticky top-0 z-40 h-[68px] hairline-b bg-[#05070c]/92 backdrop-blur-md">
        <div className="max-w-[1440px] h-full mx-auto px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 font-mono-tech text-xs tracking-[0.16em] uppercase">
            <span className="w-2 h-2 rounded-full bg-[#10b981] shrink-0" aria-hidden="true" />
            <span className="font-semibold truncate">
              RIVOX 2.0 <span className="text-[#38bdf8]">CONSOLE</span>
            </span>
            <span className="hidden sm:inline text-[#10b981] text-[10px]">{session.role}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              data-cursor="interact"
              onClick={onBackToShowcase}
              className="tap-target h-9 px-3.5 rounded-full hairline-t hairline-b hairline-l hairline-r text-[#8994ab] hover:text-[#f4f6fb] text-[10px] font-mono-tech tracking-[0.14em] uppercase flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Showcase</span>
            </button>

            <button
              type="button"
              data-cursor="interact"
              onClick={onLogout}
              className="tap-target h-9 px-4 rounded-full border border-[#ff3b30]/55 text-[#ff6961] hover:bg-[#ff3b30] hover:text-[#05070c] text-[10px] font-mono-tech tracking-[0.14em] uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-10 space-y-10">
        <section className="hairline-b pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-[#10b981] mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Authenticated · {session.email} ({session.authenticatedAt})</span>
            </p>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#f4f6fb] tracking-[-0.035em]">
              Operations <span className="font-serif-accent font-normal text-[#38bdf8]">Console</span>
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-4 lg:pt-0 lg:pl-8 lg:hairline-l max-w-xl">
            <div className="flex items-start gap-2.5 flex-1 min-w-0">
              {studioState === 'online' ? (
                <Wifi className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" aria-hidden="true" />
              ) : studioState === 'checking' ? (
                <progress aria-label="Checking studio connection" className="rivox-spinner text-[#22d3ee] mt-0.5" />
              ) : (
                <WifiOff className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-[0.1em] text-[#f4f6fb]">
                  {studioState === 'online'
                    ? 'External Studio Online'
                    : studioState === 'checking'
                      ? 'Probing Local Studio…'
                      : 'Partial Mode: Local Studio Offline'}
                </p>
                <p className="text-xs text-[#8994ab] mt-0.5 leading-snug">{studioMessage}</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                data-cursor="interact"
                onClick={handleProbeStudio}
                disabled={studioState === 'checking'}
                className="tap-target h-9 px-3.5 rounded-full hairline-t hairline-b hairline-l hairline-r text-[#f4f6fb] hover:border-[#38bdf8] text-[10px] font-mono-tech tracking-[0.12em] uppercase flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Probe</span>
              </button>

              <MagneticButton
                href={STUDIO_URL}
                target="_blank"
                rel="noreferrer"
                strength={0.2}
                className="tap-target swiss-btn swiss-btn-primary h-9 px-4 no-underline"
              >
                <span>Open Studio</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </MagneticButton>
            </div>
          </div>
        </section>

        <div className="grid lg:grid-cols-12 gap-10 items-start">
          <section className="lg:col-span-7 min-w-0">
            <div className="flex flex-col gap-4 mb-5">
              <div>
                <h2 className="font-mono-tech text-[11px] tracking-[0.16em] uppercase text-[#f4f6fb]">
                  6-Camera Mall Tactical Twin (Multi-Hazard Sandbox)
                </h2>
                <p className="text-xs text-[#8994ab] mt-1">
                  Toggle multiple zones simultaneously to test deterministic rerouting &amp; Shelter-in-Place escalation.
                </p>
              </div>

              <div className="flex flex-wrap gap-2" role="group" aria-label="Sandbox multi-hazard toggles">
                {TOGGLES.map((opt) => {
                  const selected = activeHazards.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-cursor="interact"
                      aria-pressed={selected}
                      onClick={() => onToggleHazard(opt.id)}
                      className={`tap-target h-9 px-3.5 rounded-full border text-[10px] font-mono-tech tracking-[0.1em] uppercase flex items-center gap-1.5 cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#ff3b30] border-[#ff3b30] text-[#05070c] font-semibold'
                          : 'bg-transparent border-white/20 text-[#9eaac0] hover:border-[#ff3b30] hover:text-[#f4f6fb]'
                      }`}
                    >
                      <Flame className="w-3 h-3" aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  data-cursor="interact"
                  onClick={onResetHazards}
                  className="tap-target h-9 px-3 rounded-full border border-white/15 text-[#8994ab] hover:text-[#f4f6fb] text-[10px] font-mono-tech tracking-[0.1em] uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {solution.allExitsCompromised && (
              <div
                role="alert"
                className="mb-4 py-3 px-4 border-l-2 border-[#ff3b30] bg-[#ff3b30]/10 flex items-center gap-3 font-mono-tech text-xs text-[#ff6961]"
              >
                <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>NO SAFE EXIT ROUTE — ESCALATE SHELTER-IN-PLACE</span>
              </div>
            )}

            <svg
              role="img"
              aria-label="Interactive 6-zone, 6-camera mall tactical twin with live Dijkstra evacuation routes"
              viewBox={`0 0 ${VW} ${VH}`}
              className="w-full h-auto max-h-[460px] hairline-t hairline-b hairline-l hairline-r bg-[#05070c]"
            >
              <title>RIVOX 2.0 6-Camera Mall Tactical Twin</title>

              {ROOM_ZONES.map((z) => {
                const isHazard = activeHazards.some(
                  (h) => HAZARD_TOGGLE_LOCATIONS[h].zoneId === z.id
                );
                return (
                  <rect
                    key={z.id}
                    x={ox(z.xMin)}
                    y={oz(z.zMin)}
                    width={z.xMax - z.xMin}
                    height={z.zMax - z.zMin}
                    fill={isHazard ? 'rgba(255, 59, 48, 0.22)' : 'rgba(11, 15, 25, 0.92)'}
                    stroke={isHazard ? '#ff3b30' : 'rgba(248, 250, 252, 0.08)'}
                    strokeWidth={isHazard ? 0.1 : 0.04}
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

              {solution.routes.map((r) => (
                <polyline
                  key={r.originLabel}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="0.16"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="0.45 0.22"
                  className="telemetry-dash"
                  points={r.points.map(([x, z]) => `${ox(x)},${oz(z)}`).join(' ')}
                />
              ))}

              {/* Pill-backed labels cleanly above routes */}
              {ROOM_ZONES.map((z) => {
                const isHazard = activeHazards.some((h) => HAZARD_TOGGLE_LOCATIONS[h].zoneId === z.id);
                const cx = ox((z.xMin + z.xMax) / 2);
                const cy = oz((z.zMin + z.zMax) / 2) + (z.id === 'CENTRAL_CONCOURSE' ? -0.95 : -0.8);
                const pillW = Math.max(2.9, z.label.length * 0.29);
                return (
                  <g key={`lbl-${z.id}`}>
                    <rect
                      x={cx - pillW / 2}
                      y={cy - 0.34}
                      width={pillW}
                      height={0.56}
                      rx="0.06"
                      fill="rgba(5, 7, 12, 0.92)"
                      stroke={isHazard ? 'rgba(255,59,48,0.6)' : 'rgba(248,250,252,0.14)'}
                      strokeWidth="0.03"
                    />
                    <text
                      x={cx}
                      y={cy + 0.06}
                      fill={isHazard ? '#ff6961' : '#f4f6fb'}
                      fontSize="0.33"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      {z.label}
                    </text>
                  </g>
                );
              })}

              {CAMERAS.map((cam) => {
                const isAlert = hazardZones.has(cam.zoneId);
                return (
                  <g key={cam.id}>
                    <circle cx={ox(cam.position[0])} cy={oz(cam.position[2])} r="0.24" fill={isAlert ? '#ff3b30' : '#22d3ee'} />
                    <text
                      x={ox(cam.position[0]) + (cam.position[0] < 0 ? 0.38 : -0.38)}
                      y={oz(cam.position[2]) + 0.12}
                      fill={isAlert ? '#ff6961' : '#22d3ee'}
                      fontSize="0.28"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor={cam.position[0] < 0 ? 'start' : 'end'}
                    >
                      {cam.id}
                    </text>
                  </g>
                );
              })}

              {EXIT_BEACONS.map((eb) => {
                const blocked = solution.blockedExits.includes(eb.id);
                const isEast = eb.id === 'EAST_EXIT';
                const tx = ox(eb.outside[0]) + (isEast ? 0.55 : 0);
                const ty = oz(eb.outside[1]) + (eb.id === 'MAIN_EXIT' ? 0.78 : eb.id === 'NORTH_EXIT' ? -0.58 : 0.72);
                return (
                  <g key={eb.id}>
                    <circle cx={ox(eb.outside[0])} cy={oz(eb.outside[1])} r="0.32" fill={blocked ? '#ff3b30' : '#10b981'} />
                    {isEast ? (
                      <text
                        x={tx}
                        y={ty}
                        fill={blocked ? '#ff6961' : '#10b981'}
                        fontSize="0.29"
                        fontFamily="JetBrains Mono, monospace"
                        textAnchor="middle"
                      >
                        <tspan x={tx} dy="0">{eb.label}</tspan>
                        <tspan x={tx} dy="0.36">{blocked ? '(LOCKED)' : '(OPEN)'}</tspan>
                      </text>
                    ) : (
                      <text
                        x={tx}
                        y={ty}
                        fill={blocked ? '#ff6961' : '#10b981'}
                        fontSize="0.32"
                        fontFamily="JetBrains Mono, monospace"
                        textAnchor="middle"
                      >
                        {eb.label} {blocked ? '(LOCKED)' : '(OPEN)'}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            <p className="mt-4 text-xs text-[#9eaac0] flex items-center gap-2 font-mono-tech">
              <Route className="w-4 h-4 text-[#10b981] shrink-0" aria-hidden="true" />
              <span>{solution.summary}</span>
            </p>
          </section>

          <section className="lg:col-span-5 lg:pl-8 lg:hairline-l space-y-8 min-w-0">
            <div>
              <h2 className="font-mono-tech text-[11px] tracking-[0.16em] uppercase text-[#f4f6fb] flex items-center gap-2 mb-4">
                <Video className="w-4 h-4 text-[#22d3ee]" aria-hidden="true" />
                <span>MediaMTX 6-Camera Live Wall (Simulated)</span>
              </h2>

              <ul className="divide-y divide-white/10 hairline-t hairline-b">
                {CAMERAS.map((cam) => {
                  const isAlert = hazardZones.has(cam.zoneId);
                  return (
                    <li key={cam.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono-tech text-xs font-medium text-[#f4f6fb]">
                          {cam.id} · {cam.label}
                        </p>
                        <p className="font-mono-tech text-[10px] tracking-[0.06em] text-[#8994ab]">
                          Node 0{cam.nodeGroup} · WebRTC 720p @ 15 FPS
                        </p>
                      </div>
                      <span
                        className={`font-mono-tech text-[10px] tracking-[0.12em] uppercase shrink-0 ${
                          isAlert ? 'text-[#ff3b30] font-semibold' : 'text-[#10b981]'
                        }`}
                      >
                        {isAlert ? 'HAZARD' : 'NOMINAL'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h2 className="font-mono-tech text-[11px] tracking-[0.16em] uppercase text-[#f4f6fb] mb-3">
                Deterministic Egress Matrix
              </h2>
              {solution.allExitsCompromised ? (
                <p className="font-mono-tech text-xs text-[#ff6961] py-3 hairline-t hairline-b">
                  0 safe paths available — shelter-in-place escalation active.
                </p>
              ) : (
                <ul className="divide-y divide-white/10 hairline-t hairline-b font-mono-tech text-xs">
                  {solution.routes.slice(0, 6).map((r) => (
                    <li key={r.originLabel} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#f4f6fb]">{r.originLabel}</span>
                      <span className="text-[#8994ab] text-[10px]">
                        → {r.exitId.replace('_', ' ')}
                      </span>
                      <span className="text-[#10b981] font-medium">{r.distanceMeters.toFixed(1)} m</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-4 text-[11px] text-[#8994ab]">
                Decision-support prototype; threat scope strictly limited to Fire/Smoke and Violence/Fight verification.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

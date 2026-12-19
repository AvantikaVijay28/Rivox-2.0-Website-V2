import { Flame } from 'lucide-react';
import { solveEvacuationRoutes } from '../scene/evacuationGraph';
import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';
import type { HazardRoomId } from '../types/rivox';

interface EvacuationActProps {
  activeHazardRoom: HazardRoomId;
  onSelectHazardRoom: (room: HazardRoomId) => void;
}

const HAZARD_OPTIONS: Array<{ id: HazardRoomId; label: string }> = [
  { id: 'KITCHEN', label: 'Fire: Kitchen' },
  { id: 'LIVING_ROOM', label: 'Fire: Living Room' },
  { id: 'STUDY', label: 'Fire: Study' },
];

export function EvacuationAct({ activeHazardRoom, onSelectHazardRoom }: EvacuationActProps) {
  const solution = solveEvacuationRoutes(activeHazardRoom);
  const blockedNodeLabel = activeHazardRoom.replace('_', ' ');
  const shortestSafe = solution.routes.length > 0
    ? Math.min(...solution.routes.map((r) => r.distanceMeters))
    : 0;

  return (
    <section
      id="act-evacuation"
      tabIndex={-1}
      className="relative min-h-[100svh] w-full flex items-end lg:items-center py-24 px-5 sm:px-8 lg:pl-28 lg:pr-12"
    >
      <div className="hidden lg:block absolute inset-y-0 left-0 w-[54%] edge-scrim-left pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5">
          <p className="font-mono-tech text-[11px] tracking-[0.18em] text-[#ff3b30] uppercase mb-4">
            <DecryptedText text="04 / FIRE PHYSICS & DIJKSTRA ROUTING" />
          </p>

          <SplitTextReveal
            as="h2"
            className="font-display font-bold text-[#f4f6fb] text-[2.2rem] sm:text-[3.1rem] lg:text-[3.55rem] leading-[0.95] tracking-[-0.035em] mb-5"
            segments={[
              { text: 'Live Convection.' },
              { text: 'Emerald', serif: true, className: 'font-normal text-[#10b981]' },
              { text: 'Egress Flow.' },
            ]}
          />

          <p className="text-[0.9375rem] sm:text-base text-[#cbd5e1] lg:text-[#9eaac0] leading-relaxed max-w-[44ch] mb-7">
            6,000 buoyant fire &amp; ember particles ignite inside the locked room while 5,000 emerald photons surge along deterministic weighted-graph Dijkstra routes—never guessed by an LLM.
          </p>

          {/* Minimal architectural hairline buttons */}
          <div
            role="group"
            aria-label="Select active fire hazard room"
            className="flex flex-wrap gap-2.5 mb-7"
          >
            {HAZARD_OPTIONS.map((opt) => {
              const selected = activeHazardRoom === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-cursor="interact"
                  aria-pressed={selected}
                  onClick={() => onSelectHazardRoom(opt.id)}
                  className={`tap-target h-11 px-4 rounded-full font-mono-tech text-[11px] tracking-[0.1em] uppercase flex items-center gap-2 transition-all cursor-pointer border ${
                    selected
                      ? 'bg-[#ff3b30] border-[#ff3b30] text-[#05070c] font-semibold'
                      : 'bg-transparent border-white/20 text-[#f4f6fb] hover:border-[#ff3b30] hover:text-[#fca5a5]'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Flat typographic monospace telemetry separated strictly by hairlines */}
          <div className="grid grid-cols-3 gap-4 py-5 hairline-t hairline-b" aria-live="polite">
            <div>
              <span className="block font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab] mb-1.5">
                Blocked Node
              </span>
              <span className="font-mono-tech text-xs sm:text-sm font-semibold text-[#ff6961]">
                {blockedNodeLabel}
              </span>
            </div>
            <div className="hairline-l pl-4">
              <span className="block font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab] mb-1.5">
                Active Safe Exits
              </span>
              <span className="font-mono-tech text-xs sm:text-sm font-semibold text-[#10b981]">
                {solution.activeExits.map((e) => (e === 'MAIN_EXIT' ? 'MAIN' : 'NORTH')).join(' · ')}
              </span>
            </div>
            <div className="hairline-l pl-4">
              <span className="block font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab] mb-1.5">
                Shortest Path
              </span>
              <span className="font-mono-tech text-xs sm:text-sm font-semibold text-[#f4f6fb]">
                {shortestSafe.toFixed(1)} m
              </span>
            </div>
          </div>

          <p className="mt-5 text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
            {solution.recalculatedSummary}
          </p>

          <ul className="mt-4 divide-y divide-white/10 hairline-t font-mono-tech text-[11px]">
            {solution.routes
              .filter((r) => r.originRoom !== 'CORRIDOR')
              .map((r) => (
                <li key={r.originRoom} className="py-2 flex items-center justify-between gap-3">
                  <span className="text-[#f4f6fb]">{r.originRoom.replace('_', ' ')}</span>
                  <span className="text-[#8994ab] hidden sm:inline">
                    → {r.exitId === 'MAIN_EXIT' ? 'MAIN EXIT' : 'NORTH EXIT'}
                  </span>
                  <span className="text-[#10b981] font-medium">{r.distanceMeters.toFixed(1)} m</span>
                </li>
              ))}
          </ul>
        </div>

        <div className="hidden lg:block lg:col-span-7 pointer-events-none" aria-hidden="true" />
      </div>
    </section>
  );
}

import { AlertOctagon, Flame, RotateCcw } from 'lucide-react';
import { solveEvacuationRoutes } from '../scene/evacuationGraph';
import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';
import type { HazardToggleId } from '../types/rivox';

interface EvacuationActProps {
  activeHazards: HazardToggleId[];
  onToggleHazard: (id: HazardToggleId) => void;
  onResetHazards: () => void;
}

const HAZARD_TOGGLES: Array<{ id: HazardToggleId; label: string }> = [
  { id: 'FOOD_COURT', label: 'Food Court' },
  { id: 'EAST_RETAIL', label: 'East Retail' },
  { id: 'SERVICE_CORRIDOR', label: 'Service Corridor' },
  { id: 'NORTH_EXIT_APPROACH', label: 'North Exit Approach' },
];

export function EvacuationAct({
  activeHazards,
  onToggleHazard,
  onResetHazards,
}: EvacuationActProps) {
  const solution = solveEvacuationRoutes(activeHazards);

  return (
    <section
      id="act-evacuation"
      tabIndex={-1}
      className="relative min-h-[100svh] lg:min-h-[180vh] w-full"
    >
      {/* Desktop sticky scrollytelling stage; normal vertical flow on mobile */}
      <div className="relative min-h-[100svh] lg:sticky lg:top-0 lg:min-h-screen w-full flex items-end lg:items-center py-24 px-5 sm:px-8 lg:pl-[68px] lg:pr-8 xl:pr-10">
        <div className="hidden lg:block absolute inset-y-0 left-0 w-[38%] edge-scrim-left pointer-events-none" aria-hidden="true" />

        <div className="relative z-10 w-full max-w-[1600px] mx-auto flex items-center">
          <div
            data-text-zone="true"
            data-text-side="left"
            className="w-full lg:max-w-[376px] xl:max-w-[392px] 2xl:max-w-[425px]"
          >
            <p className="font-mono-tech text-[11px] tracking-[0.18em] text-[#ff3b30] uppercase mb-4">
              <DecryptedText text="04 / MULTI-HAZARD & DIJKSTRA FLOW" />
            </p>

            <SplitTextReveal
              as="h2"
              className="font-display font-bold text-[#f4f6fb] text-[2.15rem] sm:text-[2.9rem] lg:text-[clamp(2.25rem,3.1vw,3.15rem)] leading-[0.96] tracking-[-0.035em] mb-5"
              segments={[
                { text: 'Multi-Hazard.' },
                { text: 'Emerald', serif: true, className: 'font-normal text-[#10b981]' },
                { text: 'Egress Flow.' },
              ]}
            />

            <p className="text-[0.9375rem] sm:text-base text-[#cbd5e1] lg:text-[#9eaac0] leading-relaxed max-w-[44ch] mb-6">
              Toggle <strong className="text-[#f4f6fb] font-medium">2 or more simultaneous hazards</strong>. The 7,200-particle fire emitter pool splits dynamically while 10,500 emerald photons abandon compromised exits for surviving portals.
            </p>

            {/* Multi-select hazard toggles + Reset */}
            <div
              role="group"
              aria-label="Toggle simultaneous mall hazards"
              className="flex flex-wrap gap-2 mb-6"
            >
              {HAZARD_TOGGLES.map((opt) => {
                const selected = activeHazards.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-cursor="interact"
                    aria-pressed={selected}
                    onClick={() => onToggleHazard(opt.id)}
                    className={`tap-target h-10 px-3.5 rounded-full font-mono-tech text-[10px] tracking-[0.1em] uppercase flex items-center gap-1.5 transition-all cursor-pointer border ${
                      selected
                        ? 'bg-[#ff3b30] border-[#ff3b30] text-[#05070c] font-semibold'
                        : 'bg-transparent border-white/20 text-[#f4f6fb] hover:border-[#ff3b30] hover:text-[#fca5a5]'
                    }`}
                  >
                    <Flame className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                data-cursor="interact"
                onClick={onResetHazards}
                className="tap-target h-10 px-3.5 rounded-full border border-white/15 text-[#8994ab] hover:text-[#f4f6fb] hover:border-white/40 font-mono-tech text-[10px] tracking-[0.12em] uppercase flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>

            {/* All-Exits-Compromised Escalation Banner OR Normal Telemetry */}
            {solution.allExitsCompromised ? (
              <div
                role="alert"
                className="py-4 px-4 border-l-2 border-[#ff3b30] bg-[#ff3b30]/10 mb-5 flex items-start gap-3"
              >
                <AlertOctagon className="w-5 h-5 text-[#ff3b30] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-mono-tech text-xs tracking-[0.1em] uppercase font-semibold text-[#ff6961]">
                    NO SAFE EXIT ROUTE — ESCALATE SHELTER-IN-PLACE
                  </p>
                  <p className="text-xs text-[#f4f6fb] mt-1 leading-relaxed">
                    {solution.summary}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-4 py-4 hairline-t hairline-b" aria-live="polite">
                  <div>
                    <span className="block font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab] mb-1">
                      Hazards
                    </span>
                    <span className="font-mono-tech text-xs sm:text-sm font-semibold text-[#ff6961]">
                      {activeHazards.length === 0 ? 'NONE' : `${activeHazards.length} ACTIVE`}
                    </span>
                  </div>
                  <div className="hairline-l pl-4">
                    <span className="block font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab] mb-1">
                      Surviving Exits
                    </span>
                    <span className="font-mono-tech text-xs sm:text-sm font-semibold text-[#10b981]">
                      {solution.activeExits.map((e) => e.replace('_EXIT', '')).join(' · ')}
                    </span>
                  </div>
                  <div className="hairline-l pl-4">
                    <span className="block font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab] mb-1">
                      Shortest
                    </span>
                    <span className="font-mono-tech text-xs sm:text-sm font-semibold text-[#f4f6fb]">
                      {solution.shortestPathMeters.toFixed(1)} m
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                  {solution.summary}
                </p>
              </>
            )}

            {!solution.allExitsCompromised && (
              <ul className="mt-4 divide-y divide-white/10 hairline-t font-mono-tech text-[11px]">
                {solution.routes
                  .filter((r) => r.originLabel !== 'CONCOURSE W')
                  .slice(0, 5)
                  .map((r) => (
                    <li key={r.originLabel} className="py-1.5 flex items-center justify-between gap-3">
                      <span className="text-[#f4f6fb]">{r.originLabel}</span>
                      <span className="text-[#8994ab] hidden sm:inline">
                        → {r.exitId.replace('_', ' ')}
                      </span>
                      <span className="text-[#10b981] font-medium">{r.distanceMeters.toFixed(1)} m</span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

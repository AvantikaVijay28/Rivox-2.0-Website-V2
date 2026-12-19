import { useEffect, useState } from 'react';
import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';
import type { ThreatSimMode } from '../types/rivox';

interface CascadeAIActProps {
  mode: ThreatSimMode;
  onModeChange: (mode: ThreatSimMode) => void;
  reducedMotion: boolean;
}

const MODE_OPTIONS: Array<{ id: ThreatSimMode; label: string }> = [
  { id: 'normal', label: 'Normal Monitoring' },
  { id: 'false_alarm', label: 'Simulate False Alarm' },
  { id: 'confirmed_threat', label: 'Simulate Confirmed Threat' },
];

export function CascadeAIAct({ mode, onModeChange, reducedMotion }: CascadeAIActProps) {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    if (mode === 'normal') {
      setStageIndex(0);
      return;
    }
    if (reducedMotion) {
      setStageIndex(3);
      return;
    }
    setStageIndex(0);
    const t1 = window.setTimeout(() => setStageIndex(1), 460);
    const t2 = window.setTimeout(() => setStageIndex(2), 1020);
    const t3 = window.setTimeout(() => setStageIndex(3), 1650);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [mode, reducedMotion]);

  const outcome =
    mode === 'normal'
      ? { label: 'NOMINAL // CONTINUOUS SCREENING', tone: 'text-[#22d3ee]', detail: '4 feeds active · Heavy clip verifier asleep (0 ms burst).' }
      : mode === 'false_alarm'
        ? {
            label: stageIndex >= 3 ? 'DISMISSED // 0 ALERTS EMITTED' : 'EVALUATING CANDIDATE…',
            tone: 'text-[#f59e0b]',
            detail:
              stageIndex >= 3
                ? 'Temporal persistence 24% < 60% gate — amber particles dispersed into pale dust.'
                : 'Slicing 3–5s pre-incident frames from 10s H.264 RAM buffer.',
          }
        : {
            label: stageIndex >= 3 ? 'CONFIRMED // 720P CLIP SAVED' : 'LOCKING PERSISTENCE…',
            tone: 'text-[#ff3b30]',
            detail:
              stageIndex >= 3
                ? 'Temporal persistence 88% ≥ 60% gate — crimson lock core engaged; Kitchen hazard armed.'
                : 'Verifying thermal flicker coherence across 3–5s clip window.',
          };

  return (
    <section
      id="act-cascade"
      tabIndex={-1}
      className="relative min-h-[100svh] w-full flex items-end lg:items-center py-24 px-5 sm:px-8 lg:pl-28 lg:pr-12"
    >
      <div className="hidden lg:block absolute inset-y-0 left-0 w-[56%] edge-scrim-left pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 xl:col-span-5">
          <p className="font-mono-tech text-[11px] tracking-[0.18em] text-[#f59e0b] uppercase mb-4">
            <DecryptedText text="03 / CASCADED THREAT AI" />
          </p>

          <SplitTextReveal
            as="h2"
            className="font-display font-bold text-[#f4f6fb] text-[2.2rem] sm:text-[3.1rem] lg:text-[3.55rem] leading-[0.95] tracking-[-0.035em] mb-5"
            segments={[
              { text: 'Particle Sieve.' },
              { text: 'Zero', serif: true, className: 'font-normal text-[#f59e0b]' },
              { text: 'Alert Fatigue.' },
            ]}
          />

          <p className="text-[0.9375rem] sm:text-base text-[#cbd5e1] lg:text-[#9eaac0] leading-relaxed max-w-[46ch] mb-6">
            Four cascaded models share <strong className="text-[#f4f6fb] font-medium">1 FP16 CUDA process (~3.3–4.2 GB VRAM)</strong>. Fast screeners isolate candidates before invoking heavy clip verification strictly on Fire/Smoke and Violence/Fight.
          </p>

          {/* Crisp hairline underline tab selector — ZERO boxed cards */}
          <div
            role="group"
            aria-label="Threat cascade particle simulation mode"
            className="flex flex-wrap gap-x-6 gap-y-2 hairline-b mb-6"
          >
            {MODE_OPTIONS.map((opt) => {
              const active = mode === opt.id;
              const underlineColor =
                opt.id === 'confirmed_threat'
                  ? 'border-[#ff3b30] text-[#fca5a5]'
                  : opt.id === 'false_alarm'
                    ? 'border-[#f59e0b] text-[#fcd34d]'
                    : 'border-[#38bdf8] text-[#f4f6fb]';
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-cursor="interact"
                  aria-pressed={active}
                  onClick={() => onModeChange(opt.id)}
                  className={`tap-target pb-3 -mb-px border-b-2 font-mono-tech text-[11px] tracking-[0.1em] uppercase transition-colors cursor-pointer ${
                    active ? underlineColor : 'border-transparent text-[#8994ab] hover:text-[#f4f6fb]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Live sieve readout */}
          <div className="mb-7 min-h-[58px]" aria-live="polite">
            <p className={`font-mono-tech text-xs tracking-[0.14em] uppercase font-semibold mb-1.5 ${outcome.tone}`}>
              {outcome.label}
            </p>
            <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">{outcome.detail}</p>
          </div>

          {/* Clean 2-column hairline comparison */}
          <div className="grid sm:grid-cols-2 gap-6 pt-5 hairline-t">
            <div className="sm:pr-5 sm:hairline-r">
              <h3 className="font-mono-tech text-[11px] tracking-[0.14em] uppercase text-[#ff3b30] mb-2">
                Fire &amp; Smoke · 2-Stage
              </h3>
              <p className="text-xs sm:text-[0.84rem] text-[#9eaac0] leading-relaxed">
                1–2 FPS screener (no motion gate) → 3–5s clip verifier (≥60% temporal persistence).
              </p>
            </div>
            <div>
              <h3 className="font-mono-tech text-[11px] tracking-[0.14em] uppercase text-[#f59e0b] mb-2">
                Violence / Fight · 3-Stage
              </h3>
              <p className="text-xs sm:text-[0.84rem] text-[#9eaac0] leading-relaxed">
                CPU MOG2 motion spike gate → 4–8 FPS screener → 224×224 cropped ROI verifier.
              </p>
            </div>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-6 xl:col-span-7 pointer-events-none" aria-hidden="true" />
      </div>
    </section>
  );
}

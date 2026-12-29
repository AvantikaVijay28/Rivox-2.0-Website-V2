import { useEffect, useState } from 'react';
import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';
import type { ThreatPipelineType, ThreatSimMode } from '../types/rivox';

interface CascadeAIActProps {
  mode: ThreatSimMode;
  onModeChange: (mode: ThreatSimMode) => void;
  pipelineType: ThreatPipelineType;
  onPipelineTypeChange: (pipeline: ThreatPipelineType) => void;
  reducedMotion: boolean;
}

const MODE_OPTIONS: Array<{ id: ThreatSimMode; label: string }> = [
  { id: 'normal', label: 'Normal Monitoring' },
  { id: 'false_alarm', label: 'Simulate False Alarm' },
  { id: 'confirmed_threat', label: 'Simulate Confirmed Threat' },
];

export function CascadeAIAct({
  mode,
  onModeChange,
  pipelineType,
  onPipelineTypeChange,
  reducedMotion,
}: CascadeAIActProps) {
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
  }, [mode, pipelineType, reducedMotion]);

  const stages =
    pipelineType === 'fire'
      ? [
          { code: 'S1', name: '1–2 FPS Fast Screener (No Motion Gate)', active: mode !== 'normal' || stageIndex === 0 },
          { code: 'RB', name: '10s Ring Buffer Slice (3–5s Clip)', active: mode !== 'normal' && stageIndex >= 1 },
          { code: 'S2', name: 'Heavy Clip Verifier (≥60% Persistence)', active: mode !== 'normal' && stageIndex >= 2 },
        ]
      : [
          { code: 'G0', name: 'CPU MOG2 Motion-Spike Gate (Outer Ring)', active: mode !== 'normal' || stageIndex === 0 },
          { code: 'S1', name: '4–8 FPS Screener', active: mode !== 'normal' && stageIndex >= 1 },
          { code: 'S2', name: '224×224 Cropped ROI Temporal Verifier', active: mode !== 'normal' && stageIndex >= 2 },
        ];

  const outcome =
    mode === 'normal'
      ? {
          label: pipelineType === 'fire' ? 'NOMINAL // FIRE PIPELINE ARMED' : 'NOMINAL // MOG2 GATE ACTIVE',
          tone: 'text-[#22d3ee]',
          detail:
            pipelineType === 'fire'
              ? '6 feeds screened continuously at 1–2 FPS; heavy clip verifier asleep.'
              : 'Outer CPU MOG2 motion gate suppresses idle frames before GPU ROI scoring.',
        }
      : mode === 'false_alarm'
        ? {
            label: stageIndex >= 3 ? 'DISMISSED // 0 ALERTS EMITTED' : 'EVALUATING CANDIDATE…',
            tone: 'text-[#f59e0b]',
            detail:
              stageIndex >= 3
                ? pipelineType === 'fire'
                  ? 'Reflection flicker failed ≥60% persistence (24%) — particles dispersed.'
                  : 'Crowd wave passed MOG2 spike but failed 224×224 ROI temporal check (19%).'
                : 'Extracting pre/post frames from 10s compressed H.264 RAM buffer.',
          }
        : {
            label: stageIndex >= 3 ? 'CONFIRMED // 720P CLIP SAVED' : 'LOCKING PERSISTENCE…',
            tone: 'text-[#ff3b30]',
            detail:
              stageIndex >= 3
                ? pipelineType === 'fire'
                  ? 'Flame persistence 88% ≥ 60% gate — crimson lock core engaged; Food Court alert armed.'
                  : 'Physical altercation verified on 224×224 cropped ROI (84%) — operator wall flagged.'
                : 'Verifying temporal coherence across 3–5s event window.',
          };

  return (
    <section
      id="act-cascade"
      tabIndex={-1}
      className="relative min-h-[100svh] w-full flex items-end lg:items-center py-24 px-5 sm:px-8 lg:pl-[68px] lg:pr-8 xl:pr-10"
    >
      <div className="hidden lg:block absolute inset-y-0 left-0 w-[38%] edge-scrim-left pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[1600px] mx-auto flex items-center">
        <div
          data-text-zone="true"
          data-text-side="left"
          className="w-full lg:max-w-[376px] xl:max-w-[392px] 2xl:max-w-[425px]"
        >
          <p className="font-mono-tech text-[11px] tracking-[0.18em] text-[#f59e0b] uppercase mb-4">
            <DecryptedText text="03 / CASCADED THREAT AI" />
          </p>

          <SplitTextReveal
            as="h2"
            className="font-display font-bold text-[#f4f6fb] text-[2.15rem] sm:text-[2.9rem] lg:text-[clamp(2.25rem,3.1vw,3.15rem)] leading-[0.96] tracking-[-0.035em] mb-5"
            segments={[
              { text: 'Particle Sieve.' },
              { text: 'Zero', serif: true, className: 'font-normal text-[#f59e0b]' },
              { text: 'Alert Fatigue.' },
            ]}
          />

          <p className="text-[0.9375rem] sm:text-base text-[#cbd5e1] lg:text-[#9eaac0] leading-relaxed max-w-[46ch] mb-5">
            Four cascaded models run inside <strong className="text-[#f4f6fb] font-medium">1 FP16 CUDA process (~3.3–4.2 GB VRAM)</strong>—strictly covering Fire/Smoke and Violence/Fight verification.
          </p>

          {/* Pipeline Switcher: Fire (2-Stage) vs Violence (3-Stage) */}
          <div
            role="group"
            aria-label="Select AI verification pipeline"
            className="flex flex-wrap gap-2.5 mb-5"
          >
            {(
              [
                { id: 'fire', label: 'Fire / Smoke · 2-Stage' },
                { id: 'violence', label: 'Violence / Fight · 3-Stage' },
              ] as const
            ).map((pipe) => {
              const active = pipelineType === pipe.id;
              return (
                <button
                  key={pipe.id}
                  type="button"
                  data-cursor="interact"
                  aria-pressed={active}
                  onClick={() => onPipelineTypeChange(pipe.id)}
                  className={`tap-target h-9 px-4 rounded-full border font-mono-tech text-[10px] tracking-[0.12em] uppercase transition-colors cursor-pointer ${
                    active
                      ? pipe.id === 'fire'
                        ? 'bg-[#ff3b30]/18 border-[#ff3b30] text-[#fca5a5]'
                        : 'bg-[#f59e0b]/18 border-[#f59e0b] text-[#fcd34d]'
                      : 'bg-transparent border-white/18 text-[#8994ab] hover:text-[#f4f6fb] hover:border-white/40'
                  }`}
                >
                  {pipe.label}
                </button>
              );
            })}
          </div>

          {/* Simulation mode underline tabs */}
          <div
            role="group"
            aria-label="Threat cascade simulation mode"
            className="flex flex-wrap gap-x-6 gap-y-2 hairline-b mb-5"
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

          {/* Live stage list */}
          <ol className="divide-y divide-white/10 hairline-b mb-5">
            {stages.map((st, idx) => {
              const isLit = mode === 'normal' ? idx === 0 : stageIndex >= idx;
              return (
                <li
                  key={st.code}
                  className={`py-2.5 flex items-center gap-3.5 font-mono-tech text-[11px] transition-opacity ${
                    isLit ? 'opacity-100 text-[#f4f6fb]' : 'opacity-40 text-[#8994ab]'
                  }`}
                >
                  <span
                    className={`w-6 shrink-0 ${
                      pipelineType === 'violence' && idx === 0 ? 'text-[#f59e0b]' : 'text-[#38bdf8]'
                    }`}
                  >
                    {st.code}
                  </span>
                  <span>{st.name}</span>
                </li>
              );
            })}
          </ol>

          {/* Live readout */}
          <div className="min-h-[54px]" aria-live="polite">
            <p className={`font-mono-tech text-xs tracking-[0.14em] uppercase font-semibold mb-1 ${outcome.tone}`}>
              {outcome.label}
            </p>
            <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">{outcome.detail}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

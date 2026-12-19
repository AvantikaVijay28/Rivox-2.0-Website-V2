import { ArrowDownRight, ScanLine } from 'lucide-react';
import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';
import { MagneticButton } from '../components/kinetic/MagneticButton';

interface HeroActProps {
  onInitiateScan: () => void;
  onOpenLogin: () => void;
  scanStatus: 'idle' | 'scanning' | 'complete';
}

export function HeroAct({ onInitiateScan, onOpenLogin, scanStatus }: HeroActProps) {
  return (
    <section
      id="act-hero"
      tabIndex={-1}
      className="relative min-h-[100svh] w-full flex flex-col justify-end lg:justify-center pt-20 pb-10 lg:py-24 px-5 sm:px-8 lg:pl-28 lg:pr-12"
    >
      {/* Directional borderless bottom scrim on mobile only for legibility over particles */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 h-[56svh] edge-scrim-bottom pointer-events-none z-0" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 xl:col-span-6 mt-[26svh] sm:mt-[24svh] lg:mt-0">
          <p className="font-mono-tech text-[10px] sm:text-[11px] tracking-[0.18em] text-[#38bdf8] uppercase mb-5 flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#38bdf8] status-pulse shrink-0" aria-hidden="true" />
            <DecryptedText text="RIVOX 2.0 // SPATIAL SURVEILLANCE ENGINE" speedMs={20} />
          </p>

          <SplitTextReveal
            as="h1"
            id="hero-heading"
            tabIndex={-1}
            immediate
            className="font-display font-bold text-[#f4f6fb] text-[2.45rem] sm:text-[3.7rem] lg:text-[4.25rem] xl:text-[4.85rem] leading-[0.94] tracking-[-0.04em] mb-6"
            segments={[
              { text: 'Turn Passive CCTV Into a' },
              { text: 'Living', serif: true, className: 'font-normal text-[#38bdf8] tracking-[-0.015em]' },
              { text: '3D Evacuation Brain.' },
            ]}
          />

          <p className="text-[0.95rem] sm:text-[1.0625rem] text-[#cbd5e1] lg:text-[#a0adc4] leading-[1.6] max-w-[40ch] mb-8">
            Static 2D floor plans condense into a GPU-driven digital twin. Single-link MediaMTX streams feed cascaded Fire &amp; Violence AI and deterministic Dijkstra egress routing.
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <MagneticButton
              onClick={onInitiateScan}
              strength={0.3}
              className="tap-target swiss-btn swiss-btn-primary h-12 px-6 cursor-pointer"
            >
              <ScanLine className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{scanStatus === 'scanning' ? 'Scanning Twin…' : 'Initiate Blueprint Scan'}</span>
              <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </MagneticButton>

            <MagneticButton
              onClick={onOpenLogin}
              strength={0.26}
              className="tap-target swiss-btn swiss-btn-ghost h-12 px-5 cursor-pointer"
            >
              <span>Operator Login</span>
            </MagneticButton>
          </div>
        </div>

        {/* Open right viewport space showcasing the 60k-particle 3D architectural LiDAR twin */}
        <div className="hidden lg:block lg:col-span-6 pointer-events-none" aria-hidden="true" />
      </div>

      {/* Bottom Swiss metadata rail */}
      <div className="hidden lg:flex items-center justify-between gap-6 font-mono-tech text-[10px] tracking-[0.16em] uppercase text-[#8994ab] max-w-[1440px] w-full mx-auto absolute bottom-8 left-0 right-0 pl-28 pr-12 pointer-events-none">
        <div className="flex items-center gap-4">
          <span>60,000 GPU Particles</span>
          <span className="text-white/20" aria-hidden="true">/</span>
          <span>Click anywhere for shockwave</span>
        </div>
        <div className="flex items-center gap-3">
          <span>Scroll to flatten blueprint</span>
          <span className="h-px w-10 bg-white/25" aria-hidden="true" />
          <span className="text-[#f4f6fb]">00—06</span>
        </div>
      </div>
    </section>
  );
}

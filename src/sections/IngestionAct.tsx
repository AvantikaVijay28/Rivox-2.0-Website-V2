import { CheckCircle2, Scan } from 'lucide-react';
import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';
import { MagneticButton } from '../components/kinetic/MagneticButton';

interface IngestionActProps {
  scanStatus: 'idle' | 'scanning' | 'complete';
  onRetriggerScan: () => void;
}

const TICKS = [
  { code: '01', label: 'OCR Room Capture & Text Erasure' },
  { code: '02', label: '2×2 Tiled Ultra Door Segmentation' },
  { code: '03', label: '90° Manhattan Canonical JSON' },
];

export function IngestionAct({ scanStatus, onRetriggerScan }: IngestionActProps) {
  return (
    <section
      id="act-ingestion"
      tabIndex={-1}
      className="relative min-h-[100svh] w-full flex items-end lg:items-center py-24 px-5 sm:px-8 lg:pl-28 lg:pr-12"
    >
      {/* Borderless left directional gradient scrim ONLY on desktop text zone */}
      <div className="hidden lg:block absolute inset-y-0 left-0 w-[52%] edge-scrim-left pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5">
          <p className="font-mono-tech text-[11px] tracking-[0.18em] text-[#38bdf8] uppercase mb-4">
            <DecryptedText text="01 / INGESTION" />
          </p>

          <SplitTextReveal
            as="h2"
            className="font-display font-bold text-[#f4f6fb] text-[2.2rem] sm:text-[3.1rem] lg:text-[3.55rem] leading-[0.95] tracking-[-0.035em] mb-5"
            segments={[
              { text: 'Blueprint to' },
              { text: 'Canonical', serif: true, className: 'font-normal text-[#38bdf8]' },
              { text: 'Vector Truth.' },
            ]}
          />

          <p className="text-[0.9375rem] sm:text-base text-[#cbd5e1] lg:text-[#9eaac0] leading-relaxed max-w-[44ch] mb-7">
            A Gaussian laser wave sweeps the flattened point cloud—erasing text glyphs after OCR room tagging, boosting interior doorways via 2×2 tiled segmentation, and locking a 90° Manhattan Canonical Building JSON.
          </p>

          <ul className="divide-y divide-white/10 hairline-t hairline-b mb-7">
            {TICKS.map((tick) => (
              <li key={tick.code} className="py-3 flex items-center gap-4 font-mono-tech text-xs">
                <span className="text-[#38bdf8] tracking-[0.14em]">{tick.code}</span>
                <span className="text-[#f4f6fb] tracking-wide">{tick.label}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-5">
            <MagneticButton
              onClick={onRetriggerScan}
              strength={0.25}
              className="tap-target swiss-btn swiss-btn-ghost h-11 px-5 cursor-pointer"
            >
              <Scan className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" />
              <span>Pulse Laser Wave</span>
            </MagneticButton>

            <span className="font-mono-tech text-[11px] tracking-[0.1em] uppercase flex items-center gap-2" role="status" aria-live="polite">
              {scanStatus === 'complete' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10b981]" aria-hidden="true" />
                  <span className="text-[#6ee7b7]">Schema Locked</span>
                </>
              ) : scanStatus === 'scanning' ? (
                <>
                  <progress aria-label="Scanning floor plan" className="rivox-spinner text-[#38bdf8]" />
                  <span className="text-[#38bdf8]">Sweeping…</span>
                </>
              ) : (
                <span className="text-[#8994ab]">14.0m × 10.0m Grid</span>
              )}
            </span>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-7 pointer-events-none" aria-hidden="true" />
      </div>
    </section>
  );
}

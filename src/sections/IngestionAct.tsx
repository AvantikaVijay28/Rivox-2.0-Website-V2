import { CheckCircle2, Scan } from 'lucide-react';
import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';
import { MagneticButton } from '../components/kinetic/MagneticButton';

interface IngestionActProps {
  scanStatus: 'idle' | 'scanning' | 'complete';
  onRetriggerScan: () => void;
}

const TICKS = [
  { code: '01', label: 'OCR Zone Capture & Text Erasure (6 Zones)' },
  { code: '02', label: '2×2 Tiled Ultra Door & Exit Segmentation' },
  { code: '03', label: '90° Manhattan Canonical Mall JSON' },
];

export function IngestionAct({ scanStatus, onRetriggerScan }: IngestionActProps) {
  return (
    <section
      id="act-ingestion"
      tabIndex={-1}
      className="relative min-h-[100svh] lg:min-h-[180vh] w-full"
    >
      {/* Desktop sticky scrollytelling viewport stage; natural flow on mobile */}
      <div className="relative min-h-[100svh] lg:sticky lg:top-0 lg:min-h-screen w-full flex items-end lg:items-center py-24 px-5 sm:px-8 lg:pl-[68px] lg:pr-8 xl:pr-10">
        <div className="hidden lg:block absolute inset-y-0 left-0 w-[38%] edge-scrim-left pointer-events-none" aria-hidden="true" />

        <div className="relative z-10 w-full max-w-[1600px] mx-auto flex items-center">
          <div
            data-text-zone="true"
            data-text-side="left"
            className="w-full lg:max-w-[376px] xl:max-w-[392px] 2xl:max-w-[425px]"
          >
            <p className="font-mono-tech text-[11px] tracking-[0.18em] text-[#38bdf8] uppercase mb-4">
              <DecryptedText text="01 / INGESTION" />
            </p>

            <SplitTextReveal
              as="h2"
              className="font-display font-bold text-[#f4f6fb] text-[2.15rem] sm:text-[2.9rem] lg:text-[clamp(2.25rem,3.1vw,3.15rem)] leading-[0.96] tracking-[-0.035em] mb-5"
              segments={[
                { text: 'Blueprint to' },
                { text: 'Canonical', serif: true, className: 'font-normal text-[#38bdf8]' },
                { text: 'Vector Truth.' },
              ]}
            />

            <p className="text-[0.9375rem] sm:text-base text-[#cbd5e1] lg:text-[#9eaac0] leading-relaxed max-w-[44ch] mb-7">
              A Gaussian laser wave sweeps the 18m × 11m mall concourse blueprint—erasing glyphs after OCR tagging, boosting interior doors &amp; 3 exits via 2×2 tiled segmentation, and locking one Canonical Building JSON.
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
                    <span className="text-[#6ee7b7]">Mall JSON Locked</span>
                  </>
                ) : scanStatus === 'scanning' ? (
                  <>
                    <progress aria-label="Scanning floor plan" className="rivox-spinner text-[#38bdf8]" />
                    <span className="text-[#38bdf8]">Sweeping…</span>
                  </>
                ) : (
                  <span className="text-[#8994ab]">18.0m × 11.0m · 6 Zones</span>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

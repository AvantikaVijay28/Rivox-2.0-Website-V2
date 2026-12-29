import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';

const BRANCHES = [
  {
    code: '01',
    accent: 'text-[#22d3ee]',
    name: 'WebRTC → Live Wall',
    spec: 'iGPU decode · 0 MB VRAM',
    note: 'All 6 mall feeds stream directly to the operator wall without duplicating RTSP pulls.',
  },
  {
    code: '02',
    accent: 'text-[#f59e0b]',
    name: '10s H.264 Ring Buffer',
    spec: '~10–20 MB RAM / 6 cams · 0% GPU',
    note: 'Pre-incident context stays compressed in RAM for instant verifier clip slicing.',
  },
  {
    code: '03',
    accent: 'text-[#10b981]',
    name: 'RTSP → AI Worker',
    spec: 'Latest-frame drop buffer',
    note: 'Zero backlog queue so detections track real-time concourse activity sub-second.',
  },
];

export function TwinSensorsAct() {
  return (
    <section
      id="act-twin"
      tabIndex={-1}
      className="relative min-h-[100svh] w-full flex items-end lg:items-center py-24 px-5 sm:px-8 lg:pl-[68px] lg:pr-8 xl:pr-10"
    >
      <div className="hidden lg:block absolute inset-y-0 right-0 w-[38%] edge-scrim-right pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[1600px] mx-auto flex items-center">
        <div
          data-text-zone="true"
          data-text-side="right"
          className="w-full lg:ml-auto lg:max-w-[385px] xl:max-w-[405px] 2xl:max-w-[425px]"
        >
          <p className="font-mono-tech text-[11px] tracking-[0.18em] text-[#22d3ee] uppercase mb-4">
            <DecryptedText text="02 / 6-CAMERA MALL TWIN & MEDIAMTX" />
          </p>

          <SplitTextReveal
            as="h2"
            className="font-display font-bold text-[#f4f6fb] text-[2.15rem] sm:text-[2.9rem] lg:text-[clamp(2.25rem,3.1vw,3.15rem)] leading-[0.96] tracking-[-0.035em] mb-5"
            segments={[
              { text: 'Six Cameras.' },
              { text: 'Three-Way', serif: true, className: 'font-normal text-[#22d3ee]' },
              { text: 'Photon Fan-Out.' },
            ]}
          />

          <p className="text-[0.9375rem] sm:text-base text-[#cbd5e1] lg:text-[#9eaac0] leading-relaxed max-w-[46ch] mb-7">
            Six indoor zones (<span className="text-[#f4f6fb]">Concourse, Food Court, West/East Retail, Service Corridor, Security Hub</span>) monitored by <strong className="text-[#f4f6fb] font-medium">CAM-01 → CAM-06</strong> at <strong className="text-[#f4f6fb] font-medium">720p @ 15 FPS</strong> via MediaMTX:
          </p>

          <ul className="divide-y divide-white/10 hairline-t hairline-b">
            {BRANCHES.map((b) => (
              <li key={b.code} className="py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                  <h3 className="text-sm font-semibold text-[#f4f6fb] flex items-center gap-3">
                    <span className={`font-mono-tech text-[11px] tracking-[0.12em] ${b.accent}`}>{b.code}</span>
                    <span>{b.name}</span>
                  </h3>
                  <span className="font-mono-tech text-[10px] tracking-[0.1em] uppercase text-[#cbd5e1]">
                    {b.spec}
                  </span>
                </div>
                <p className="text-xs sm:text-[0.84rem] text-[#8994ab] pl-7 leading-relaxed">{b.note}</p>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-5 font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab]">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" aria-hidden="true" />
              Portals
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22d3ee]" aria-hidden="true" />
              6 FOV Cones
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" aria-hidden="true" />
              3 Tagged Exits
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

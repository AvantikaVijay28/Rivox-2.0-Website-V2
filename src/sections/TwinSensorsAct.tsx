import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';

const BRANCHES = [
  {
    code: '01',
    accent: 'text-[#22d3ee]',
    name: 'WebRTC → Live Wall',
    spec: 'iGPU decode · 0 MB VRAM',
    note: 'Operator wall pulls directly from MediaMTX without duplicating RTSP streams.',
  },
  {
    code: '02',
    accent: 'text-[#f59e0b]',
    name: '10s H.264 Ring Buffer',
    spec: '~15 MB RAM / 6 cams · 0% GPU',
    note: 'Pre-incident context stays compressed in RAM for instant verifier clip slicing.',
  },
  {
    code: '03',
    accent: 'text-[#10b981]',
    name: 'RTSP → AI Worker',
    spec: 'Latest-frame drop buffer',
    note: 'Zero backlog queue so spatial detections track real-time motion sub-second.',
  },
];

export function TwinSensorsAct() {
  return (
    <section
      id="act-twin"
      tabIndex={-1}
      className="relative min-h-[100svh] w-full flex items-end lg:items-center py-24 px-5 sm:px-8 lg:pl-28 lg:pr-12"
    >
      {/* Right-side directional scrim for alternating Swiss editorial rhythm */}
      <div className="hidden lg:block absolute inset-y-0 right-0 w-[52%] edge-scrim-right pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto grid lg:grid-cols-12 gap-8 items-center">
        {/* Open LEFT side showcasing extruded 3D LiDAR twin + volumetric photon cones */}
        <div className="hidden lg:block lg:col-span-6 pointer-events-none" aria-hidden="true" />

        <div className="lg:col-span-6 xl:col-span-5 xl:col-start-8">
          <p className="font-mono-tech text-[11px] tracking-[0.18em] text-[#22d3ee] uppercase mb-4">
            <DecryptedText text="02 / SPATIAL TWIN & MEDIAMTX" />
          </p>

          <SplitTextReveal
            as="h2"
            className="font-display font-bold text-[#f4f6fb] text-[2.2rem] sm:text-[3.1rem] lg:text-[3.55rem] leading-[0.95] tracking-[-0.035em] mb-5"
            segments={[
              { text: 'Single Link.' },
              { text: 'Three-Way', serif: true, className: 'font-normal text-[#22d3ee]' },
              { text: 'Photon Fan-Out.' },
            ]}
          />

          <p className="text-[0.9375rem] sm:text-base text-[#cbd5e1] lg:text-[#9eaac0] leading-relaxed max-w-[46ch] mb-7">
            Staggered spring waves extrude walls, amber doors, and cyan glass while four corner cameras cast volumetric photon FOV cones. Each feed ingests once at <strong className="text-[#f4f6fb] font-medium">720p @ 15 FPS</strong> via MediaMTX:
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
              Doors
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22d3ee]" aria-hidden="true" />
              FOV Cones
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" aria-hidden="true" />
              Safe Exits
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { AlertCircle, Search } from 'lucide-react';
import { SplitTextReveal } from '../components/kinetic/SplitTextReveal';
import { DecryptedText } from '../components/kinetic/DecryptedText';
import type { ComputeMode } from '../types/rivox';

interface SearchComputeActProps {
  computeMode: ComputeMode;
  onComputeModeChange: (mode: ComputeMode) => void;
}

interface QueryResolution {
  status: 'match' | 'empty';
  query: string;
  filters?: Record<string, string | boolean>;
  matches?: Array<{ id: string; zone: string; summary: string; clip: string }>;
  guidance?: string;
}

const PRESET_QUERIES = [
  'Confirmed fire alerts & blocked exits',
  'Cameras covering East & North Exit',
  'Unresolved incidents last 10m',
];

function evaluateQuery(raw: string): QueryResolution {
  const q = raw.trim().toLowerCase();
  if (!q) {
    return {
      status: 'empty',
      query: raw,
      guidance: 'Enter a mall zone, camera ID (CAM-01..06), exit, or Fire/Smoke / Violence/Fight question to extract strict JSON filters.',
    };
  }
  if (q.includes('fire') || (q.includes('exit') && q.includes('blocked'))) {
    return {
      status: 'match',
      query: raw,
      filters: { hazard_class: 'fire_smoke', status: 'confirmed', include_blocked_exits: true },
      matches: [
        {
          id: 'INC-304',
          zone: 'FOOD COURT · CAM-02',
          summary: 'Confirmed flame persistence (88%). North Exit sealed; Main & East exits open.',
          clip: 'ringbuf_cam02_304.mp4',
        },
        {
          id: 'INC-298',
          zone: 'EAST RETAIL · CAM-04',
          summary: 'Smoke spill simulation: East Exit compromised, concourse funneled South to Main Exit.',
          clip: 'ringbuf_cam04_298.mp4',
        },
      ],
    };
  }
  if (q.includes('north') || q.includes('east') || q.includes('cam-') || q.includes('camera')) {
    return {
      status: 'match',
      query: raw,
      filters: { entity: 'camera', target_exits: 'NORTH_EXIT|EAST_EXIT', spatial_index: 'canonical_json' },
      matches: [
        {
          id: 'CAM-02',
          zone: 'FOOD COURT N → NORTH EXIT',
          summary: 'Primary coverage of North Exit portal (720p @ 15 FPS · Node 01).',
          clip: 'live://mediamtx/cam-02',
        },
        {
          id: 'CAM-04',
          zone: 'EAST RETAIL NE → EAST EXIT',
          summary: 'Primary coverage of East Exit portal (720p @ 15 FPS · Node 02).',
          clip: 'live://mediamtx/cam-04',
        },
      ],
    };
  }
  if (q.includes('unresolved') || q.includes('10m') || q.includes('recent') || q.includes('violence') || q.includes('incident')) {
    return {
      status: 'match',
      query: raw,
      filters: { window: 'PT10M', state: 'unresolved', classes: 'fire_smoke|violence_fight' },
      matches: [
        {
          id: 'INC-304',
          zone: 'FOOD COURT · CAM-02',
          summary: 'Active fire verification awaiting operator acknowledgment (2m ago).',
          clip: 'ringbuf_cam02_304.mp4',
        },
        {
          id: 'EVT-299',
          zone: 'WEST RETAIL · CAM-03',
          summary: 'Filtered violence candidate — passed MOG2 gate, dismissed by 224×224 ROI check (19%).',
          clip: 'audit://dismissed/299',
        },
      ],
    };
  }
  return {
    status: 'empty',
    query: raw,
    guidance: `No deterministic mall records matched "${raw.trim()}". RIVOX asks for clarification rather than hallucinating an incident.`,
  };
}

const COMPUTE_SPECS: Record<
  ComputeMode,
  { label: string; split: string; ram: string; link: string; detail: string; tone: string }
> = {
  standalone: {
    label: 'Standalone · 1 Laptop',
    split: '6 + 0',
    ram: '~9.0–11.5 GB RAM',
    link: 'Local SQLite WAL',
    detail: 'All 6 mall cameras (CAM-01..06) terminate directly on NODE 01 · COMMAND.',
    tone: 'text-[#f4f6fb]',
  },
  distributed: {
    label: 'Distributed · Cat6 LAN',
    split: '3 + 3',
    ram: '~6.8–8.5 GB RAM / node',
    link: '10s Heartbeat · OK (2 ms)',
    detail: 'CAM-01..03 run on NODE 01 · COMMAND; CAM-04..06 shard cleanly onto NODE 02 · EDGE.',
    tone: 'text-[#22d3ee]',
  },
  failover: {
    label: 'Node 2 Disconnect — Failover',
    split: '6 + 0 (recovered)',
    ram: '~9.4–11.8 GB RAM (Node 1)',
    link: 'Heartbeat lost > 10s · Reclaimed',
    detail: 'NODE 02 scatters; CAM-04..06 sweep seamlessly back to NODE 01 within 10s.',
    tone: 'text-[#f59e0b]',
  },
};

export function SearchComputeAct({ computeMode, onComputeModeChange }: SearchComputeActProps) {
  const [queryText, setQueryText] = useState(PRESET_QUERIES[0]);
  const [res, setRes] = useState<QueryResolution>(() => evaluateQuery(PRESET_QUERIES[0]));

  const run = (q: string) => {
    setQueryText(q);
    setRes(evaluateQuery(q));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    run(queryText);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault();
  };

  const spec = COMPUTE_SPECS[computeMode];

  return (
    <section
      id="act-search"
      tabIndex={-1}
      className="relative min-h-[100svh] w-full flex flex-col justify-center py-24 px-5 sm:px-8 lg:pl-[84px] lg:pr-12"
    >
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,7,12,0.88)_0%,rgba(5,7,12,0.68)_65%,rgba(5,7,12,0.45)_100%)] pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto">
        <div className="mb-10 max-w-2xl">
          <p className="font-mono-tech text-[11px] tracking-[0.18em] text-[#22d3ee] uppercase mb-4">
            <DecryptedText text="05 / GROUNDED SEARCH & 3+3 FAILOVER" />
          </p>
          <SplitTextReveal
            as="h2"
            className="font-display font-bold text-[#f4f6fb] text-[2.2rem] sm:text-[3.1rem] lg:text-[3.6rem] leading-[0.95] tracking-[-0.035em]"
            segments={[
              { text: 'Zero-Hallucination Logs.' },
              { text: 'Elastic', serif: true, className: 'font-normal text-[#22d3ee]' },
              { text: '3+3 Resilience.' },
            ]}
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 pt-8 hairline-t">
          <div className="lg:pr-10 lg:hairline-r min-w-0">
            <h3 className="font-mono-tech text-[11px] tracking-[0.16em] uppercase text-[#f4f6fb] mb-4 flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#38bdf8]" aria-hidden="true" />
              <span>Natural-Language Investigation</span>
            </h3>

            <search>
              <form onSubmit={handleSubmit} noValidate className="flex flex-col sm:flex-row sm:items-end gap-4 mb-4">
                <div className="flex-1 min-w-0">
                  <label htmlFor="nl-query-input" className="block font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab] mb-1">
                    Query spatial incident log
                  </label>
                  <input
                    id="nl-query-input"
                    name="query"
                    type="search"
                    enterKeyHint="search"
                    value={queryText}
                    onChange={(e) => setQueryText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Food Court, East Exit, CAM-04…"
                    className="swiss-input"
                  />
                </div>
                <button
                  type="submit"
                  data-cursor="interact"
                  className="tap-target h-11 px-5 rounded-full bg-[#f4f6fb] text-[#05070c] hover:bg-[#38bdf8] font-mono-tech text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors cursor-pointer shrink-0"
                >
                  Run
                </button>
              </form>
            </search>

            <div className="flex flex-wrap gap-x-4 gap-y-2 mb-6 font-mono-tech text-[10px] tracking-[0.06em]">
              {PRESET_QUERIES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  data-cursor="interact"
                  onClick={() => run(preset)}
                  className="text-[#8994ab] hover:text-[#f4f6fb] underline underline-offset-4 decoration-white/20 hover:decoration-[#38bdf8] transition-colors cursor-pointer text-left"
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                data-cursor="interact"
                onClick={() => run('xyzzy quantum banana status')}
                className="text-[#f59e0b] hover:text-[#fcd34d] underline underline-offset-4 decoration-[#f59e0b]/45 transition-colors cursor-pointer"
              >
                Test Ambiguous Query
              </button>
            </div>

            <div className="pt-5 hairline-t min-h-[176px]" aria-live="polite">
              {res.status === 'empty' ? (
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-mono-tech text-[11px] tracking-[0.12em] uppercase text-[#f59e0b] font-semibold mb-1.5">
                      Empty / Ambiguous Query
                    </p>
                    <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed mb-3">{res.guidance}</p>
                    <button
                      type="button"
                      onClick={() => run(PRESET_QUERIES[0])}
                      className="font-mono-tech text-[11px] text-[#38bdf8] underline underline-offset-4 cursor-pointer"
                    >
                      Try “{PRESET_QUERIES[0]}”
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <pre className="font-mono-tech text-[11px] text-[#10b981] overflow-x-auto leading-relaxed">
                    {JSON.stringify(res.filters, null, 2)}
                  </pre>
                  <ul className="divide-y divide-white/10 hairline-t">
                    {res.matches?.map((m) => (
                      <li key={m.id} className="py-2.5">
                        <div className="flex flex-wrap justify-between gap-2 font-mono-tech text-[11px]">
                          <span className="text-[#f4f6fb] font-medium">{m.id} · {m.zone}</span>
                          <span className="text-[#22d3ee]">{m.clip}</span>
                        </div>
                        <p className="text-xs text-[#9eaac0] mt-1">{m.summary}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 flex flex-col">
            <h3 className="font-mono-tech text-[11px] tracking-[0.16em] uppercase text-[#f4f6fb] mb-5">
              Elastic 6-Camera Topology (Cat6 LAN)
            </h3>

            <div role="group" aria-label="Compute node topology" className="flex flex-wrap gap-x-6 gap-y-2 hairline-b mb-6">
              {(
                [
                  { id: 'standalone', label: 'Standalone (6+0)' },
                  { id: 'distributed', label: 'Distributed (3+3)' },
                  { id: 'failover', label: 'Cut Node 2 Link' },
                ] as const
              ).map((opt) => {
                const active = computeMode === opt.id;
                const activeStyle =
                  opt.id === 'failover'
                    ? 'border-[#f59e0b] text-[#fcd34d]'
                    : opt.id === 'distributed'
                      ? 'border-[#22d3ee] text-[#67e8f9]'
                      : 'border-[#f4f6fb] text-[#f4f6fb]';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-cursor="interact"
                    aria-pressed={active}
                    onClick={() => onComputeModeChange(opt.id)}
                    className={`tap-target pb-3 -mb-px border-b-2 font-mono-tech text-[11px] tracking-[0.12em] uppercase transition-colors cursor-pointer ${
                      active ? activeStyle : 'border-transparent text-[#8994ab] hover:text-[#f4f6fb]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <dl className="divide-y divide-white/10" aria-live="polite">
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab]">Active Mode</dt>
                <dd className={`font-mono-tech text-xs sm:text-sm font-semibold ${spec.tone}`}>{spec.label}</dd>
              </div>
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab]">Camera Split</dt>
                <dd className="font-mono-tech text-sm font-semibold text-[#f4f6fb]">{spec.split}</dd>
              </div>
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab]">RAM Envelope</dt>
                <dd className="font-mono-tech text-xs sm:text-sm text-[#cbd5e1]">{spec.ram}</dd>
              </div>
              <div className="py-3.5 flex items-baseline justify-between gap-4">
                <dt className="font-mono-tech text-[10px] tracking-[0.14em] uppercase text-[#8994ab]">Watchdog</dt>
                <dd className={`font-mono-tech text-xs ${computeMode === 'failover' ? 'text-[#f59e0b]' : 'text-[#10b981]'}`}>
                  {spec.link}
                </dd>
              </div>
            </dl>

            <p className="mt-5 pt-4 hairline-t text-xs sm:text-sm text-[#9eaac0] leading-relaxed">
              {spec.detail}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

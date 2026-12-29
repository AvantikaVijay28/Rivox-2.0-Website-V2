import { ACTS } from '../types/rivox';

interface ScrollProgressRailProps {
  activeActIndex: number;
  scrollProgress: number;
}

export function ScrollProgressRail({ activeActIndex, scrollProgress }: ScrollProgressRailProps) {
  return (
    <nav
      aria-label="Scroll acts"
      className="rivox-rail-nav fixed left-3.5 lg:left-5 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col items-start"
    >
      <div className="relative pl-5 flex flex-col gap-5">
        <div
          className="absolute left-[4px] top-1.5 bottom-1.5 w-px bg-white/12"
          aria-hidden="true"
        />
        <div
          className="absolute left-[4px] top-1.5 w-px bg-[#38bdf8] origin-top transition-transform duration-150"
          style={{
            height: 'calc(100% - 12px)',
            transform: `scaleY(${Math.max(0.02, Math.min(1, scrollProgress))})`,
          }}
          aria-hidden="true"
        />

        {ACTS.map((act) => {
          const isActive = act.index === activeActIndex;
          return (
            <a
              key={act.id}
              href={`#${act.id}`}
              data-cursor="interact"
              aria-current={isActive ? 'true' : undefined}
              className={`rivox-rail-link group relative flex items-center text-[10px] font-mono-tech tracking-[0.14em] no-underline transition-colors py-0.5 min-h-[24px] ${
                isActive ? 'text-[#f4f6fb] target-current' : 'text-[#8994ab]/70 hover:text-[#f4f6fb]'
              }`}
            >
              <span
                className={`rail-pip absolute -left-[20px] w-[9px] h-[9px] rounded-full border transition-all ${
                  isActive
                    ? 'bg-[#38bdf8] border-[#38bdf8]'
                    : 'bg-[#05070c] border-white/25 group-hover:border-[#38bdf8]'
                }`}
                aria-hidden="true"
              />
              <span>{act.code}</span>
              <span className="pointer-events-none absolute left-9 whitespace-nowrap px-2 py-0.5 bg-[#05070c]/95 hairline-t hairline-b hairline-l hairline-r text-[9px] tracking-[0.16em] uppercase text-[#f4f6fb] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                {act.shortLabel}
              </span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}

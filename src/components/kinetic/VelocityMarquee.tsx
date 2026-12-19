import { useEffect, useRef, type MutableRefObject } from 'react';

interface VelocityMarqueeProps {
  items: string[];
  velocityRef: MutableRefObject<number>;
  reducedMotion: boolean;
  className?: string;
}

/**
 * Ultra-thin architectural ticker ribbon whose horizontal drift accelerates
 * dynamically with Lenis scroll velocity (zero React re-renders per frame).
 */
export function VelocityMarquee({
  items,
  velocityRef,
  reducedMotion,
  className = '',
}: VelocityMarqueeProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reducedMotion) return;
    const track = trackRef.current;
    if (!track) return;

    let rafId = 0;
    let offsetPct = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const vel = velocityRef.current || 0;
      const baseSpeed = 2.4; // %/sec
      const boost = Math.min(18, Math.abs(vel) * 1.15);
      const dir = vel < -0.5 ? -1 : 1;
      offsetPct += (baseSpeed + boost) * dt * dir;
      if (offsetPct >= 50) offsetPct -= 50;
      if (offsetPct < 0) offsetPct += 50;
      track.style.transform = `translate3d(-${offsetPct}%, 0, 0)`;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, velocityRef]);

  const row = (
    <div className="flex items-center shrink-0">
      {items.map((item, idx) => (
        <span
          key={`${item}-${idx}`}
          className="font-mono-tech text-[11px] tracking-[0.16em] uppercase text-[#8994ab] whitespace-nowrap px-6 sm:px-8 flex items-center gap-6 sm:gap-8"
        >
          <span>{item}</span>
          <span className="w-1 h-1 rounded-full bg-[#38bdf8]/70 shrink-0" aria-hidden="true" />
        </span>
      ))}
    </div>
  );

  return (
    <div
      aria-label="System specification ribbon"
      className={`w-full overflow-hidden hairline-t hairline-b py-3.5 select-none ${className}`}
    >
      <div ref={trackRef} className="flex w-max will-change-transform">
        {row}
        <div aria-hidden="true" className="flex shrink-0">
          {row}
        </div>
      </div>
    </div>
  );
}

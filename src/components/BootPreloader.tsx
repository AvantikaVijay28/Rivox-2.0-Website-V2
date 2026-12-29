import { useEffect, useRef, useState } from 'react';

interface BootPreloaderProps {
  sceneReady: boolean;
  reducedMotion: boolean;
}

/**
 * Minimal 0.8s obsidian boot curtain eliminating cold-start font/WebGL pop-in.
 * Bypasses immediately under prefers-reduced-motion and unmounts cleanly once done.
 */
export function BootPreloader({ sceneReady, reducedMotion }: BootPreloaderProps) {
  const [percent, setPercent] = useState(reducedMotion ? 100 : 0);
  const [fading, setFading] = useState(false);
  const [mounted, setMounted] = useState(!reducedMotion);

  const sceneReadyRef = useRef(sceneReady);
  sceneReadyRef.current = sceneReady;
  const fontsReadyRef = useRef(false);

  useEffect(() => {
    if (reducedMotion) {
      setMounted(false);
      return;
    }

    let cancelled = false;
    let fadeTimer: number | null = null;
    let rafId = 0;
    const start = performance.now();
    const minDuration = 760;
    const maxDuration = 1150;

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) fontsReadyRef.current = true;
      });
    } else {
      fontsReadyRef.current = true;
    }

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - start;
      const timeFrac = Math.min(1, elapsed / minDuration);
      const targetPct = Math.round(
        Math.min(
          100,
          timeFrac * 82 + (sceneReadyRef.current ? 9 : 0) + (fontsReadyRef.current ? 9 : 0)
        )
      );
      setPercent((prev) => Math.max(prev, targetPct));

      const readyToDismiss =
        (elapsed >= minDuration && sceneReadyRef.current && fontsReadyRef.current) ||
        elapsed >= maxDuration;

      if (readyToDismiss) {
        setPercent(100);
        setFading(true);
        fadeTimer = window.setTimeout(() => {
          if (!cancelled) setMounted(false);
        }, 280);
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
    };
  }, [reducedMotion]);

  if (!mounted) return null;

  return (
    <div
      aria-hidden={fading}
      className={`fixed inset-0 z-[200] bg-[#05070c] flex flex-col items-center justify-center px-6 transition-opacity duration-250 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between gap-4 font-mono-tech text-[10px] tracking-[0.18em] uppercase text-[#8994ab] mb-3">
          <span>RIVOX 2.0 // COMPILING SPATIAL SHADERS</span>
          <span className="text-[#38bdf8] font-medium">{String(percent).padStart(2, '0')}%</span>
        </div>
        <div className="h-px w-full bg-white/12 overflow-hidden">
          <div
            className="h-full bg-[#38bdf8] transition-transform duration-150 origin-left"
            style={{ transform: `scaleX(${percent / 100})` }}
          />
        </div>
      </div>
    </div>
  );
}

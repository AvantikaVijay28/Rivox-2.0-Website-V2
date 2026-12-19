import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

interface TacticalCursorProps {
  enabled: boolean;
}

/**
 * Spring-damped custom crosshair/dot reticle displaying live normalized
 * canvas coordinates (X, Y) on pointer-fine desktop devices only.
 */
export function TacticalCursor({ enabled }: TacticalCursorProps) {
  const [visible, setVisible] = useState(false);
  const [cursorState, setCursorState] = useState<'default' | 'magnet' | 'interact'>('default');
  const [coords, setCoords] = useState<[string, string]>(['0.00', '0.00']);
  const [isPointerFine, setIsPointerFine] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const smoothX = useSpring(rawX, { stiffness: 460, damping: 32, mass: 0.28 });
  const smoothY = useSpring(rawY, { stiffness: 460, damping: 32, mass: 0.28 });

  const dotX = useSpring(rawX, { stiffness: 900, damping: 42, mass: 0.1 });
  const dotY = useSpring(rawY, { stiffness: 900, damping: 42, mass: 0.1 });

  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)');
    const sync = () => setIsPointerFine(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const active = enabled && isPointerFine;
    document.body.classList.toggle('has-tactical-cursor', active);
    if (!active) return;

    let lastCoordTime = 0;

    const handleMove = (e: PointerEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      if (!visible) setVisible(true);

      const now = performance.now();
      if (now - lastCoordTime > 65) {
        lastCoordTime = now;
        const nx = (e.clientX / Math.max(window.innerWidth, 1)).toFixed(2);
        const ny = (e.clientY / Math.max(window.innerHeight, 1)).toFixed(2);
        setCoords([nx, ny]);
      }

      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-cursor="magnet"]')) {
        setCursorState('magnet');
      } else if (target?.closest('a, button, input, [data-cursor="interact"]')) {
        setCursorState('interact');
      } else {
        setCursorState('default');
      }
    };

    const handleLeave = () => setVisible(false);

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    return () => {
      document.body.classList.remove('has-tactical-cursor');
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [enabled, isPointerFine, rawX, rawY, visible]);

  if (!enabled || !isPointerFine) return null;

  const ringSize = cursorState === 'magnet' ? 54 : cursorState === 'interact' ? 38 : 26;
  const ringColor =
    cursorState === 'magnet'
      ? 'rgba(56, 189, 248, 0.92)'
      : cursorState === 'interact'
        ? 'rgba(16, 185, 129, 0.85)'
        : 'rgba(244, 246, 251, 0.42)';

  return (
    <div
      className="fixed inset-0 z-[110] pointer-events-none select-none transition-opacity duration-200"
      style={{ opacity: visible ? 1 : 0 }}
      aria-hidden="true"
    >
      {/* Crisp crosshair outer ring */}
      <motion.div
        className="fixed top-0 left-0 rounded-full border flex items-center justify-center"
        animate={{
          width: ringSize,
          height: ringSize,
          borderColor: ringColor,
        }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        style={{
          x: smoothX,
          y: smoothY,
          translateX: '-50%',
          translateY: '-50%',
        }}
      >
        {/* Subtle coordinate readout on desktop */}
        <span className="absolute left-full ml-2.5 font-mono-tech text-[9px] tracking-[0.12em] text-[#8994ab]/85 whitespace-nowrap">
          {coords[0]}, {coords[1]}
        </span>
      </motion.div>

      {/* Instant tracking precision core dot */}
      <motion.div
        className="fixed top-0 left-0 w-1.5 h-1.5 rounded-full"
        animate={{
          backgroundColor: cursorState === 'magnet' ? '#38bdf8' : cursorState === 'interact' ? '#10b981' : '#f4f6fb',
          scale: cursorState === 'magnet' ? 0.6 : 1,
        }}
        style={{
          x: dotX,
          y: dotY,
          translateX: '-50%',
          translateY: '-50%',
        }}
      />
    </div>
  );
}

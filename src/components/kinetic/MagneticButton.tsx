import { useRef, type ReactNode, type MouseEventHandler } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'motion/react';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  strength?: number;
  ariaLabel?: string;
  ariaPressed?: boolean;
  href?: string;
  target?: string;
  rel?: string;
}

/**
 * Spring-damped magnetic cursor button (or link) with inner label parallax.
 * Falls back cleanly to calm static behavior under prefers-reduced-motion.
 */
export function MagneticButton({
  children,
  className = '',
  onClick,
  type = 'button',
  disabled = false,
  strength = 0.28,
  ariaLabel,
  ariaPressed,
  href,
  target,
  rel,
}: MagneticButtonProps) {
  const shouldReduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.45 });

  const innerRawX = useMotionValue(0);
  const innerRawY = useMotionValue(0);
  const innerX = useSpring(innerRawX, { stiffness: 380, damping: 26, mass: 0.35 });
  const innerY = useSpring(innerRawY, { stiffness: 380, damping: 26, mass: 0.35 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || disabled || e.pointerType !== 'mouse') return;
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(dx * strength);
    rawY.set(dy * strength);
    innerRawX.set(dx * (strength * 0.45));
    innerRawY.set(dy * (strength * 0.45));
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
    innerRawX.set(0);
    innerRawY.set(0);
  };

  const innerContent = (
    <motion.span
      style={shouldReduceMotion ? undefined : { x: innerX, y: innerY }}
      className="inline-flex items-center justify-center gap-2.5"
    >
      {children}
    </motion.span>
  );

  const isFullWidth = className.includes('w-full');

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={shouldReduceMotion ? undefined : { x, y }}
      className={isFullWidth ? 'flex w-full' : 'inline-flex'}
    >
      {href ? (
        <a
          href={href}
          target={target}
          rel={rel}
          aria-label={ariaLabel}
          data-cursor="magnet"
          className={className}
        >
          {innerContent}
        </a>
      ) : (
        <button
          type={type}
          onClick={onClick}
          disabled={disabled}
          aria-label={ariaLabel}
          aria-pressed={ariaPressed}
          data-cursor="magnet"
          className={className}
        >
          {innerContent}
        </button>
      )}
    </motion.div>
  );
}

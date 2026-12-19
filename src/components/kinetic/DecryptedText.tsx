import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_+#*';

interface DecryptedTextProps {
  text: string;
  className?: string;
  speedMs?: number;
  scrambleOnHover?: boolean;
}

/**
 * Technical monospace cipher scramble that resolves cleanly into crisp text
 * on mount, prop change, or hover. Static immediately under reduced motion.
 */
export function DecryptedText({
  text,
  className = '',
  speedMs = 24,
  scrambleOnHover = true,
}: DecryptedTextProps) {
  const shouldReduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(text);
  const frameRef = useRef<number | null>(null);
  const elRef = useRef<HTMLSpanElement | null>(null);
  const hasPlayedRef = useRef(false);

  const runScramble = () => {
    if (shouldReduceMotion) {
      setDisplay(text);
      return;
    }
    if (frameRef.current !== null) {
      window.clearInterval(frameRef.current);
      frameRef.current = null;
    }

    let iteration = 0;
    const step = Math.max(0.85, text.length / 15);

    frameRef.current = window.setInterval(() => {
      iteration += step;
      let next = '';
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === ' ' || ch === '/' || ch === '·' || ch === ':' || ch === '.') {
          next += ch;
        } else if (i < iteration) {
          next += ch;
        } else {
          next += GLYPHS[(Math.floor(Math.random() * GLYPHS.length))];
        }
      }
      setDisplay(next);
      if (iteration >= text.length) {
        if (frameRef.current !== null) window.clearInterval(frameRef.current);
        frameRef.current = null;
        setDisplay(text);
      }
    }, speedMs);
  };

  useEffect(() => {
    if (shouldReduceMotion) {
      setDisplay(text);
      return;
    }
    const el = elRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      runScramble();
      return;
    }

    if (hasPlayedRef.current) {
      runScramble();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          hasPlayedRef.current = true;
          runScramble();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      if (frameRef.current !== null) window.clearInterval(frameRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, shouldReduceMotion]);

  return (
    <span
      ref={elRef}
      className={className}
      aria-label={text}
      onPointerEnter={scrambleOnHover ? runScramble : undefined}
    >
      <span aria-hidden="true">{display}</span>
    </span>
  );
}

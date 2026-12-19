import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';

export interface TextSegment {
  text: string;
  serif?: boolean;
  className?: string;
}

interface SplitTextRevealProps {
  segments: TextSegment[];
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p';
  id?: string;
  tabIndex?: number;
  immediate?: boolean;
  delay?: number;
}

/**
 * Splits display copy into words rising cleanly out of overflow masks
 * with staggered exponential spring choreography.
 * Observes the parent heading (never the clipped/transformed child) so
 * reveal always fires reliably across smooth scroll, instant jumps, and mobile.
 */
export function SplitTextReveal({
  segments,
  className = '',
  as = 'h2',
  id,
  tabIndex,
  immediate = false,
  delay = 0,
}: SplitTextRevealProps) {
  const shouldReduceMotion = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const inView = useInView(headingRef, { once: true, amount: 0.05 });
  const shouldShow = immediate || inView;
  const Tag = as;

  const words: Array<{ text: string; serif?: boolean; className?: string }> = [];
  for (const seg of segments) {
    const parts = seg.text.split(' ').filter(Boolean);
    for (const part of parts) {
      words.push({ text: part, serif: seg.serif, className: seg.className });
    }
  }

  return (
    <Tag ref={headingRef} id={id} tabIndex={tabIndex} className={className}>
      {words.map((word, idx) => (
        <span key={`${word.text}-${idx}`}>
          <span className="inline-block overflow-hidden align-top pb-[0.09em] -mb-[0.09em]">
            {shouldReduceMotion ? (
              <span
                className={`inline-block ${word.serif ? 'font-serif-accent' : ''} ${word.className ?? ''}`}
              >
                {word.text}
              </span>
            ) : (
              <motion.span
                className={`inline-block ${word.serif ? 'font-serif-accent' : ''} ${word.className ?? ''}`}
                initial={{ y: '108%', opacity: 0 }}
                animate={shouldShow ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }}
                transition={{
                  duration: 0.68,
                  delay: delay + idx * 0.036,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {word.text}
              </motion.span>
            )}
          </span>
          {idx < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  );
}

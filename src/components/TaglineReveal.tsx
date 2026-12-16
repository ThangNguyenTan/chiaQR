import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface TaglineRevealProps {
  text: string;
}

export function TaglineReveal({ text }: TaglineRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const words = useMemo(() => text.trim().split(/\s+/), [text]);
  const [progress, setProgress] = useState<number>(prefersReduced ? 1 : 0);

  useEffect(() => {
    if (prefersReduced) {
      setProgress(1);
      return;
    }

    const node = containerRef.current;
    if (!node) return;

    let rafId = 0;
    let isVisible = false;

    const updateProgress = () => {
      rafId = 0;
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.85;
      const end = vh * 0.32;
      const raw = (start - rect.top) / Math.max(1, start - end);
      const clamped = Math.max(0, Math.min(1, raw));
      setProgress((prev) => (Math.abs(prev - clamped) > 0.01 ? clamped : prev));
    };

    const scheduleUpdate = () => {
      if (!isVisible || rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible) {
          updateProgress();
          window.addEventListener('scroll', scheduleUpdate, { passive: true });
        } else {
          window.removeEventListener('scroll', scheduleUpdate);
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(node);
    updateProgress();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [prefersReduced]);

  const activeCount = Math.round(progress * words.length);

  return (
    <section
      className="lp-tagline-section"
      aria-label="Thông điệp cốt lõi"
    >
      <div className="lp-container">
        <div ref={containerRef} className="lp-tagline-text heading-2">
          {words.map((word, idx) => {
            const isLit = prefersReduced || idx < activeCount;
            return (
              <span
                key={`${word}-${idx}`}
                className="lp-tagline-word"
                style={{ opacity: isLit ? 1 : 0.28 }}
              >
                {word}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}

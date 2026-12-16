import { useEffect, useRef, useState } from 'react';
import { formatVnd } from '../lib/vietqr';

interface AnimatedVndProps {
  amount: number;
  prefix?: string;
  animateFromZeroKey?: number;
  delayMs?: number;
  durationMs?: number;
  className?: string;
  style?: React.CSSProperties;
}

export function AnimatedVnd({
  amount,
  prefix = '',
  animateFromZeroKey = 0,
  delayMs = 0,
  durationMs = 520,
  className = 'amount-num',
  style,
}: AnimatedVndProps) {
  const [displayed, setDisplayed] = useState<number>(amount);
  const currentRef = useRef<number>(amount);
  const lastKeyRef = useRef<number>(animateFromZeroKey);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      currentRef.current = amount;
      setDisplayed(amount);
      lastKeyRef.current = animateFromZeroKey;
      return;
    }

    const fromZero = animateFromZeroKey !== lastKeyRef.current && animateFromZeroKey > 0;
    lastKeyRef.current = animateFromZeroKey;

    const startValue = fromZero ? 0 : currentRef.current;
    if (fromZero) {
      currentRef.current = 0;
      setDisplayed(0);
    }

    if (startValue === amount) return;

    let rafId = 0;
    let delayTimer = 0;
    const startAnim = () => {
      const startTime = performance.now();
      const tick = (now: number) => {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextVal = Math.round(startValue + (amount - startValue) * eased);
        currentRef.current = nextVal;
        setDisplayed(nextVal);
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        }
      };
      rafId = requestAnimationFrame(tick);
    };

    if (delayMs > 0) {
      delayTimer = window.setTimeout(startAnim, delayMs);
    } else {
      startAnim();
    }

    return () => {
      window.clearTimeout(delayTimer);
      cancelAnimationFrame(rafId);
    };
  }, [amount, animateFromZeroKey, delayMs, durationMs]);

  return (
    <span className={className} style={style}>
      {prefix}
      {formatVnd(displayed)}
    </span>
  );
}

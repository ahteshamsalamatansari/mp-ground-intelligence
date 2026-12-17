"use client";

import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

/**
 * Renders a number and tweens only when the value genuinely changes after
 * mount (no count-up from zero on every page load).
 */
export function AnimatedCounter({
  value,
  decimals = 0,
  suffix = "",
  className = "",
}: AnimatedCounterProps) {
  const format = (n: number) =>
    decimals > 0
      ? n.toFixed(decimals)
      : Math.round(n).toLocaleString("en-IN");
  const mv = useMotionValue(value);
  const [display, setDisplay] = useState(() => format(value));
  const reduce = useReducedMotion();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const controls = animate(mv, value, {
      duration: reduce ? 0 : 0.45,
      ease: EASE,
      onUpdate: (latest) => setDisplay(format(latest)),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span className={`tabular ${className}`}>
      {display}
      {suffix}
    </span>
  );
}

interface MotionCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** Kept for API compatibility; glow effects were retired in the redesign. */
  glow?: boolean;
}

/** Card with a single, subtle entrance (opacity + 8px rise). */
export function MotionCard({ children, className = "", delay = 0 }: MotionCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: Math.min(delay, 0.3), ease: EASE }}
      className={`card ${className}`}
    >
      {children}
    </motion.div>
  );
}

export const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045, delayChildren: 0.02 } },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.24, ease: EASE } },
};

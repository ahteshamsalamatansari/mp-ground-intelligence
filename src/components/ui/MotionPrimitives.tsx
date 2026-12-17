"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";

interface AnimatedCounterProps {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}

export function AnimatedCounter({
  value,
  decimals = 0,
  suffix = "",
  className = "",
}: AnimatedCounterProps) {
  const motionVal = useMotionValue(0);
  const springVal = useSpring(motionVal, { stiffness: 75, damping: 18 });
  const [display, setDisplay] = useState<string>(
    decimals > 0 ? value.toFixed(decimals) : Math.round(value).toLocaleString("en-IN")
  );

  useEffect(() => {
    motionVal.set(value);
  }, [motionVal, value]);

  useEffect(() => {
    const unsub = springVal.on("change", (latest) => {
      if (decimals > 0) {
        setDisplay(latest.toFixed(decimals));
      } else {
        setDisplay(Math.round(latest).toLocaleString("en-IN"));
      }
    });
    return () => unsub();
  }, [springVal, decimals]);

  return (
    <span className={className}>
      {display}
      {suffix}
    </span>
  );
}

interface MotionCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  glow?: boolean;
}

export function MotionCard({
  children,
  className = "",
  delay = 0,
  glow = false,
}: MotionCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.38,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -2, transition: { duration: 0.18 } }}
      className={`rounded-md intel-card ${glow ? "intel-card-glow" : ""} ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function TacticalTicker({
  items,
}: {
  items: Array<{ label: string; value: string; accent?: string }>;
}) {
  const loop = [...items, ...items];
  return (
    <div className="w-full overflow-hidden border-b border-[#242424] bg-[#080808]/95 py-1.5">
      <div className="flex w-max animate-ticker gap-8 whitespace-nowrap font-mono-tech text-[10px] tracking-wider">
        {loop.map((item, idx) => (
          <span key={`${item.label}-${idx}`} className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff8800]" />
            <span className="text-[#6b7280] uppercase">{item.label}</span>
            <span
              className="font-semibold"
              style={{ color: item.accent ?? "#ffffff" }}
            >
              {item.value}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

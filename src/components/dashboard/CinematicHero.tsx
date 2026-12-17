"use client";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { ArrowDown, ArrowRight, Compass } from "lucide-react";
import { GEO_BUNDLE, projectLatLng } from "@/components/map/MPGeoMap";
import { getPartyColor } from "@/lib/constituency-utils";
import type { Constituency } from "@/types/mp-intel";

const EASE = [0.16, 1, 0.3, 1] as const;

function CountUp({ value, delay = 0, duration = 1.6 }: { value: number; delay?: number; duration?: number }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? value : 0);
  const text = useTransform(() => Math.round(mv.get()).toLocaleString("en-IN"));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration, delay, ease: EASE });
    return () => controls.stop();
  }, [mv, value, delay, duration, reduce]);
  return <motion.span className="tabular">{text}</motion.span>;
}

interface HeroStat {
  label: string;
  value: number;
}

export function CinematicHero({
  constituencies,
  activeSeatNos,
  stats,
  dateLabel,
  lastActivity,
  sourceLabel,
  onExplore,
}: {
  constituencies: Constituency[];
  activeSeatNos: number[];
  stats: HeroStat[];
  dateLabel: string;
  lastActivity?: string;
  sourceLabel: string;
  onExplore: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });

  const textY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0]);
  const mapScale = useTransform(scrollYProgress, [0, 1], [1, 1.18]);
  const mapY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const shade = useTransform(scrollYProgress, [0, 1], [0, 0.65]);

  const byNo = useMemo(() => new Map(constituencies.map((c) => [c.no, c])), [constituencies]);
  const markers = useMemo(
    () =>
      activeSeatNos
        .map((no) => byNo.get(no))
        .filter((c): c is Constituency => Boolean(c))
        .map((c) => ({ no: c.no, name: c.name, ...projectLatLng(c.lat, c.lng) })),
    [activeSeatNos, byNo]
  );

  const drawDelay = (i: number) => 0.35 + (i % 26) * 0.035;
  const lines = ["230 seats.", "55 districts.", "One ground truth."];

  return (
    <section
      ref={ref}
      data-theme="dark"
      aria-label="Madhya Pradesh Ground Intelligence"
      className="relative -mx-4 -mt-5 mb-8 flex flex-col overflow-hidden bg-[#070d18] text-white sm:-mx-6 lg:-mx-8 lg:-mt-7"
      style={{ minHeight: "min(86vh, 780px)" }}
    >
      {/* Atmosphere */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 60% at 72% 45%, rgba(251,146,60,0.16), transparent 65%), radial-gradient(ellipse 60% 70% at 10% 100%, rgba(37,99,235,0.12), transparent 60%), linear-gradient(180deg, #0b1422 0%, #070d18 100%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />

      {/* Map stage */}
      <motion.div
        aria-hidden
        style={{ scale: mapScale, y: mapY }}
        className="pointer-events-none absolute inset-y-0 right-[-18%] flex w-[110%] items-center sm:right-[-8%] sm:w-[78%] lg:right-[-4%] lg:w-[66%]"
      >
        <svg viewBox={GEO_BUNDLE.viewBox} className="h-auto w-full">
          <defs>
            <filter id="hero-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g>
            {GEO_BUNDLE.assemblies.map((a, i) => {
              const seat = byNo.get(a.ac_no);
              return (
                <motion.path
                  key={a.ac_no}
                  d={a.d}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 0.22 }}
                  transition={{ duration: 1.2, delay: 1.5 + (i % 40) * 0.012, ease: "easeOut" }}
                  style={{ fill: getPartyColor(seat?.current_party), stroke: "none" }}
                />
              );
            })}
          </g>

          <g filter="url(#hero-glow)">
            {GEO_BUNDLE.districts.map((d, i) => (
              <motion.path
                key={d.name}
                d={d.d}
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  pathLength: { duration: 1.8, delay: drawDelay(i), ease: EASE },
                  opacity: { duration: 0.3, delay: drawDelay(i) },
                }}
                style={{ fill: "none", stroke: "rgba(253,186,116,0.75)", strokeWidth: 0.9, strokeLinejoin: "round" }}
              />
            ))}
          </g>

          <g>
            {markers.map((m, i) => (
              <g key={m.no}>
                {!reduce && (
                  <motion.circle
                    cx={m.x}
                    cy={m.y}
                    initial={{ r: 2, opacity: 0.9 }}
                    animate={{ r: 18, opacity: 0 }}
                    transition={{ duration: 1.6, delay: 2.3 + i * 0.12, ease: "easeOut" }}
                    style={{ fill: "none", stroke: "#fb923c", strokeWidth: 1.2 }}
                  />
                )}
                <motion.circle
                  cx={m.x}
                  cy={m.y}
                  r={3.4}
                  initial={reduce ? false : { opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", bounce: 0.35, visualDuration: 0.4, delay: 2.2 + i * 0.12 }}
                  style={{ fill: "#fb923c", stroke: "#fff7ed", strokeWidth: 1, transformBox: "fill-box", transformOrigin: "center" }}
                />
              </g>
            ))}
          </g>
        </svg>
      </motion.div>

      {/* Readability scrim + scroll shade */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(90deg, rgba(7,13,24,0.92) 0%, rgba(7,13,24,0.7) 38%, rgba(7,13,24,0) 70%)" }}
      />
      <motion.div aria-hidden style={{ opacity: shade }} className="pointer-events-none absolute inset-0 bg-[#070d18]" />

      {/* Copy */}
      <motion.div
        style={{ y: textY, opacity: textOpacity }}
        className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-5 pb-8 pt-12 sm:px-8 sm:pt-14 lg:px-12 lg:pt-16"
      >
        <div className="max-w-3xl">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-orange-300/90"
          >
            <span className="inline-flex items-center gap-2">
              <span className="h-px w-8 bg-orange-300/70" />
              Madhya Pradesh Ground Intelligence
            </span>
            <span className="text-white/40" suppressHydrationWarning>
              {dateLabel}
            </span>
          </motion.div>

          <h1 className="mt-6 text-[42px] font-extrabold leading-[0.98] tracking-[-0.035em] sm:text-[60px] lg:text-[72px]">
            {lines.map((line, i) => (
              <span key={line} className="-mb-[0.1em] block overflow-hidden pb-[0.16em]">
                <motion.span
                  className={`block ${i === lines.length - 1 ? "bg-gradient-to-r from-orange-300 via-orange-400 to-amber-200 bg-clip-text text-transparent" : ""}`}
                  initial={reduce ? false : { y: "110%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 1.1, delay: 0.25 + i * 0.14, ease: EASE }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.85, ease: EASE }}
            className="mt-6 max-w-lg text-[15px] leading-relaxed text-white/70 sm:text-[16.5px]"
          >
            The research desk for every Vidhan Sabha constituency in the state — mandates, ground issues, field visits and the stories they become.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.0, ease: EASE }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <motion.button
              type="button"
              onClick={onExplore}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-orange-400 px-5 text-[14px] font-semibold text-[#1c1206] shadow-[0_10px_30px_-10px_rgba(251,146,60,0.7)] transition-colors hover:bg-orange-300"
            >
              Explore the map <ArrowDown className="h-4 w-4" />
            </motion.button>
            <Link
              href="/constituencies"
              className="group inline-flex h-11 items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 text-[14px] font-semibold text-white backdrop-blur-sm transition-colors hover:border-white/30 hover:bg-white/10"
            >
              <Compass className="h-4 w-4" /> All constituencies
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        </div>

        {/* Stat rail */}
        <motion.dl
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1.3 }}
          className="mt-12 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-white/10 pt-6 sm:grid-cols-3 lg:mt-14 lg:grid-cols-6"
        >
          {stats.map((s, i) => (
            <div key={s.label}>
              <dt className="text-[11.5px] font-medium uppercase tracking-[0.1em] text-white/45">{s.label}</dt>
              <dd className="mt-1 text-[26px] font-bold leading-none tracking-tight text-white sm:text-[30px]">
                <CountUp value={s.value} delay={1.4 + i * 0.08} />
              </dd>
            </div>
          ))}
        </motion.dl>

        <div className="mt-6 flex items-center justify-between text-[12px] text-white/45">
          <span suppressHydrationWarning>
            {sourceLabel}
            {lastActivity ? ` · last activity ${lastActivity}` : ""}
          </span>
          {!reduce && (
            <motion.button
              type="button"
              onClick={onExplore}
              aria-label="Scroll to the overview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, y: [0, 5, 0] }}
              transition={{ opacity: { delay: 2.4, duration: 0.6 }, y: { delay: 2.4, duration: 1.6, repeat: 2, ease: "easeInOut" } }}
              className="hidden items-center gap-1.5 text-white/55 hover:text-white sm:inline-flex"
            >
              Scroll <ArrowDown className="h-3.5 w-3.5" />
            </motion.button>
          )}
        </div>
      </motion.div>
    </section>
  );
}

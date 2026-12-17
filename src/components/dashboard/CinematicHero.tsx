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

function CountUp({ value, delay = 0, duration = 1.8 }: { value: number; delay?: number; duration?: number }) {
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

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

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

  const textY = useTransform(scrollYProgress, [0, 1], [0, -160]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const mapScale = useTransform(scrollYProgress, [0, 1], [1, 1.22]);
  const mapY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const shade = useTransform(scrollYProgress, [0, 0.9], [0, 0.75]);

  const byNo = useMemo(() => new Map(constituencies.map((c) => [c.no, c])), [constituencies]);
  const markers = useMemo(
    () =>
      activeSeatNos
        .map((no) => byNo.get(no))
        .filter((c): c is Constituency => Boolean(c))
        .map((c) => ({ no: c.no, ...projectLatLng(c.lat, c.lng) })),
    [activeSeatNos, byNo]
  );

  const drawDelay = (i: number) => 0.5 + (i % 26) * 0.04;
  const lines: Array<{ text: string; accent?: boolean }> = [
    { text: "230 seats." },
    { text: "55 districts." },
    { text: "One ground truth.", accent: true },
  ];

  return (
    <section
      ref={ref}
      data-theme="dark"
      data-fullbleed
      aria-label="Madhya Pradesh Ground Intelligence"
      className="relative isolate -mx-4 -mt-5 mb-10 flex flex-col overflow-hidden bg-[#05090f] text-white sm:-mx-6 lg:-mx-8 lg:-mt-7"
      style={{ minHeight: "max(620px, calc(100svh - 56px))" }}
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 55% 65% at 70% 46%, rgba(251,146,60,0.20), transparent 70%), radial-gradient(ellipse 50% 60% at 0% 100%, rgba(37,99,235,0.14), transparent 65%), linear-gradient(180deg, #0a1322 0%, #05090f 100%)",
        }}
      />

      {/* Map stage: scroll parallax (outer) + intro camera push (inner) */}
      <div
        aria-hidden
        className="pointer-events-none absolute -z-10 left-[-35%] top-[3%] w-[170%] opacity-45 sm:left-[-10%] sm:w-[120%] md:left-auto md:right-[-12%] md:top-[44%] md:w-[80%] md:-translate-y-1/2 md:opacity-100 lg:right-[-6%] lg:w-[min(66%,150vh)] 2xl:right-[-2%] 2xl:w-[min(60%,150vh)]"
      >
        <motion.div style={{ scale: mapScale, y: mapY }}>
        <motion.div
          initial={reduce ? false : { scale: 1.14, opacity: 0, filter: "blur(6px)" }}
          animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: 2.8, ease: EASE }}
        >
          <svg viewBox={GEO_BUNDLE.viewBox} className="h-auto w-full overflow-visible">
            <defs>
              <filter id="hero-glow" x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="2.6" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <linearGradient id="hero-sweep" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#fdba74" stopOpacity="0" />
                <stop offset="0.5" stopColor="#fed7aa" stopOpacity="0.55" />
                <stop offset="1" stopColor="#fdba74" stopOpacity="0" />
              </linearGradient>
              <clipPath id="hero-state">
                {GEO_BUNDLE.districts.map((d) => (
                  <path key={d.name} d={d.d} />
                ))}
              </clipPath>
            </defs>

            <g>
              {GEO_BUNDLE.assemblies.map((a, i) => (
                <motion.path
                  key={a.ac_no}
                  d={a.d}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 0.2 }}
                  transition={{ duration: 1.4, delay: 1.6 + (i % 45) * 0.012, ease: "easeOut" }}
                  style={{ fill: getPartyColor(byNo.get(a.ac_no)?.current_party), stroke: "none" }}
                />
              ))}
            </g>

            <motion.g initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, delay: 1.9 }}>
              {GEO_BUNDLE.assemblies.map((a) => (
                <path key={a.ac_no} d={a.d} style={{ fill: "none", stroke: "rgba(255,237,213,0.12)", strokeWidth: 0.4 }} />
              ))}
            </motion.g>

            <g filter="url(#hero-glow)">
              {GEO_BUNDLE.districts.map((d, i) => (
                <motion.path
                  key={d.name}
                  d={d.d}
                  initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    pathLength: { duration: 2, delay: drawDelay(i), ease: EASE },
                    opacity: { duration: 0.4, delay: drawDelay(i) },
                  }}
                  style={{ fill: "none", stroke: "rgba(253,186,116,0.8)", strokeWidth: 0.9, strokeLinejoin: "round" }}
                />
              ))}
            </g>

            {!reduce && (
              <g clipPath="url(#hero-state)">
                <motion.rect
                  y={0}
                  width={220}
                  height={560}
                  initial={{ x: -260 }}
                  animate={{ x: 860 }}
                  transition={{ duration: 1.9, delay: 2.4, ease: [0.45, 0, 0.2, 1] }}
                  style={{ fill: "url(#hero-sweep)", mixBlendMode: "screen" }}
                />
              </g>
            )}

            <g>
              {markers.map((m, i) => (
                <g key={m.no}>
                  {!reduce && (
                    <motion.circle
                      cx={m.x}
                      cy={m.y}
                      initial={{ r: 2, opacity: 0.9 }}
                      animate={{ r: 20, opacity: 0 }}
                      transition={{ duration: 1.8, delay: 3.1 + i * 0.12, ease: "easeOut" }}
                      style={{ fill: "none", stroke: "#fb923c", strokeWidth: 1.2 }}
                    />
                  )}
                  <motion.circle
                    cx={m.x}
                    cy={m.y}
                    r={3.6}
                    initial={reduce ? false : { opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", bounce: 0.3, visualDuration: 0.45, delay: 3 + i * 0.12 }}
                    style={{ fill: "#fb923c", stroke: "#fff7ed", strokeWidth: 1, transformBox: "fill-box", transformOrigin: "center" }}
                  />
                </g>
              ))}
            </g>
          </svg>
        </motion.div>
        </motion.div>
      </div>

      {/* Scrims, vignette, grain */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 hidden md:block"
        style={{ background: "linear-gradient(90deg, rgba(5,9,15,0.95) 0%, rgba(5,9,15,0.78) 30%, rgba(5,9,15,0.2) 58%, rgba(5,9,15,0) 75%)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 md:hidden"
        style={{ background: "linear-gradient(180deg, rgba(5,9,15,0.35) 0%, rgba(5,9,15,0.85) 55%, rgba(5,9,15,0.98) 100%)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[40%]"
        style={{ background: "linear-gradient(0deg, rgba(5,9,15,0.98) 0%, rgba(5,9,15,0.88) 45%, rgba(5,9,15,0) 100%)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{ background: "radial-gradient(ellipse 120% 90% at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)" }}
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <motion.div aria-hidden style={{ opacity: shade }} className="pointer-events-none absolute inset-0 z-0 bg-[#05090f]" />

      {/* Copy */}
      <motion.div
        style={{ y: textY, opacity: textOpacity }}
        className="relative z-10 mx-auto flex w-full max-w-[1680px] flex-1 flex-col px-[clamp(1.25rem,4vw,4.5rem)] pb-[clamp(1.5rem,3vh,2.5rem)] pt-[clamp(2.5rem,9vh,7rem)]"
      >
        <div className="max-w-[min(100%,64rem)]">
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-orange-300/90 sm:text-[12px]"
          >
            <span className="inline-flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-orange-400" />
              Madhya Pradesh Ground Intelligence
            </span>
            <span className="text-white/35" suppressHydrationWarning>
              {dateLabel}
            </span>
          </motion.div>

          <h1
            className="mt-[clamp(1.25rem,3vh,2rem)] font-extrabold tracking-[-0.04em]"
            style={{ fontSize: "clamp(2.6rem, 1rem + 4.9vw, 6.75rem)", lineHeight: 1 }}
          >
            {lines.map((line, i) => (
              <span key={line.text} className="-mb-[0.2em] block overflow-hidden pb-[0.2em]">
                <motion.span
                  className="block"
                  initial={reduce ? false : { y: "115%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 1.2, delay: 0.3 + i * 0.15, ease: EASE }}
                >
                  {line.accent ? (
                    <span className="-mb-[0.18em] inline-block bg-gradient-to-r from-orange-300 via-orange-400 to-amber-200 bg-clip-text pb-[0.18em] pr-[0.04em] text-transparent">
                      {line.text}
                    </span>
                  ) : (
                    line.text
                  )}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.95, ease: EASE }}
            className="mt-[clamp(1.25rem,3vh,2rem)] max-w-[34rem] text-white/70"
            style={{ fontSize: "clamp(0.95rem, 0.85rem + 0.35vw, 1.2rem)", lineHeight: 1.6 }}
          >
            The research desk for every Vidhan Sabha constituency in the state — mandates, ground issues, field visits and the stories they become.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.1, ease: EASE }}
            className="mt-[clamp(1.5rem,4vh,2.75rem)] flex flex-wrap items-center gap-3"
          >
            <motion.button
              type="button"
              onClick={onExplore}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-orange-400 px-6 text-[14.5px] font-semibold text-[#1c1206] shadow-[0_12px_40px_-12px_rgba(251,146,60,0.8)] transition-colors hover:bg-orange-300"
            >
              Explore the map <ArrowDown className="h-4 w-4" />
            </motion.button>
            <Link
              href="/constituencies"
              className="group inline-flex h-12 items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-6 text-[14.5px] font-semibold text-white backdrop-blur-sm transition-colors hover:border-white/30 hover:bg-white/10"
            >
              <Compass className="h-4 w-4" /> All constituencies
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>
        </div>

        <div className="mt-auto pt-[clamp(2.5rem,7vh,5rem)]">
          <motion.dl
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.5, ease: EASE }}
            className="grid grid-cols-2 gap-x-6 gap-y-6 border-t border-white/10 pt-6 sm:grid-cols-3 xl:grid-cols-6"
          >
            {stats.map((s, i) => (
              <div key={s.label} className="min-w-0">
                <dt className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-white/45">{s.label}</dt>
                <dd className="mt-1.5 font-bold leading-none tracking-tight text-white" style={{ fontSize: "clamp(1.6rem, 1.2rem + 1vw, 2.4rem)" }}>
                  <CountUp value={s.value} delay={1.6 + i * 0.08} />
                </dd>
              </div>
            ))}
          </motion.dl>

          <div className="mt-6 flex items-center justify-between gap-4 text-[12px] text-white/45">
            <span suppressHydrationWarning className="truncate">
              {sourceLabel}
              {lastActivity ? ` · last activity ${lastActivity}` : ""}
            </span>
            <motion.button
              type="button"
              onClick={onExplore}
              aria-label="Scroll to the overview"
              initial={reduce ? false : { opacity: 0 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: [0, 5, 0] }}
              transition={{ opacity: { delay: 2.6, duration: 0.6 }, y: { delay: 2.6, duration: 1.6, repeat: 2, ease: "easeInOut" } }}
              className="hidden shrink-0 items-center gap-1.5 text-white/55 transition-colors hover:text-white sm:inline-flex"
            >
              Scroll <ArrowDown className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

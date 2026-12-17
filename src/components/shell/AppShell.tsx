"use client";

import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { TacticalTicker } from "@/components/ui/MotionPrimitives";
import {
  Activity,
  AlertTriangle,
  Archive,
  Clapperboard,
  Compass,
  Database,
  FileText,
  MapPin,
  Menu,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { Constituency } from "@/types/mp-intel";

interface AppShellProps {
  children: React.ReactNode;
  sourceMode: "supabase" | "local-seed";
  constituencies?: Constituency[];
  counts?: {
    constituencies: number;
    issues: number;
    stories: number;
    visits: number;
    evidence: number;
    episodes: number;
  };
  onSelectConstituency?: (constituency: Constituency) => void;
}

const NAV_ITEMS = [
  { href: "/", label: "Command Overview", icon: Activity, badgeKey: null, hour: "H1" },
  {
    href: "/constituencies",
    label: "Constituency Explorer",
    icon: Compass,
    badgeKey: "constituencies" as const,
    hour: "H2",
  },
  {
    href: "/issues",
    label: "Issue Tracker",
    icon: AlertTriangle,
    badgeKey: "issues" as const,
    hour: "H3",
  },
  {
    href: "/stories",
    label: "Story Finder",
    icon: Sparkles,
    badgeKey: "stories" as const,
    hour: "H3",
  },
  {
    href: "/visits",
    label: "Ground Visit Planner",
    icon: MapPin,
    badgeKey: "visits" as const,
    hour: "H4",
  },
  {
    href: "/evidence",
    label: "Evidence Vault",
    icon: Archive,
    badgeKey: "evidence" as const,
    hour: "H3",
  },
  {
    href: "/pipeline",
    label: "Episode Pipeline",
    icon: Clapperboard,
    badgeKey: "episodes" as const,
    hour: "H5",
  },
];

export function AppShell({
  children,
  sourceMode,
  constituencies = [],
  counts = {
    constituencies: 230,
    issues: 0,
    stories: 0,
    visits: 0,
    evidence: 0,
    episodes: 0,
  },
  onSelectConstituency,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");

  const searchHits = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];
    return constituencies
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.primary_district.toLowerCase().includes(q) ||
          c.current_mla.toLowerCase().includes(q) ||
          String(c.no) === q
      )
      .slice(0, 7);
  }, [constituencies, quickQuery]);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0a0a0a] border-r border-[#242424]">
      {/* Brand Block */}
      <div className="px-4 py-5 border-b border-[#242424]">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-8 w-8 rounded-md bg-[#ff8800]/15 border border-[#ff8800]/50 flex items-center justify-center text-[#ff8800] font-mono-tech text-xs font-bold">
              MP
            </div>
            <div>
              <div className="font-display text-sm font-bold tracking-wide text-white group-hover:text-[#ff8800] transition-colors">
                GROUND INTEL
              </div>
              <div className="font-mono-tech text-[10px] tracking-widest text-[#8a8a8a] uppercase">
                230 VIDHAN SABHA OPS
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1 text-[#8a8a8a] hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-2 pb-2 font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#545454]">
          Modules
        </div>
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          const badgeVal = item.badgeKey ? counts[item.badgeKey] : null;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`relative flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium transition-colors border ${
                active
                  ? "text-white border-[#ff8800]/50"
                  : "text-[#9ca3af] border-transparent hover:bg-[#141414] hover:text-white"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-md bg-[#ff8800]/12 -z-0"
                />
              )}
              <span className="relative z-10 flex items-center gap-2.5">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? "text-[#ff8800]" : "text-[#6b7280]"
                  }`}
                />
                <span>{item.label}</span>
              </span>
              <span className="relative z-10 flex items-center gap-1.5">
                {badgeVal !== null && (
                  <span
                    className={`font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${
                      active
                        ? "bg-[#ff8800]/20 text-[#ff8800]"
                        : "bg-[#1a1a1a] text-[#8a8a8a]"
                    }`}
                  >
                    {badgeVal}
                  </span>
                )}
              </span>
            </Link>
          );
        })}

        {/* Execution Roadmap Status */}
        <div className="pt-6 px-2">
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#545454] mb-2">
            MVP Build Plan
          </div>
          <div className="rounded-md border border-[#242424] bg-[#111111] p-3 space-y-2 font-mono-tech text-[11px]">
            <div className="flex items-center justify-between text-[#22c55e]">
              <span>H1 · Setup &amp; Layout</span>
              <span>DONE</span>
            </div>
            <div className="flex items-center justify-between text-[#22c55e]">
              <span>H2 · 230 Profiles</span>
              <span>DONE</span>
            </div>
            <div className="flex items-center justify-between text-[#22c55e]">
              <span>H3 · Issues &amp; Stories</span>
              <span>DONE</span>
            </div>
            <div className="flex items-center justify-between text-[#22c55e]">
              <span>H4 · Field Map</span>
              <span>DONE</span>
            </div>
            <div className="flex items-center justify-between text-[#22c55e]">
              <span>H5 · Episode Board</span>
              <span>DONE</span>
            </div>
            <div className="flex items-center justify-between text-white border-t border-[#1e1e1e] pt-1.5">
              <span>H6 · Seed &amp; Deploy</span>
              <span className="text-[#22c55e]">READY</span>
            </div>
          </div>
        </div>
      </nav>

      {/* Footer Status */}
      <div className="p-3 border-t border-[#242424] space-y-2">
        <div className="rounded-md border border-[#242424] bg-[#111111] p-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-wider text-[#8a8a8a]">
              <Database className="h-3.5 w-3.5 text-[#ff8800]" />
              Data Engine
            </span>
            <span
              className={`font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${
                sourceMode === "supabase"
                  ? "bg-[#22c55e]/15 text-[#22c55e]"
                  : "bg-[#ff8800]/15 text-[#ff8800]"
              }`}
            >
              {sourceMode === "supabase" ? "SUPABASE LIVE" : "LOCAL SEED"}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-[#6b7280] leading-snug">
            {sourceMode === "supabase"
              ? "Synced with Supabase PostgreSQL tables."
              : "230 seats + coords + MLA data loaded locally. Add .env.local to sync Supabase."}
          </p>
        </div>
        <div className="flex items-center justify-between px-1 font-mono-tech text-[10px] text-[#545454]">
          <span className="flex items-center gap-1">
            <FileText className="h-3 w-3" /> LGD Dec 2026
          </span>
          <span>55 DIST · 29 LS</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#0d0d0d] text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Backdrop"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-black/70 backdrop-blur-xs"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-[#242424] bg-[#0a0a0a]/90 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl relative">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded border border-[#242424] text-[#8a8a8a] hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Quick jump: seat #, name, district, or MLA..."
                className="w-full h-9 rounded-md border border-[#242424] bg-[#111111] pl-9 pr-3 text-xs text-white placeholder:text-[#545454] focus:outline-none focus:border-[#ff8800] font-mono-tech"
              />
              <AnimatePresence>
                {searchHits.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 right-0 top-10 rounded-md border border-[#242424] bg-[#111111] shadow-2xl overflow-hidden z-50"
                  >
                    {searchHits.map((c) => (
                      <button
                        key={c.no}
                        type="button"
                        onClick={() => {
                          setQuickQuery("");
                          if (onSelectConstituency) {
                            onSelectConstituency(c);
                          } else {
                            router.push(`/constituencies/${c.no}`);
                          }
                        }}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-[#1a1a1a] flex items-center justify-between border-b border-[#1c1c1c] last:border-0"
                      >
                        <div>
                          <span className="font-mono-tech text-[#ff8800] mr-2">
                            #{c.no}
                          </span>
                          <span className="font-medium text-white">
                            {c.name}
                          </span>
                          <span className="text-[#8a8a8a] ml-2">
                            {c.primary_district}
                          </span>
                        </div>
                        <span className="font-mono-tech text-[10px] text-[#8a8a8a]">
                          {c.current_mla} ({c.current_party})
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 font-mono-tech text-[11px]">
            <span className="px-2 py-1 rounded border border-[#242424] bg-[#111111] text-[#8a8a8a]">
              STATE: <span className="text-white">MADHYA PRADESH</span>
            </span>
            <span className="px-2 py-1 rounded border border-[#22c55e]/40 bg-[#22c55e]/10 text-[#22c55e]">
              MVP READY · 230 SEATS
            </span>
          </div>
        </header>

        <TacticalTicker
          items={[
            { label: "Vidhan Sabha", value: `${counts.constituencies} Seats`, accent: "#ff8800" },
            { label: "Mandate", value: "165 BJP · 64 INC · 1 BAP", accent: "#38bdf8" },
            { label: "LGD Grid", value: "55 Districts · 29 Lok Sabha · 57,502 Villages" },
            { label: "Ground Issues", value: `${counts.issues} Active`, accent: "#ef4444" },
            { label: "Story Leads", value: `${counts.stories} Tracked`, accent: "#38bdf8" },
            { label: "Field Visits", value: `${counts.visits} Scheduled`, accent: "#22c55e" },
            { label: "Pipeline", value: `${counts.episodes} Episodes`, accent: "#ff8800" },
          ]}
        />

        <motion.main
          key={pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="flex-1 bg-intel-grid p-4 lg:p-6"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}

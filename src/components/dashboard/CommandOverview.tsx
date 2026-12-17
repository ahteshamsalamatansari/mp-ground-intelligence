"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Clapperboard,
  Compass,
  FileText,
  Info,
  Map as MapIcon,
  MapPin,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { MPGeoMap } from "@/components/map/MPGeoMap";
import { CinematicHero } from "@/components/dashboard/CinematicHero";
import { CREATE_ACTIONS } from "@/components/shell/nav-config";
import { AnimatedCounter, staggerContainer, staggerItem } from "@/components/ui/MotionPrimitives";
import {
  Badge,
  EmptyState,
  PRIORITY_TONE,
  SEVERITY_TONE,
  STAGE_TONE,
  SectionCard,
  SourceModeBadge,
  StatCard,
  VISIT_STATUS_TONE,
} from "@/components/ui/primitives";
import { getPartyBg, getPartyColor } from "@/lib/constituency-utils";
import { useOpsData } from "@/lib/hooks/useOpsData";
import type { Constituency, DashboardSnapshot, EpisodeStage } from "@/types/mp-intel";

interface CommandOverviewProps {
  snapshot: DashboardSnapshot;
}

const EPISODE_STAGES: EpisodeStage[] = ["Research", "Script", "Shoot", "Edit", "Published"];
const SEVERITY_RANK: Record<string, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 };

function localIsoDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function relativeTime(iso: string) {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "";
  const diff = Date.now() - t;
  const day = 86400000;
  if (diff < 0) {
    const days = Math.ceil(-diff / day);
    return days <= 1 ? "tomorrow" : `in ${days} days`;
  }
  if (diff < 3600000) return `${Math.max(1, Math.round(diff / 60000))} min ago`;
  if (diff < day) return `${Math.round(diff / 3600000)} h ago`;
  const days = Math.round(diff / day);
  if (days < 30) return `${days} d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function shortDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function CommandOverview({ snapshot }: CommandOverviewProps) {
  const { issues, stories, visits, evidence, episodes } = useOpsData(snapshot);

  const [selectedParty, setSelectedParty] = useState("ALL");
  const [selectedReservation, setSelectedReservation] = useState("ALL");
  const [selectedDivision, setSelectedDivision] = useState("ALL");
  const [seatQuery, setSeatQuery] = useState("");
  const [inspectedSeat, setInspectedSeat] = useState<Constituency | null>(null);

  const today = localIsoDate();

  const activeOpsSeats = useMemo(() => {
    const set = new Set<number>();
    for (const list of [issues, stories, visits, episodes, evidence]) list.forEach((x) => set.add(x.constituency_no));
    return set;
  }, [issues, stories, visits, episodes, evidence]);

  const stats = useMemo(() => {
    const cs = snapshot.constituencies;
    const res: Record<string, number> = {};
    const party: Record<string, number> = {};
    const divisions = new Set<string>();
    for (const c of cs) {
      res[c.reserved_for] = (res[c.reserved_for] ?? 0) + 1;
      party[c.current_party] = (party[c.current_party] ?? 0) + 1;
      if (c.division) divisions.add(c.division);
    }
    const divisionList = Array.from(divisions).sort();
    const seatsByDivision = new Map(divisionList.map((d) => [d, cs.filter((c) => c.division === d).length]));
    const maxDivision = Math.max(1, ...seatsByDivision.values());
    return { res, party, divisions: divisionList, seatsByDivision, maxDivision };
  }, [snapshot.constituencies]);

  const ops = useMemo(() => {
    const openIssues = issues.filter((i) => i.status !== "Resolved");
    const critical = openIssues.filter((i) => i.severity === "Critical").length;
    const completedVisits = visits.filter((v) => v.status === "Completed").length;
    const upcoming = visits
      .filter((v) => (v.status === "Planned" || v.status === "In Field") && v.visit_date >= today)
      .sort((a, b) => a.visit_date.localeCompare(b.visit_date));
    const inProduction = episodes.filter((e) => e.stage !== "Published").length;
    const published = episodes.length - inProduction;
    const greenlit = stories.filter((s) => s.status === "Greenlit").length;
    const stageCounts = EPISODE_STAGES.map((s) => ({ stage: s, n: episodes.filter((e) => e.stage === s).length }));
    return { openIssues, critical, completedVisits, upcoming, inProduction, published, greenlit, stageCounts };
  }, [issues, visits, episodes, stories, today]);

  const activity = useMemo(() => {
    type Ev = { key: string; at: string; icon: typeof AlertTriangle; verb: string; title: string; href: string; seat: string };
    const evs: Ev[] = [];
    issues.forEach((i) => i.created_at && evs.push({ key: `i-${i.id}`, at: i.created_at, icon: AlertTriangle, verb: "Issue logged", title: i.title, href: "/issues", seat: i.constituency_name }));
    stories.forEach((s) => s.created_at && evs.push({ key: `s-${s.id}`, at: s.created_at, icon: Sparkles, verb: "Story lead added", title: s.title, href: "/stories", seat: s.constituency_name }));
    evidence.forEach((e) => e.captured_at && evs.push({ key: `e-${e.id}`, at: e.captured_at, icon: Archive, verb: "Evidence captured", title: e.title, href: "/evidence", seat: e.constituency_name }));
    episodes.forEach((e) => e.updated_at && evs.push({ key: `p-${e.id}`, at: e.updated_at, icon: Clapperboard, verb: `Episode updated · ${e.stage}`, title: e.title, href: "/pipeline", seat: e.constituency_name }));
    return evs
      .filter((e) => Number.isFinite(new Date(e.at).getTime()))
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 8);
  }, [issues, stories, evidence, episodes]);

  const lastUpdated = activity[0]?.at;

  const seatHits = useMemo(() => {
    const q = seatQuery.trim().toLowerCase();
    if (!q) return [];
    return snapshot.constituencies
      .filter((c) => String(c.no) === q || c.name.toLowerCase().includes(q) || c.primary_district.toLowerCase().includes(q) || c.current_mla.toLowerCase().includes(q))
      .slice(0, 6);
  }, [seatQuery, snapshot.constituencies]);

  const seatOps = useMemo(() => {
    if (!inspectedSeat) return null;
    const no = inspectedSeat.no;
    return {
      issues: issues.filter((i) => i.constituency_no === no).length,
      stories: stories.filter((s) => s.constituency_no === no).length,
      visits: visits.filter((v) => v.constituency_no === no).length,
      episodes: episodes.filter((e) => e.constituency_no === no).length,
    };
  }, [inspectedSeat, issues, stories, visits, episodes]);

  const overviewRef = useRef<HTMLDivElement>(null);
  const totalVillages = useMemo(() => snapshot.districts.reduce((sum, d) => sum + d.villages_count, 0), [snapshot.districts]);

  const flaggedChecks = snapshot.constituencies.filter((c) => c.data_check).length;
  const totalEpisodes = Math.max(1, episodes.length);

  return (
    <div>
      {/* A — Cinematic hero */}
      <CinematicHero
        constituencies={snapshot.constituencies}
        activeSeatNos={Array.from(activeOpsSeats)}
        dateLabel={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        lastActivity={lastUpdated ? relativeTime(lastUpdated) : undefined}
        sourceLabel={snapshot.sourceMode === "supabase" ? "Live from Supabase" : "Local data · browser storage"}
        onExplore={() => overviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
        stats={[
          { label: "Assembly seats", value: snapshot.constituencies.length },
          { label: "Districts", value: snapshot.districts.length },
          { label: "Lok Sabha seats", value: snapshot.lokSabhaSeats.length },
          { label: "Villages (LGD)", value: totalVillages },
          { label: "Open issues", value: ops.openIssues.length },
          { label: "Seats with activity", value: activeOpsSeats.size },
        ]}
      />

      <div className="mx-auto max-w-[1440px] space-y-6">
      <div ref={overviewRef} className="flex scroll-mt-20 flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="eyebrow mb-1.5">Workspace</div>
          <h2 className="text-[26px] font-bold leading-tight tracking-tight text-fg">Overview</h2>
          <p className="mt-1 max-w-2xl text-[13.5px] text-fg-muted">What is being tracked, verified, visited and produced right now.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SourceModeBadge mode={snapshot.sourceMode} />
          <Link href="/issues?new=1" className="btn btn-primary">
            <Plus className="h-4 w-4" /> Log issue
          </Link>
        </div>
      </div>

      {/* B — KPI cards */}
      <motion.section variants={staggerContainer} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" aria-label="Key figures">
        {[
          {
            label: "Assembly constituencies",
            value: <AnimatedCounter value={snapshot.constituencies.length} />,
            context: `GEN ${stats.res.General ?? 0} · SC ${stats.res.SC ?? 0} · ST ${stats.res.ST ?? 0}`,
            icon: Compass,
          },
          {
            label: "Districts",
            value: <AnimatedCounter value={snapshot.districts.length} />,
            context: `${stats.divisions.length} divisions · ${snapshot.lokSabhaSeats.length} Lok Sabha seats`,
            icon: MapIcon,
          },
          {
            label: "Tracked issues",
            value: <AnimatedCounter value={issues.length} />,
            context: `${ops.openIssues.length} unresolved · ${ops.critical} critical`,
            icon: AlertTriangle,
            accent: ops.critical > 0,
          },
          {
            label: "Story leads",
            value: <AnimatedCounter value={stories.length} />,
            context: `${ops.greenlit} greenlit`,
            icon: Sparkles,
          },
          {
            label: "Completed visits",
            value: <AnimatedCounter value={ops.completedVisits} />,
            context: `${ops.upcoming.length} upcoming of ${visits.length} total`,
            icon: MapPin,
          },
          {
            label: "Episodes in production",
            value: <AnimatedCounter value={ops.inProduction} />,
            context: `${ops.published} published`,
            icon: Clapperboard,
          },
        ].map((k) => (
          <motion.div key={k.label} variants={staggerItem}>
            <StatCard label={k.label} value={k.value} context={k.context} icon={k.icon} accent={k.accent} />
          </motion.div>
        ))}
      </motion.section>

      {/* C — Map */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard
          className="xl:col-span-8"
          title="Madhya Pradesh"
          description="Assembly constituency boundaries. Select a seat to inspect it."
          icon={MapIcon}
        >
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <input
                type="search"
                value={seatQuery}
                onChange={(e) => setSeatQuery(e.target.value)}
                placeholder="Find a seat, district or MLA…"
                aria-label="Find a constituency on the map"
                className="field"
              />
              <AnimatePresence>
                {seatHits.length > 0 && (
                  <motion.ul
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -2 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 right-0 top-10 z-30 overflow-hidden rounded-lg border border-line bg-surface p-1 shadow-pop"
                  >
                    {seatHits.map((c) => (
                      <li key={c.no}>
                        <button
                          type="button"
                          onClick={() => {
                            setInspectedSeat(c);
                            setSeatQuery("");
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-surface-2"
                        >
                          <span>
                            <span className="text-fg-subtle tabular">AC {c.no}</span> <span className="font-medium text-fg">{c.name}</span>
                          </span>
                          <span className="text-[12px] text-fg-muted">{c.primary_district}</span>
                        </button>
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
            <select aria-label="Party" value={selectedParty} onChange={(e) => setSelectedParty(e.target.value)} className="field w-auto">
              <option value="ALL">All parties</option>
              {Object.keys(stats.party)
                .sort()
                .map((p) => (
                  <option key={p} value={p}>
                    {p} ({stats.party[p]})
                  </option>
                ))}
            </select>
            <select aria-label="Reservation" value={selectedReservation} onChange={(e) => setSelectedReservation(e.target.value)} className="field w-auto">
              <option value="ALL">All categories</option>
              {(["General", "SC", "ST"] as const).map((r) => (
                <option key={r} value={r}>
                  {r} ({stats.res[r] ?? 0})
                </option>
              ))}
            </select>
            <select aria-label="Division" value={selectedDivision} onChange={(e) => setSelectedDivision(e.target.value)} className="field w-auto">
              <option value="ALL">All divisions</option>
              {stats.divisions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <MPGeoMap
            constituencies={snapshot.constituencies}
            selectedParty={selectedParty}
            selectedReservation={selectedReservation}
            selectedDivision={selectedDivision}
            inspectedSeat={inspectedSeat}
            activeOpsSeats={activeOpsSeats}
            onSelectSeat={setInspectedSeat}
            heightClass="h-[340px] sm:h-[460px]"
          />
          <p className="mt-2 text-[11.5px] text-fg-subtle">
            Boundaries: 226 assembly polygons and 52 district outlines from public GeoJSON (pre-2023). Indore-2 to Indore-5 are shown as points; Maihar, Mauganj and Pandhurna districts are not yet outlined.
          </p>
        </SectionCard>

        <div className="xl:col-span-4">
          <AnimatePresence mode="wait" initial={false}>
            {inspectedSeat ? (
              <motion.div
                key={inspectedSeat.no}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="card h-full overflow-hidden"
              >
                <div className="border-b border-line p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="accent">AC {inspectedSeat.no}</Badge>
                        <Badge>{inspectedSeat.reserved_for}</Badge>
                        {inspectedSeat.division && <Badge>{inspectedSeat.division} division</Badge>}
                      </div>
                      <h3 className="mt-2 text-[20px] font-bold tracking-tight text-fg">{inspectedSeat.name}</h3>
                      <p className="text-[12.5px] text-fg-muted">
                        {inspectedSeat.districts.join(", ")} · Lok Sabha {inspectedSeat.lok_sabha_name}
                      </p>
                    </div>
                    <button type="button" onClick={() => setInspectedSeat(null)} className="btn btn-ghost btn-icon btn-sm" aria-label="Clear selection">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-px bg-line">
                  {[
                    {
                      k: "Sitting MLA",
                      v: (
                        <>
                          {inspectedSeat.current_mla}{" "}
                          <span className="badge" style={{ color: getPartyColor(inspectedSeat.current_party), background: getPartyBg(inspectedSeat.current_party) }}>
                            {inspectedSeat.current_party}
                          </span>
                        </>
                      ),
                    },
                    { k: "2023 margin", v: inspectedSeat.margin_2023?.toLocaleString("en-IN") ?? "—" },
                    { k: "Electorate 2023", v: inspectedSeat.electorate_2023?.toLocaleString("en-IN") ?? "—" },
                    { k: "Est. turnout", v: inspectedSeat.est_turnout_pct_2023 ? `${inspectedSeat.est_turnout_pct_2023}%` : "—" },
                    { k: "Villages (LGD)", v: inspectedSeat.villages_count.toLocaleString("en-IN") },
                    { k: "Urban wards", v: inspectedSeat.urban_wards_count.toLocaleString("en-IN") },
                  ].map((row) => (
                    <div key={row.k} className="bg-surface px-4 py-2.5">
                      <dt className="text-[11.5px] text-fg-muted">{row.k}</dt>
                      <dd className="mt-0.5 text-[13.5px] font-semibold text-fg tabular">{row.v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="space-y-3 p-4">
                  {seatOps && (
                    <div className="grid grid-cols-4 gap-2 text-center">
                      {[
                        { l: "Issues", n: seatOps.issues },
                        { l: "Stories", n: seatOps.stories },
                        { l: "Visits", n: seatOps.visits },
                        { l: "Episodes", n: seatOps.episodes },
                      ].map((x) => (
                        <div key={x.l} className="well py-2">
                          <div className="text-[16px] font-bold text-fg tabular">{x.n}</div>
                          <div className="text-[11px] text-fg-muted">{x.l}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {inspectedSeat.by_election_note && (
                    <p className="flex gap-2 rounded-lg bg-info/8 p-2.5 text-[12px] text-info-ink">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {inspectedSeat.by_election_note}
                    </p>
                  )}
                  <Link href={`/constituencies/${inspectedSeat.no}`} className="btn btn-primary w-full">
                    Open constituency dossier <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="card flex h-full flex-col p-4"
              >
                <h3 className="text-[15px] font-semibold text-fg">Sitting mandate</h3>
                <p className="mt-0.5 text-[12px] text-fg-muted">Current party of each seat, including post-2023 by-elections.</p>
                <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-surface-2">
                  {Object.entries(stats.party)
                    .sort((a, b) => b[1] - a[1])
                    .map(([p, n], i) => (
                      <motion.div
                        key={p}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.5, delay: 0.1 + i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                        style={{ width: `${(n / snapshot.constituencies.length) * 100}%`, background: getPartyColor(p), transformOrigin: "left" }}
                      />
                    ))}
                </div>
                <ul className="mt-3 space-y-1.5">
                  {Object.entries(stats.party)
                    .sort((a, b) => b[1] - a[1])
                    .map(([p, n]) => (
                      <li key={p} className="flex items-center justify-between text-[13px]">
                        <span className="inline-flex items-center gap-2 text-fg">
                          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: getPartyColor(p) }} /> {p}
                        </span>
                        <span className="font-semibold text-fg tabular">{n}</span>
                      </li>
                    ))}
                </ul>
                <div className="mt-5 border-t border-line pt-4">
                  <h4 className="text-[13px] font-semibold text-fg">Seats by division</h4>
                  <ul className="mt-2 space-y-1">
                    {stats.divisions.map((d) => {
                      const n = stats.seatsByDivision.get(d) ?? 0;
                      const active = selectedDivision === d;
                      return (
                        <li key={d}>
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelectedDivision(active ? "ALL" : d)}
                            className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-[12.5px] transition-colors ${active ? "bg-accent/12 text-accent-ink" : "text-fg-muted hover:bg-surface-2 hover:text-fg"}`}
                          >
                            <span className="w-24 truncate text-left">{d}</span>
                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                              <span className="block h-full rounded-full bg-fg-subtle" style={{ width: `${(n / stats.maxDivision) * 100}%` }} />
                            </span>
                            <span className="w-6 text-right tabular">{n}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <p className="mt-auto pt-4 text-[12px] text-fg-subtle">Select a seat on the map to inspect it.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* D — Ground intelligence */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4" aria-label="Ground intelligence">
        <SectionCard
          title="Active issues"
          icon={AlertTriangle}
          bodyClassName="p-2"
          actions={
            <Link href="/issues" className="text-[12px] font-medium text-accent-ink hover:underline">
              All
            </Link>
          }
        >
          {ops.openIssues.length === 0 ? (
            <p className="p-3 text-[13px] text-fg-muted">No unresolved issues.</p>
          ) : (
            <ul>
              {[...ops.openIssues]
                .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity])
                .slice(0, 4)
                .map((i) => (
                  <li key={i.id} className="rounded-lg px-2 py-2 hover:bg-surface-hover">
                    <div className="flex items-center gap-2">
                      <Badge tone={SEVERITY_TONE[i.severity]} dot>
                        {i.severity}
                      </Badge>
                      <span className="truncate text-[11.5px] text-fg-muted">{i.constituency_name}</span>
                    </div>
                    <div className="mt-1 line-clamp-2 text-[13px] font-medium leading-snug text-fg">{i.title}</div>
                  </li>
                ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Recent story leads"
          icon={Sparkles}
          bodyClassName="p-2"
          actions={
            <Link href="/stories" className="text-[12px] font-medium text-accent-ink hover:underline">
              All
            </Link>
          }
        >
          {stories.length === 0 ? (
            <p className="p-3 text-[13px] text-fg-muted">No story leads yet.</p>
          ) : (
            <ul>
              {[...stories]
                .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))
                .slice(0, 4)
                .map((s) => (
                  <li key={s.id} className="rounded-lg px-2 py-2 hover:bg-surface-hover">
                    <div className="flex items-center gap-2">
                      <Badge tone={PRIORITY_TONE[s.priority]}>{s.priority}</Badge>
                      <span className="truncate text-[11.5px] text-fg-muted">
                        {s.status} · {s.constituency_name}
                      </span>
                    </div>
                    <div className="mt-1 line-clamp-2 text-[13px] font-medium leading-snug text-fg">{s.title}</div>
                  </li>
                ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Upcoming visits"
          icon={CalendarClock}
          bodyClassName="p-2"
          actions={
            <Link href="/visits" className="text-[12px] font-medium text-accent-ink hover:underline">
              All
            </Link>
          }
        >
          {ops.upcoming.length === 0 ? (
            <p className="p-3 text-[13px] text-fg-muted">Nothing scheduled from today onward.</p>
          ) : (
            <ul>
              {ops.upcoming.slice(0, 4).map((v) => (
                <li key={v.id} className="flex gap-3 rounded-lg px-2 py-2 hover:bg-surface-hover">
                  <div className="w-11 shrink-0 rounded-md border border-line bg-surface-2 py-1 text-center">
                    <div className="text-[10px] font-semibold uppercase text-fg-muted" suppressHydrationWarning>
                      {shortDate(v.visit_date).split(" ")[2] ?? ""}
                    </div>
                    <div className="text-[15px] font-bold leading-none text-fg tabular">{Number(v.visit_date.slice(8, 10))}</div>
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium text-fg">{v.location_name}</div>
                    <div className="flex items-center gap-1.5 text-[11.5px] text-fg-muted">
                      <Badge tone={VISIT_STATUS_TONE[v.status]}>{v.status}</Badge>
                      <span className="truncate">{v.constituency_name}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Production status"
          icon={Clapperboard}
          actions={
            <Link href="/pipeline" className="text-[12px] font-medium text-accent-ink hover:underline">
              Board
            </Link>
          }
        >
          {episodes.length === 0 ? (
            <p className="text-[13px] text-fg-muted">No episodes in the pipeline.</p>
          ) : (
            <ul className="space-y-2.5">
              {ops.stageCounts.map(({ stage, n }, i) => (
                <li key={stage}>
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-fg-muted">{stage}</span>
                    <span className="font-semibold text-fg tabular">{n}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: n / totalEpisodes }}
                      transition={{ duration: 0.5, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                      style={{ transformOrigin: "left" }}
                      className={`h-full rounded-full ${STAGE_TONE[stage] === "success" ? "bg-success" : STAGE_TONE[stage] === "accent" ? "bg-accent" : STAGE_TONE[stage] === "warning" ? "bg-warning" : STAGE_TONE[stage] === "info" ? "bg-info" : "bg-fg-subtle"}`}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </section>

      {/* E + F — Activity, quick actions, data notes */}
      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <SectionCard className="xl:col-span-7" title="Recent activity" description="Latest records across issues, stories, evidence and episodes." icon={FileText} bodyClassName="px-4 py-2">
          {activity.length === 0 ? (
            <EmptyState title="No activity yet" description="New issues, leads, evidence and episode updates will appear here." />
          ) : (
            <ol className="relative">
              {activity.map((a, i) => {
                const Icon = a.icon;
                return (
                  <li key={a.key} className="relative flex gap-3 py-2.5">
                    {i < activity.length - 1 && <span className="absolute left-[13px] top-9 h-[calc(100%-24px)] w-px bg-line" aria-hidden />}
                    <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-fg-muted">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[12px] text-fg-muted">
                        <span>
                          {a.verb} · {a.seat}
                        </span>
                        <time dateTime={a.at} className="shrink-0 tabular" suppressHydrationWarning>
                          {relativeTime(a.at)}
                        </time>
                      </div>
                      <Link href={a.href} className="mt-0.5 block truncate text-[13.5px] font-medium text-fg hover:text-accent-ink">
                        {a.title}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </SectionCard>

        <div className="space-y-4 xl:col-span-5">
          <SectionCard title="Quick actions" icon={Plus}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CREATE_ACTIONS.map((a) => {
                const Icon = a.icon;
                return (
                  <motion.div key={a.entity} whileHover={{ y: -1 }} whileTap={{ scale: 0.985 }} transition={{ duration: 0.12 }}>
                    <Link href={`${a.href}?new=1`} className="group flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 transition-colors hover:border-accent/60 hover:bg-accent/5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-surface-2 text-fg-muted group-hover:text-accent-ink">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="flex-1 text-[13px] font-medium text-fg">{a.label}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-fg-subtle transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard title="Data notes" description="Known gaps in the source workbook (LGD, Dec 2026 audit)." icon={Info}>
            <ul className="space-y-2.5 text-[12.5px] leading-relaxed text-fg-muted">
              <li>
                <span className="font-semibold text-fg">{flaggedChecks} seats carry an LGD data-check flag</span> (e.g. 62 Raigaon has no PRI villages in LGD).{" "}
                <Link href="/constituencies?lgd=1" className="text-accent-ink hover:underline">
                  Review
                </Link>
              </li>
              <li>
                <span className="font-semibold text-fg">Village counts differ by method:</span> 57,502 unique LGD villages statewide; seat-level rows total 59,344 because 1,842 villages are mapped to two seats.
              </li>
              <li>
                <span className="font-semibold text-fg">24 seats lack LGD town wards</span>, and 83 towns differ between the LGD ward and village lists.
              </li>
            </ul>
          </SectionCard>
        </div>
      </section>
      </div>
    </div>
  );
}

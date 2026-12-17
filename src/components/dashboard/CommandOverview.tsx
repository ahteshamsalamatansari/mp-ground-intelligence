"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Clapperboard,
  Compass,
  Layers,
  MapPin,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import type {
  Constituency,
  DashboardSnapshot,
  EpisodeStage,
} from "@/types/mp-intel";

interface CommandOverviewProps {
  snapshot: DashboardSnapshot;
}

const PARTY_COLORS: Record<string, string> = {
  BJP: "#ff8800",
  INC: "#38bdf8",
  BAP: "#22c55e",
};

const EPISODE_STAGES: EpisodeStage[] = [
  "Research",
  "Script",
  "Shoot",
  "Edit",
  "Published",
];

// MP geographical bounding box for SVG coordinate projection
const LAT_MIN = 21.05;
const LAT_MAX = 26.95;
const LNG_MIN = 74.0;
const LNG_MAX = 82.85;

function projectPoint(lat: number, lng: number) {
  const x = ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 560 + 20;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * 340 + 20;
  return { x, y };
}

export function CommandOverview({ snapshot }: CommandOverviewProps) {
  const [selectedParty, setSelectedParty] = useState<string>("ALL");
  const [selectedReservation, setSelectedReservation] = useState<string>("ALL");
  const [selectedDivision, setSelectedDivision] = useState<string>("ALL");
  const [tableQuery, setTableQuery] = useState("");
  const [inspectedSeat, setInspectedSeat] = useState<Constituency | null>(
    snapshot.constituencies[0] ?? null
  );
  const [hoveredSeat, setHoveredSeat] = useState<Constituency | null>(null);

  const stats = useMemo(() => {
    const cs = snapshot.constituencies;
    const partyCounts: Record<string, number> = {};
    const resCounts: Record<string, number> = {};
    const divMap = new Map<
      string,
      { total: number; bjp: number; inc: number; bap: number; villages: number }
    >();

    let totalElectorate = 0;
    let totalVillages = 0;
    let flaggedChecks = 0;

    for (const c of cs) {
      partyCounts[c.current_party] = (partyCounts[c.current_party] || 0) + 1;
      resCounts[c.reserved_for] = (resCounts[c.reserved_for] || 0) + 1;
      totalElectorate += c.electorate_2023 ?? 0;
      totalVillages += c.villages_count;
      if (c.data_check) flaggedChecks += 1;

      const div = c.division || "Unassigned";
      const cur = divMap.get(div) || {
        total: 0,
        bjp: 0,
        inc: 0,
        bap: 0,
        villages: 0,
      };
      cur.total += 1;
      if (c.current_party === "BJP") cur.bjp += 1;
      else if (c.current_party === "INC") cur.inc += 1;
      else cur.bap += 1;
      cur.villages += c.villages_count;
      divMap.set(div, cur);
    }

    const divisions = Array.from(divMap.entries())
      .map(([name, d]) => ({ name, ...d }))
      .sort((a, b) => b.total - a.total);

    return {
      partyCounts,
      resCounts,
      divisions,
      totalElectorate,
      totalVillages,
      flaggedChecks,
    };
  }, [snapshot.constituencies]);

  const filteredConstituencies = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    return snapshot.constituencies.filter((c) => {
      if (selectedParty !== "ALL" && c.current_party !== selectedParty)
        return false;
      if (
        selectedReservation !== "ALL" &&
        c.reserved_for !== selectedReservation
      )
        return false;
      if (
        selectedDivision !== "ALL" &&
        (c.division || "Unassigned") !== selectedDivision
      )
        return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.primary_district.toLowerCase().includes(q) ||
        c.current_mla.toLowerCase().includes(q) ||
        c.lok_sabha_name.toLowerCase().includes(q) ||
        String(c.no) === q
      );
    });
  }, [
    snapshot.constituencies,
    selectedParty,
    selectedReservation,
    selectedDivision,
    tableQuery,
  ]);

  const stageCounts = useMemo(() => {
    const map: Record<EpisodeStage, number> = {
      Research: 0,
      Script: 0,
      Shoot: 0,
      Edit: 0,
      Published: 0,
    };
    for (const ep of snapshot.episodes) {
      map[ep.stage] += 1;
    }
    return map;
  }, [snapshot.episodes]);

  const counts = {
    constituencies: snapshot.constituencies.length,
    issues: snapshot.issues.length,
    stories: snapshot.stories.length,
    visits: snapshot.visits.length,
    evidence: snapshot.evidence.length,
    episodes: snapshot.episodes.length,
  };

  return (
    <AppShell
      sourceMode={snapshot.sourceMode}
      constituencies={snapshot.constituencies}
      counts={counts}
      onSelectConstituency={(c) => setInspectedSeat(c)}
    >
      <div className="max-w-[1440px] mx-auto space-y-5">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#242424] pb-4">
          <div>
            <div className="flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#ff8800]">
              <span className="h-2 w-2 rounded-full bg-[#ff8800] animate-pulse" />
              MP Ground Intelligence // Command Overview
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
              230 Vidhan Sabha Research Control
            </h1>
            <p className="text-xs sm:text-sm text-[#8a8a8a] mt-1">
              Unified LGD geography, 2023–26 assembly mandates, district
              demographics, and editorial field operations across Madhya Pradesh.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/constituencies"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#ff8800] text-black font-mono-tech text-xs font-semibold hover:bg-[#ff9b26] transition-colors"
            >
              <Compass className="h-3.5 w-3.5" />
              230 Seat Explorer
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/pipeline"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#242424] bg-[#111111] text-white font-mono-tech text-xs hover:border-[#ff8800] transition-colors"
            >
              <Clapperboard className="h-3.5 w-3.5 text-[#ff8800]" />
              Pipeline ({counts.episodes})
            </Link>
          </div>
        </div>

        {/* GLANCE TIER: 4 KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <div className="rounded-md border border-[#242424] bg-[#111111] p-4">
            <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-wider text-[#8a8a8a]">
              <span>Vidhan Sabha Grid</span>
              <Layers className="h-4 w-4 text-[#ff8800]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-white">
                {snapshot.constituencies.length}
              </span>
              <span className="font-mono-tech text-xs text-[#22c55e]">
                100% GEOCODED
              </span>
            </div>
            <div className="mt-2 font-mono-tech text-[11px] text-[#8a8a8a] flex gap-3">
              <span>GEN {stats.resCounts.General ?? 0}</span>
              <span className="text-[#eab308]">
                SC {stats.resCounts.SC ?? 0}
              </span>
              <span className="text-[#22c55e]">
                ST {stats.resCounts.ST ?? 0}
              </span>
            </div>
          </div>

          <div className="rounded-md border border-[#242424] bg-[#111111] p-4">
            <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-wider text-[#8a8a8a]">
              <span>Sitting Assembly Mandate</span>
              <Users className="h-4 w-4 text-[#38bdf8]" />
            </div>
            <div className="mt-2 flex items-baseline gap-3 font-display text-2xl font-bold">
              <span className="text-[#ff8800]">
                {stats.partyCounts.BJP ?? 0}{" "}
                <span className="text-xs font-mono-tech font-normal text-[#8a8a8a]">
                  BJP
                </span>
              </span>
              <span className="text-[#38bdf8]">
                {stats.partyCounts.INC ?? 0}{" "}
                <span className="text-xs font-mono-tech font-normal text-[#8a8a8a]">
                  INC
                </span>
              </span>
              <span className="text-[#22c55e]">
                {stats.partyCounts.BAP ?? 0}{" "}
                <span className="text-xs font-mono-tech font-normal text-[#8a8a8a]">
                  BAP
                </span>
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-[#1d1d1d] overflow-hidden flex">
              <div
                style={{
                  width: `${((stats.partyCounts.BJP ?? 0) / 230) * 100}%`,
                }}
                className="bg-[#ff8800]"
              />
              <div
                style={{
                  width: `${((stats.partyCounts.INC ?? 0) / 230) * 100}%`,
                }}
                className="bg-[#38bdf8]"
              />
              <div
                style={{
                  width: `${((stats.partyCounts.BAP ?? 0) / 230) * 100}%`,
                }}
                className="bg-[#22c55e]"
              />
            </div>
          </div>

          <div className="rounded-md border border-[#242424] bg-[#111111] p-4">
            <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-wider text-[#8a8a8a]">
              <span>State Electorate &amp; LGD</span>
              <MapPin className="h-4 w-4 text-[#22c55e]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-white">
                {(stats.totalElectorate / 1_000_000).toFixed(2)}M
              </span>
              <span className="font-mono-tech text-xs text-[#8a8a8a]">
                VOTERS (2023)
              </span>
            </div>
            <div className="mt-2 font-mono-tech text-[11px] text-[#8a8a8a]">
              {snapshot.districts.length} Districts · {snapshot.lokSabhaSeats.length} LS ·{" "}
              {stats.totalVillages.toLocaleString("en-IN")} Village links
            </div>
          </div>

          <div className="rounded-md border border-[#242424] bg-[#111111] p-4">
            <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-wider text-[#8a8a8a]">
              <span>Ground Ops Queue</span>
              <Sparkles className="h-4 w-4 text-[#ff8800]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-white">
                {counts.issues + counts.stories + counts.visits}
              </span>
              <span className="font-mono-tech text-xs text-[#ff8800]">
                ACTIVE ITEMS
              </span>
            </div>
            <div className="mt-2 font-mono-tech text-[11px] text-[#8a8a8a]">
              {counts.issues} Issues · {counts.stories} Stories · {counts.visits} Visits ·{" "}
              {counts.evidence} Vault
            </div>
          </div>
        </section>

        {/* SCAN TIER: Geo Scatter Map + Division Matrix + Seat Quick-Inspector */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* MP 230-Seat Coordinate Plot */}
          <div className="xl:col-span-7 rounded-md border border-[#242424] bg-[#111111] p-4 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#242424]">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  MP Constituency Coordinate Radar (230 Seats)
                </h2>
                <p className="font-mono-tech text-[11px] text-[#8a8a8a]">
                  Hover or click any constituency node to inspect MLA, margin &amp;
                  LGD metrics.
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono-tech text-[11px]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ff8800]" /> BJP
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8]" /> INC
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#22c55e]" /> BAP
                </span>
              </div>
            </div>

            <div className="relative mt-3 rounded border border-[#1f1f1f] bg-[#0a0a0a] overflow-hidden">
              <svg
                viewBox="0 0 600 380"
                className="w-full h-[300px] sm:h-[340px]"
                role="img"
                aria-label="Madhya Pradesh 230 Vidhan Sabha constituency coordinates"
              >
                {/* Subtle lat/lng grid lines */}
                {[1, 2, 3, 4].map((i) => (
                  <line
                    key={`h-${i}`}
                    x1={20}
                    x2={580}
                    y1={i * 76}
                    y2={i * 76}
                    stroke="#1a1a1a"
                    strokeDasharray="3 3"
                  />
                ))}
                {[1, 2, 3, 4, 5].map((i) => (
                  <line
                    key={`v-${i}`}
                    y1={20}
                    y2={360}
                    x1={i * 100}
                    x2={i * 100}
                    stroke="#1a1a1a"
                    strokeDasharray="3 3"
                  />
                ))}

                {snapshot.constituencies.map((c) => {
                  const { x, y } = projectPoint(c.lat, c.lng);
                  const isMatch =
                    (selectedParty === "ALL" ||
                      c.current_party === selectedParty) &&
                    (selectedReservation === "ALL" ||
                      c.reserved_for === selectedReservation) &&
                    (selectedDivision === "ALL" ||
                      (c.division || "Unassigned") === selectedDivision);
                  const isSelected = inspectedSeat?.no === c.no;
                  const fill = PARTY_COLORS[c.current_party] || "#a3a3a3";

                  return (
                    <circle
                      key={c.no}
                      cx={x}
                      cy={y}
                      r={isSelected ? 6.5 : isMatch ? 3.8 : 2.3}
                      fill={fill}
                      opacity={isMatch ? (isSelected ? 1 : 0.88) : 0.16}
                      stroke={isSelected ? "#ffffff" : "none"}
                      strokeWidth={isSelected ? 1.8 : 0}
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredSeat(c)}
                      onMouseLeave={() => setHoveredSeat(null)}
                      onClick={() => setInspectedSeat(c)}
                    />
                  );
                })}
              </svg>

              {/* Floating Hover Readout */}
              {hoveredSeat && (
                <div className="pointer-events-none absolute left-3 bottom-3 rounded border border-[#ff8800]/50 bg-[#0a0a0a]/95 px-3 py-2 font-mono-tech text-[11px] shadow-xl">
                  <div className="text-white font-semibold">
                    #{hoveredSeat.no} {hoveredSeat.name}{" "}
                    <span className="text-[#8a8a8a]">
                      ({hoveredSeat.reserved_for})
                    </span>
                  </div>
                  <div className="text-[#9ca3af]">
                    {hoveredSeat.primary_district} · {hoveredSeat.current_mla} (
                    <span
                      style={{
                        color:
                          PARTY_COLORS[hoveredSeat.current_party] || "#ffffff",
                      }}
                    >
                      {hoveredSeat.current_party}
                    </span>
                    )
                  </div>
                  <div className="text-[#6b7280] text-[10px]">
                    {hoveredSeat.lat.toFixed(4)}°N, {hoveredSeat.lng.toFixed(4)}°E
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Selected Seat Dossier OR Division Breakdown */}
          <div className="xl:col-span-5 flex flex-col gap-4">
            {/* Active Seat Dossier */}
            {inspectedSeat && (
              <div className="rounded-md border border-[#ff8800]/40 bg-[#111111] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 font-mono-tech text-[11px]">
                      <span className="px-1.5 py-0.5 rounded bg-[#ff8800]/15 text-[#ff8800] font-semibold">
                        AC #{inspectedSeat.no}
                      </span>
                      <span className="px-1.5 py-0.5 rounded border border-[#242424] text-[#9ca3af]">
                        {inspectedSeat.reserved_for}
                      </span>
                      <span className="px-1.5 py-0.5 rounded border border-[#242424] text-[#9ca3af]">
                        {inspectedSeat.division ?? "MP"} Div
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-1.5">
                      {inspectedSeat.name}
                    </h3>
                    <p className="text-xs text-[#8a8a8a]">
                      District: {inspectedSeat.districts.join(", ")} · Lok Sabha:{" "}
                      #{inspectedSeat.lok_sabha_no} {inspectedSeat.lok_sabha_name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedSeat(null)}
                    className="p-1 text-[#6b7280] hover:text-white"
                    aria-label="Close dossier"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 font-mono-tech text-xs">
                  <div className="rounded border border-[#242424] bg-[#0a0a0a] p-2.5">
                    <div className="text-[10px] text-[#6b7280] uppercase">
                      Sitting MLA
                    </div>
                    <div className="text-white font-semibold mt-0.5 truncate">
                      {inspectedSeat.current_mla}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{
                        color:
                          PARTY_COLORS[inspectedSeat.current_party] || "#fff",
                      }}
                    >
                      {inspectedSeat.current_party} · Margin{" "}
                      {inspectedSeat.margin_2023?.toLocaleString("en-IN") ?? "—"}
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#0a0a0a] p-2.5">
                    <div className="text-[10px] text-[#6b7280] uppercase">
                      Electorate &amp; Coords
                    </div>
                    <div className="text-white font-semibold mt-0.5">
                      {inspectedSeat.electorate_2023?.toLocaleString("en-IN") ??
                        "—"}
                    </div>
                    <div className="text-[11px] text-[#8a8a8a]">
                      {inspectedSeat.lat.toFixed(3)}°N,{" "}
                      {inspectedSeat.lng.toFixed(3)}°E
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-[#9ca3af] space-y-1 border-t border-[#242424] pt-2.5">
                  <div>
                    <span className="font-mono-tech text-[#6b7280]">
                      LGD Footprint:
                    </span>{" "}
                    {inspectedSeat.villages_count} villages ·{" "}
                    {inspectedSeat.urban_wards_count} urban wards
                  </div>
                  {inspectedSeat.tehsils_covered && (
                    <div className="line-clamp-2">
                      <span className="font-mono-tech text-[#6b7280]">
                        Tehsils:
                      </span>{" "}
                      {inspectedSeat.tehsils_covered}
                    </div>
                  )}
                  {inspectedSeat.by_election_note && (
                    <div className="text-[#ff8800] font-mono-tech text-[10px] pt-1">
                      Note: {inspectedSeat.by_election_note}
                    </div>
                  )}
                  <div className="pt-2">
                    <Link
                      href={`/constituencies/${inspectedSeat.no}`}
                      className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#ff8800] hover:underline"
                    >
                      Open Full Constituency Dossier
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Division Coverage Matrix */}
            <div className="rounded-md border border-[#242424] bg-[#111111] p-4 flex-1">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-sm font-bold text-white">
                  10 Administrative Divisions
                </h2>
                {selectedDivision !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => setSelectedDivision("ALL")}
                    className="font-mono-tech text-[10px] text-[#ff8800] hover:underline"
                  >
                    Reset filter
                  </button>
                )}
              </div>
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {stats.divisions.map((div) => {
                  const active = selectedDivision === div.name;
                  return (
                    <button
                      key={div.name}
                      type="button"
                      onClick={() =>
                        setSelectedDivision(active ? "ALL" : div.name)
                      }
                      className={`w-full text-left rounded border px-2.5 py-2 transition-colors ${
                        active
                          ? "border-[#ff8800] bg-[#ff8800]/10"
                          : "border-[#1f1f1f] bg-[#0a0a0a] hover:border-[#333]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-white">
                          {div.name}
                        </span>
                        <span className="font-mono-tech text-[11px] text-[#8a8a8a]">
                          {div.total} seats ·{" "}
                          <span className="text-[#ff8800]">{div.bjp}</span>/
                          <span className="text-[#38bdf8]">{div.inc}</span>
                          {div.bap > 0 && (
                            <>
                              /<span className="text-[#22c55e]">{div.bap}</span>
                            </>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Episode Pipeline + Field Ops Feeds */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Episode Pipeline Snapshot */}
          <div className="lg:col-span-5 rounded-md border border-[#242424] bg-[#111111] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-white">
                Episode Pipeline Status
              </h2>
              <Link
                href="/pipeline"
                className="font-mono-tech text-[11px] text-[#ff8800] hover:underline"
              >
                Open Board →
              </Link>
            </div>
            <div className="grid grid-cols-5 gap-1.5 font-mono-tech text-center">
              {EPISODE_STAGES.map((stage) => (
                <div
                  key={stage}
                  className="rounded border border-[#242424] bg-[#0a0a0a] py-2 px-1"
                >
                  <div className="text-lg font-bold text-white">
                    {stageCounts[stage]}
                  </div>
                  <div className="text-[9px] uppercase tracking-wider text-[#8a8a8a] truncate">
                    {stage}
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-2 pt-1">
              {snapshot.episodes.slice(0, 4).map((ep) => (
                <div
                  key={ep.id}
                  className="rounded border border-[#1f1f1f] bg-[#0a0a0a] px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-white truncate">
                      {ep.title}
                    </div>
                    <div className="font-mono-tech text-[10px] text-[#6b7280]">
                      #{ep.constituency_no} {ep.constituency_name} ·{" "}
                      {ep.assignee}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tech text-[10px] px-2 py-0.5 rounded bg-[#ff8800]/15 text-[#ff8800]">
                    {ep.stage}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Ground Issues & Visits */}
          <div className="lg:col-span-4 rounded-md border border-[#242424] bg-[#111111] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-white">
                Priority Issues &amp; Field Visits
              </h2>
              <Link
                href="/issues"
                className="font-mono-tech text-[11px] text-[#ff8800] hover:underline"
              >
                Tracker →
              </Link>
            </div>
            <div className="space-y-2">
              {snapshot.issues.slice(0, 3).map((iss) => (
                <div
                  key={iss.id}
                  className="rounded border border-[#1f1f1f] bg-[#0a0a0a] px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] text-[#ff8800]">
                      #{iss.constituency_no} {iss.constituency_name} ·{" "}
                      {iss.category}
                    </span>
                    <span
                      className={`font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${
                        iss.severity === "Critical"
                          ? "bg-[#ef4444]/15 text-[#ef4444]"
                          : "bg-[#eab308]/15 text-[#eab308]"
                      }`}
                    >
                      {iss.severity}
                    </span>
                  </div>
                  <div className="text-xs text-white mt-1 line-clamp-1">
                    {iss.title}
                  </div>
                </div>
              ))}
              {snapshot.visits.slice(0, 1).map((vis) => (
                <div
                  key={vis.id}
                  className="rounded border border-[#242424] bg-[#161616] px-3 py-2"
                >
                  <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#22c55e]">
                    <span>NEXT VISIT · {vis.visit_date}</span>
                    <span>{vis.status}</span>
                  </div>
                  <div className="text-xs text-white mt-0.5">
                    #{vis.constituency_no} {vis.constituency_name} —{" "}
                    {vis.location_name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* LGD Data Quality Watch */}
          <div className="lg:col-span-3 rounded-md border border-[#242424] bg-[#111111] p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#ff8800]" />
              <h2 className="font-display text-sm font-bold text-white">
                LGD Data Watch
              </h2>
            </div>
            <div className="space-y-2 text-[11px] text-[#9ca3af]">
              <div className="rounded border border-[#1f1f1f] bg-[#0a0a0a] p-2.5">
                <div className="font-mono-tech text-white">
                  62 Raigaon (SC) · 0 PRI villages
                </div>
                <p className="text-[#6b7280] mt-0.5">
                  LGD omits village mapping; verify via Satna DEO roll.
                </p>
              </div>
              <div className="rounded border border-[#1f1f1f] bg-[#0a0a0a] p-2.5">
                <div className="font-mono-tech text-white">
                  {stats.flaggedChecks} Seats · LGD ward gaps
                </div>
                <p className="text-[#6b7280] mt-0.5">
                  24 seats lack town wards in LGD (Bhopal/Indore/Jabalpur).
                </p>
              </div>
              <div className="rounded border border-[#1f1f1f] bg-[#0a0a0a] p-2.5">
                <div className="font-mono-tech text-white">
                  1,842 Dual-seat villages
                </div>
                <p className="text-[#6b7280] mt-0.5">
                  83 towns also differ between LGD ward &amp; village lists.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* DRILL TIER: Interactive 230-Constituency Directory Preview */}
        <section className="rounded-md border border-[#242424] bg-[#111111] p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Constituency Master Index ({filteredConstituencies.length} / 230)
              </h2>
              <p className="font-mono-tech text-[11px] text-[#8a8a8a]">
                Click any row to inspect full seat intelligence above.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
              <input
                type="text"
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
                placeholder="Filter seat, district, MLA, Lok Sabha..."
                className="h-8 w-56 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white placeholder:text-[#545454] focus:outline-none focus:border-[#ff8800]"
              />
              <select
                value={selectedParty}
                onChange={(e) => setSelectedParty(e.target.value)}
                className="h-8 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white focus:outline-none focus:border-[#ff8800]"
              >
                <option value="ALL">All Parties</option>
                <option value="BJP">BJP</option>
                <option value="INC">INC</option>
                <option value="BAP">BAP</option>
              </select>
              <select
                value={selectedReservation}
                onChange={(e) => setSelectedReservation(e.target.value)}
                className="h-8 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-xs text-white focus:outline-none focus:border-[#ff8800]"
              >
                <option value="ALL">All Categories</option>
                <option value="General">General (148)</option>
                <option value="SC">SC (35)</option>
                <option value="ST">ST (47)</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#1f1f1f] rounded">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#0a0a0a] font-mono-tech text-[10px] uppercase tracking-wider text-[#8a8a8a] border-b border-[#242424]">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Constituency</th>
                  <th className="py-2.5 px-3">Cat</th>
                  <th className="py-2.5 px-3">District / Division</th>
                  <th className="py-2.5 px-3">Lok Sabha</th>
                  <th className="py-2.5 px-3">Sitting MLA</th>
                  <th className="py-2.5 px-3 text-right">Margin</th>
                  <th className="py-2.5 px-3 text-right">Electorate</th>
                  <th className="py-2.5 px-3 text-right">Coords</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]">
                {filteredConstituencies.slice(0, 25).map((c) => {
                  const selected = inspectedSeat?.no === c.no;
                  return (
                    <tr
                      key={c.no}
                      onClick={() => setInspectedSeat(c)}
                      className={`cursor-pointer transition-colors ${
                        selected
                          ? "bg-[#ff8800]/10"
                          : "hover:bg-[#161616]"
                      }`}
                    >
                      <td className="py-2 px-3 font-mono-tech text-[#ff8800]">
                        {c.no}
                      </td>
                      <td className="py-2 px-3 font-medium text-white">
                        {c.name}
                        {c.data_check && (
                          <AlertTriangle className="inline h-3 w-3 text-[#eab308] ml-1.5" />
                        )}
                      </td>
                      <td className="py-2 px-3 font-mono-tech text-[11px] text-[#9ca3af]">
                        {c.reserved_for}
                      </td>
                      <td className="py-2 px-3 text-[#d1d5db]">
                        {c.primary_district}
                        <span className="text-[#6b7280] ml-1">
                          · {c.division ?? "—"}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-[#9ca3af]">
                        {c.lok_sabha_name}
                      </td>
                      <td className="py-2 px-3">
                        <span className="text-white">{c.current_mla}</span>{" "}
                        <span
                          className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded ml-1"
                          style={{
                            color: PARTY_COLORS[c.current_party] || "#fff",
                            backgroundColor: "rgba(255,255,255,0.05)",
                          }}
                        >
                          {c.current_party}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tech text-[#d1d5db]">
                        {c.margin_2023?.toLocaleString("en-IN") ?? "—"}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tech text-[#9ca3af]">
                        {c.electorate_2023?.toLocaleString("en-IN") ?? "—"}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-tech text-[11px] text-[#6b7280]">
                        {c.lat.toFixed(2)}, {c.lng.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filteredConstituencies.length > 25 && (
            <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#8a8a8a] pt-1">
              <span>
                Showing first 25 of {filteredConstituencies.length} matching
                seats (use filters above or open Hour 2 Constituency Explorer for
                full paginated drill-down).
              </span>
              <Link
                href="/constituencies"
                className="text-[#ff8800] hover:underline"
              >
                Open Full 230 Explorer →
              </Link>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

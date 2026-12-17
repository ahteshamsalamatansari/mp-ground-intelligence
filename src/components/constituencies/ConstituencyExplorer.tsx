"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  RotateCcw,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/shell/AppShell";
import { getPartyBg, getPartyColor } from "@/lib/constituency-utils";
import type { DashboardSnapshot } from "@/types/mp-intel";

interface ConstituencyExplorerProps {
  snapshot: DashboardSnapshot;
}

type SortKey =
  | "no-asc"
  | "margin-asc"
  | "margin-desc"
  | "electorate-desc"
  | "villages-desc"
  | "turnout-desc";

export function ConstituencyExplorer({ snapshot }: ConstituencyExplorerProps) {
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("ALL");
  const [district, setDistrict] = useState("ALL");
  const [lokSabha, setLokSabha] = useState("ALL");
  const [party, setParty] = useState("ALL");
  const [reservation, setReservation] = useState("ALL");
  const [onlyBattleground, setOnlyBattleground] = useState(false);
  const [onlyByElection, setOnlyByElection] = useState(false);
  const [onlyLgdAlert, setOnlyLgdAlert] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("no-asc");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const opsBySeat = useMemo(() => {
    const map = new Map<
      number,
      { issues: number; stories: number; visits: number; episodes: number }
    >();
    const bump = (
      no: number,
      key: "issues" | "stories" | "visits" | "episodes"
    ) => {
      const cur = map.get(no) || {
        issues: 0,
        stories: 0,
        visits: 0,
        episodes: 0,
      };
      cur[key] += 1;
      map.set(no, cur);
    };
    snapshot.issues.forEach((x) => bump(x.constituency_no, "issues"));
    snapshot.stories.forEach((x) => bump(x.constituency_no, "stories"));
    snapshot.visits.forEach((x) => bump(x.constituency_no, "visits"));
    snapshot.episodes.forEach((x) => bump(x.constituency_no, "episodes"));
    return map;
  }, [snapshot]);

  const divisions = useMemo(() => {
    const set = new Set<string>();
    snapshot.constituencies.forEach((c) => {
      if (c.division) set.add(c.division);
    });
    return Array.from(set).sort();
  }, [snapshot.constituencies]);

  const districtOptions = useMemo(() => {
    const list =
      division === "ALL"
        ? snapshot.districts
        : snapshot.districts.filter((d) => d.division === division);
    return list.map((d) => d.name).sort();
  }, [snapshot.districts, division]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = snapshot.constituencies.filter((c) => {
      if (division !== "ALL" && c.division !== division) return false;
      if (district !== "ALL" && !c.districts.includes(district)) return false;
      if (lokSabha !== "ALL" && String(c.lok_sabha_no) !== lokSabha)
        return false;
      if (party !== "ALL" && c.current_party !== party) return false;
      if (reservation !== "ALL" && c.reserved_for !== reservation) return false;
      if (onlyBattleground && (c.margin_2023 ?? 999999) >= 5000) return false;
      if (onlyByElection && !c.by_election_note) return false;
      if (onlyLgdAlert && !c.data_check) return false;
      if (!q) return true;
      return (
        String(c.no) === q ||
        c.name.toLowerCase().includes(q) ||
        c.primary_district.toLowerCase().includes(q) ||
        c.current_mla.toLowerCase().includes(q) ||
        (c.runner_up_2023 ?? "").toLowerCase().includes(q) ||
        c.lok_sabha_name.toLowerCase().includes(q) ||
        (c.tehsils_covered ?? "").toLowerCase().includes(q) ||
        (c.towns_covered ?? "").toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case "margin-asc":
          return (a.margin_2023 ?? 999999) - (b.margin_2023 ?? 999999);
        case "margin-desc":
          return (b.margin_2023 ?? 0) - (a.margin_2023 ?? 0);
        case "electorate-desc":
          return (b.electorate_2023 ?? 0) - (a.electorate_2023 ?? 0);
        case "villages-desc":
          return b.villages_count - a.villages_count;
        case "turnout-desc":
          return (b.est_turnout_pct_2023 ?? 0) - (a.est_turnout_pct_2023 ?? 0);
        default:
          return a.no - b.no;
      }
    });

    return sorted;
  }, [
    snapshot.constituencies,
    query,
    division,
    district,
    lokSabha,
    party,
    reservation,
    onlyBattleground,
    onlyByElection,
    onlyLgdAlert,
    sortBy,
  ]);

  const summary = useMemo(() => {
    let bjp = 0;
    let inc = 0;
    let bap = 0;
    let turnoutSum = 0;
    let turnoutCount = 0;
    for (const c of filtered) {
      if (c.current_party === "BJP") bjp += 1;
      else if (c.current_party === "INC") inc += 1;
      else if (c.current_party === "BAP") bap += 1;
      if (c.est_turnout_pct_2023) {
        turnoutSum += c.est_turnout_pct_2023;
        turnoutCount += 1;
      }
    }
    return {
      bjp,
      inc,
      bap,
      avgTurnout: turnoutCount ? (turnoutSum / turnoutCount).toFixed(1) : "—",
    };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const resetFilters = () => {
    setQuery("");
    setDivision("ALL");
    setDistrict("ALL");
    setLokSabha("ALL");
    setParty("ALL");
    setReservation("ALL");
    setOnlyBattleground(false);
    setOnlyByElection(false);
    setOnlyLgdAlert(false);
    setSortBy("no-asc");
    setPage(1);
  };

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
    >
      <div className="max-w-[1440px] mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-[#242424] pb-4">
          <div>
            <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#ff8800]">
              Hour 2 // Constituency Database
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
              Constituency Explorer (230 Seats)
            </h1>
            <p className="text-xs sm:text-sm text-[#8a8a8a] mt-1">
              Search and filter every Vidhan Sabha seat by geography, LGD
              footprint, 2023 vote margins, sitting MLA, and active ground
              operations.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono-tech text-xs">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border ${
                viewMode === "table"
                  ? "border-[#ff8800] bg-[#ff8800]/15 text-white"
                  : "border-[#242424] bg-[#111111] text-[#8a8a8a] hover:text-white"
              }`}
            >
              <List className="h-3.5 w-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border ${
                viewMode === "grid"
                  ? "border-[#ff8800] bg-[#ff8800]/15 text-white"
                  : "border-[#242424] bg-[#111111] text-[#8a8a8a] hover:text-white"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
          </div>
        </div>

        {/* Multi-Facet Filter Bar */}
        <section className="rounded-md border border-[#242424] bg-[#111111] p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="sm:col-span-2 relative">
              <Search className="h-3.5 w-3.5 text-[#6b7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search seat #, name, tehsil, town, MLA, runner-up..."
                className="w-full h-9 rounded border border-[#242424] bg-[#0a0a0a] pl-9 pr-3 text-xs text-white placeholder:text-[#545454] focus:outline-none focus:border-[#ff8800] font-mono-tech"
              />
            </div>

            <select
              value={division}
              onChange={(e) => {
                setDivision(e.target.value);
                setDistrict("ALL");
                setPage(1);
              }}
              className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech focus:outline-none focus:border-[#ff8800]"
            >
              <option value="ALL">All Divisions (10)</option>
              {divisions.map((d) => (
                <option key={d} value={d}>
                  {d} Division
                </option>
              ))}
            </select>

            <select
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech focus:outline-none focus:border-[#ff8800]"
            >
              <option value="ALL">
                All Districts ({districtOptions.length})
              </option>
              {districtOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={lokSabha}
              onChange={(e) => {
                setLokSabha(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech focus:outline-none focus:border-[#ff8800]"
            >
              <option value="ALL">All Lok Sabha (29)</option>
              {snapshot.lokSabhaSeats.map((ls) => (
                <option key={ls.no} value={String(ls.no)}>
                  #{ls.no} {ls.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-9 rounded border border-[#242424] bg-[#0a0a0a] px-2.5 text-xs text-white font-mono-tech focus:outline-none focus:border-[#ff8800]"
            >
              <option value="no-asc">Sort: Seat # (1–230)</option>
              <option value="margin-asc">Sort: Closest Margin</option>
              <option value="margin-desc">Sort: Largest Margin</option>
              <option value="electorate-desc">Sort: Highest Electorate</option>
              <option value="villages-desc">Sort: Most Villages</option>
              <option value="turnout-desc">Sort: Highest Turnout %</option>
            </select>
          </div>

          {/* Secondary Filter Pills */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1e1e1e]">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px]">
              <span className="inline-flex items-center gap-1 text-[#6b7280] mr-1">
                <Filter className="h-3 w-3" /> Facets:
              </span>
              <select
                value={party}
                onChange={(e) => {
                  setParty(e.target.value);
                  setPage(1);
                }}
                className="h-7 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-[11px] text-white focus:outline-none focus:border-[#ff8800]"
              >
                <option value="ALL">All Parties</option>
                <option value="BJP">BJP</option>
                <option value="INC">INC</option>
                <option value="BAP">BAP</option>
              </select>

              <select
                value={reservation}
                onChange={(e) => {
                  setReservation(e.target.value);
                  setPage(1);
                }}
                className="h-7 rounded border border-[#242424] bg-[#0a0a0a] px-2 text-[11px] text-white focus:outline-none focus:border-[#ff8800]"
              >
                <option value="ALL">All Categories</option>
                <option value="General">General (148)</option>
                <option value="SC">SC (35)</option>
                <option value="ST">ST (47)</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  setOnlyBattleground((v) => !v);
                  setPage(1);
                }}
                className={`h-7 px-2.5 rounded border transition-colors ${
                  onlyBattleground
                    ? "border-[#ff8800] bg-[#ff8800]/15 text-[#ff8800]"
                    : "border-[#242424] bg-[#0a0a0a] text-[#9ca3af] hover:text-white"
                }`}
              >
                Battleground (&lt;5k margin)
              </button>

              <button
                type="button"
                onClick={() => {
                  setOnlyByElection((v) => !v);
                  setPage(1);
                }}
                className={`h-7 px-2.5 rounded border transition-colors ${
                  onlyByElection
                    ? "border-[#38bdf8] bg-[#38bdf8]/15 text-[#38bdf8]"
                    : "border-[#242424] bg-[#0a0a0a] text-[#9ca3af] hover:text-white"
                }`}
              >
                By-Election / SC Updates
              </button>

              <button
                type="button"
                onClick={() => {
                  setOnlyLgdAlert((v) => !v);
                  setPage(1);
                }}
                className={`h-7 px-2.5 rounded border transition-colors ${
                  onlyLgdAlert
                    ? "border-[#eab308] bg-[#eab308]/15 text-[#eab308]"
                    : "border-[#242424] bg-[#0a0a0a] text-[#9ca3af] hover:text-white"
                }`}
              >
                LGD Alerts (25)
              </button>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-mono-tech text-[11px] text-[#8a8a8a] hover:text-[#ff8800]"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </section>

        {/* Result Telemetry Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#242424] bg-[#0a0a0a] px-4 py-2.5 font-mono-tech text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              MATCHING:{" "}
              <strong className="text-white">{filtered.length}</strong> / 230
              seats
            </span>
            <span className="text-[#ff8800]">BJP {summary.bjp}</span>
            <span className="text-[#38bdf8]">INC {summary.inc}</span>
            <span className="text-[#22c55e]">BAP {summary.bap}</span>
            <span className="text-[#8a8a8a]">
              Avg Est Turnout: {summary.avgTurnout}%
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#8a8a8a]">
            <span>Per page:</span>
            {[25, 50, 230].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setPageSize(sz);
                  setPage(1);
                }}
                className={`px-2 py-0.5 rounded border ${
                  pageSize === sz
                    ? "border-[#ff8800] text-[#ff8800]"
                    : "border-[#242424] text-[#8a8a8a] hover:text-white"
                }`}
              >
                {sz === 230 ? "All" : sz}
              </button>
            ))}
          </div>
        </div>

        {/* TABLE VIEW */}
        {viewMode === "table" ? (
          <div className="rounded-md border border-[#242424] bg-[#111111] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#0a0a0a] font-mono-tech text-[10px] uppercase tracking-wider text-[#8a8a8a] border-b border-[#242424]">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Constituency</th>
                  <th className="py-2.5 px-3">District / Division</th>
                  <th className="py-2.5 px-3">Lok Sabha</th>
                  <th className="py-2.5 px-3">Sitting MLA</th>
                  <th className="py-2.5 px-3 text-right">2023 Margin</th>
                  <th className="py-2.5 px-3 text-right">Electorate</th>
                  <th className="py-2.5 px-3 text-right">Villages / Wards</th>
                  <th className="py-2.5 px-3 text-center">Ops</th>
                  <th className="py-2.5 px-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a1a1a]">
                {paginated.map((c) => {
                  const ops = opsBySeat.get(c.no);
                  const totalOps = ops
                    ? ops.issues + ops.stories + ops.visits + ops.episodes
                    : 0;
                  return (
                    <tr
                      key={c.no}
                      className="hover:bg-[#161616] transition-colors"
                    >
                      <td className="py-2.5 px-3 font-mono-tech text-[#ff8800] font-semibold">
                        {c.no}
                      </td>
                      <td className="py-2.5 px-3">
                        <Link
                          href={`/constituencies/${c.no}`}
                          className="font-medium text-white hover:text-[#ff8800] transition-colors"
                        >
                          {c.name}
                        </Link>
                        <div className="flex items-center gap-1.5 mt-0.5 font-mono-tech text-[10px]">
                          <span className="text-[#8a8a8a]">
                            {c.reserved_for}
                          </span>
                          {c.data_check && (
                            <span
                              title={c.data_check}
                              className="inline-flex items-center gap-0.5 text-[#eab308]"
                            >
                              <AlertTriangle className="h-2.5 w-2.5" /> LGD
                            </span>
                          )}
                          {c.by_election_note && (
                            <span className="text-[#38bdf8]">BY-POLL</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="text-[#e5e7eb]">
                          {c.primary_district}
                        </div>
                        <div className="font-mono-tech text-[10px] text-[#6b7280]">
                          {c.division ?? "—"} Div
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[#9ca3af]">
                        #{c.lok_sabha_no} {c.lok_sabha_name}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-white">{c.current_mla}</span>
                          <span
                            className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded"
                            style={{
                              color: getPartyColor(c.current_party),
                              backgroundColor: getPartyBg(c.current_party),
                            }}
                          >
                            {c.current_party}
                          </span>
                        </div>
                        {c.runner_up_2023 && (
                          <div className="font-mono-tech text-[10px] text-[#6b7280] mt-0.5">
                            vs {c.runner_up_2023} ({c.runner_up_party_2023})
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tech">
                        <div
                          className={
                            (c.margin_2023 ?? 999999) < 5000
                              ? "text-[#ff8800] font-semibold"
                              : "text-[#d1d5db]"
                          }
                        >
                          {c.margin_2023?.toLocaleString("en-IN") ?? "—"}
                        </div>
                        <div className="text-[10px] text-[#6b7280]">
                          {c.winner_pct_2023 ? `${c.winner_pct_2023}%` : ""}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tech text-[#d1d5db]">
                        <div>
                          {c.electorate_2023?.toLocaleString("en-IN") ?? "—"}
                        </div>
                        <div className="text-[10px] text-[#6b7280]">
                          {c.est_turnout_pct_2023
                            ? `${c.est_turnout_pct_2023}% turn`
                            : ""}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tech text-[#9ca3af]">
                        {c.villages_count} v · {c.urban_wards_count} w
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono-tech">
                        {totalOps > 0 ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#ff8800]/15 text-[#ff8800] text-[10px]">
                            {totalOps} active
                          </span>
                        ) : (
                          <span className="text-[#545454] text-[10px]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <Link
                          href={`/constituencies/${c.no}`}
                          className="inline-flex items-center gap-1 font-mono-tech text-[11px] px-2 py-1 rounded border border-[#242424] bg-[#0a0a0a] text-[#d1d5db] hover:border-[#ff8800] hover:text-white transition-colors"
                        >
                          Dossier <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* CARD GRID VIEW */
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {paginated.map((c) => {
              const ops = opsBySeat.get(c.no);
              return (
                <Link
                  key={c.no}
                  href={`/constituencies/${c.no}`}
                  className="group rounded-md border border-[#242424] bg-[#111111] p-4 hover:border-[#ff8800]/70 transition-colors flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono-tech text-[11px]">
                      <span className="text-[#ff8800] font-semibold">
                        AC #{c.no} · {c.reserved_for}
                      </span>
                      <span
                        className="px-1.5 py-0.5 rounded"
                        style={{
                          color: getPartyColor(c.current_party),
                          backgroundColor: getPartyBg(c.current_party),
                        }}
                      >
                        {c.current_party}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-white group-hover:text-[#ff8800] transition-colors mt-1">
                      {c.name}
                    </h3>
                    <p className="text-xs text-[#8a8a8a]">
                      {c.primary_district} ({c.division ?? "—"} Div) · LS{" "}
                      {c.lok_sabha_name}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 font-mono-tech text-[11px] border-t border-[#1e1e1e] pt-3">
                    <div>
                      <div className="text-[10px] text-[#6b7280]">MLA</div>
                      <div className="text-white truncate">{c.current_mla}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-[#6b7280]">
                        2023 Margin
                      </div>
                      <div className="text-white">
                        {c.margin_2023?.toLocaleString("en-IN") ?? "—"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#6b7280] border-t border-[#1e1e1e] pt-2">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {c.lat.toFixed(2)}°N, {c.lng.toFixed(2)}°E
                    </span>
                    <span>
                      {c.villages_count} v · {c.urban_wards_count} w
                      {ops
                        ? ` · ${ops.issues + ops.stories + ops.visits + ops.episodes} ops`
                        : ""}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between font-mono-tech text-xs pt-1">
            <span className="text-[#8a8a8a]">
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-[#242424] bg-[#111111] text-white disabled:opacity-40 hover:border-[#ff8800]"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded border border-[#242424] bg-[#111111] text-white disabled:opacity-40 hover:border-[#ff8800]"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

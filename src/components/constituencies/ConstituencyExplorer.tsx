"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  History,
  LayoutGrid,
  List,
  Map as MapIcon,
  RotateCcw,
  X,
} from "lucide-react";
import { MPGeoMap } from "@/components/map/MPGeoMap";
import { Badge, EmptyState, PageHeader, SearchInput, Segmented, SourceModeBadge } from "@/components/ui/primitives";
import { getPartyBg, getPartyColor } from "@/lib/constituency-utils";
import { useOpsData } from "@/lib/hooks/useOpsData";
import type { Constituency, DashboardSnapshot } from "@/types/mp-intel";

interface ConstituencyExplorerProps {
  snapshot: DashboardSnapshot;
  initialLgdAlert?: boolean;
  initialDistrict?: string;
  initialView?: "map";
}

type SortKey = "no-asc" | "margin-asc" | "margin-desc" | "electorate-desc" | "villages-desc" | "turnout-desc";

function PartyBadge({ party }: { party: string }) {
  return (
    <span className="badge" style={{ color: getPartyColor(party), background: getPartyBg(party) }}>
      {party}
    </span>
  );
}

export function ConstituencyExplorer({ snapshot, initialLgdAlert = false, initialDistrict, initialView }: ConstituencyExplorerProps) {
  const { issues, stories, visits, episodes, evidence } = useOpsData(snapshot);

  const validDistrict = initialDistrict && snapshot.districts.some((d) => d.name === initialDistrict) ? initialDistrict : "ALL";

  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("ALL");
  const [district, setDistrict] = useState(validDistrict);
  const [lokSabha, setLokSabha] = useState("ALL");
  const [party, setParty] = useState("ALL");
  const [reservation, setReservation] = useState("ALL");
  const [onlyBattleground, setOnlyBattleground] = useState(false);
  const [onlyByElection, setOnlyByElection] = useState(false);
  const [onlyLgdAlert, setOnlyLgdAlert] = useState(initialLgdAlert);
  const [sortBy, setSortBy] = useState<SortKey>("no-asc");
  const [viewMode, setViewMode] = useState<"table" | "grid" | "map">(initialView ?? "table");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [mapSeat, setMapSeat] = useState<Constituency | null>(null);

  const opsBySeat = useMemo(() => {
    const map = new Map<number, { issues: number; stories: number; visits: number; episodes: number }>();
    const bump = (no: number, key: "issues" | "stories" | "visits" | "episodes") => {
      const cur = map.get(no) || { issues: 0, stories: 0, visits: 0, episodes: 0 };
      cur[key] += 1;
      map.set(no, cur);
    };
    issues.forEach((x) => bump(x.constituency_no, "issues"));
    stories.forEach((x) => bump(x.constituency_no, "stories"));
    visits.forEach((x) => bump(x.constituency_no, "visits"));
    episodes.forEach((x) => bump(x.constituency_no, "episodes"));
    return map;
  }, [issues, stories, visits, episodes]);

  const activeOpsSeats = useMemo(() => {
    const set = new Set<number>(opsBySeat.keys());
    evidence.forEach((e) => set.add(e.constituency_no));
    return set;
  }, [opsBySeat, evidence]);

  const divisions = useMemo(() => {
    const set = new Set<string>();
    snapshot.constituencies.forEach((c) => c.division && set.add(c.division));
    return Array.from(set).sort();
  }, [snapshot.constituencies]);

  const districtOptions = useMemo(() => {
    const list = division === "ALL" ? snapshot.districts : snapshot.districts.filter((d) => d.division === division);
    return list.map((d) => d.name).sort();
  }, [snapshot.districts, division]);

  const facetCounts = useMemo(() => {
    const party: Record<string, number> = {};
    const res: Record<string, number> = {};
    let lgd = 0;
    for (const c of snapshot.constituencies) {
      party[c.current_party] = (party[c.current_party] ?? 0) + 1;
      res[c.reserved_for] = (res[c.reserved_for] ?? 0) + 1;
      if (c.data_check) lgd += 1;
    }
    return { party, res, lgd };
  }, [snapshot.constituencies]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = snapshot.constituencies.filter((c) => {
      if (division !== "ALL" && c.division !== division) return false;
      if (district !== "ALL" && !c.districts.includes(district)) return false;
      if (lokSabha !== "ALL" && String(c.lok_sabha_no) !== lokSabha) return false;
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
  }, [snapshot.constituencies, query, division, district, lokSabha, party, reservation, onlyBattleground, onlyByElection, onlyLgdAlert, sortBy]);

  const summary = useMemo(() => {
    const byParty: Record<string, number> = {};
    let turnoutSum = 0;
    let turnoutCount = 0;
    for (const c of filtered) {
      byParty[c.current_party] = (byParty[c.current_party] ?? 0) + 1;
      if (c.est_turnout_pct_2023) {
        turnoutSum += c.est_turnout_pct_2023;
        turnoutCount += 1;
      }
    }
    return { byParty, avgTurnout: turnoutCount ? (turnoutSum / turnoutCount).toFixed(1) : "—" };
  }, [filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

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

  const withPageReset =
    <T,>(setter: (v: T) => void) =>
    (v: T) => {
      setter(v);
      setPage(1);
    };

  const filterCount =
    [division, district, lokSabha, party, reservation].filter((v) => v !== "ALL").length +
    [onlyBattleground, onlyByElection, onlyLgdAlert].filter(Boolean).length +
    (query ? 1 : 0);

  const mapSeatOps = mapSeat ? opsBySeat.get(mapSeat.no) : undefined;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Constituencies"
        description="All 230 Vidhan Sabha seats with geography, LGD footprint, 2023 results, sitting MLA and ground activity."
        meta={<SourceModeBadge mode={snapshot.sourceMode} />}
        actions={
          <Segmented
            label="View"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: "table", label: "Table", icon: List },
              { value: "grid", label: "Cards", icon: LayoutGrid },
              { value: "map", label: "Map", icon: MapIcon },
            ]}
          />
        }
      />

      <section className="card space-y-3 p-3" aria-label="Filters">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <SearchInput value={query} onChange={withPageReset(setQuery)} placeholder="Seat #, name, tehsil, town, MLA, runner-up…" className="sm:col-span-2" />
          <select
            aria-label="Division"
            value={division}
            onChange={(e) => {
              setDivision(e.target.value);
              setDistrict("ALL");
              setPage(1);
            }}
            className="field"
          >
            <option value="ALL">All divisions ({divisions.length})</option>
            {divisions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select aria-label="District" value={district} onChange={(e) => withPageReset(setDistrict)(e.target.value)} className="field">
            <option value="ALL">All districts ({districtOptions.length})</option>
            {districtOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select aria-label="Lok Sabha" value={lokSabha} onChange={(e) => withPageReset(setLokSabha)(e.target.value)} className="field">
            <option value="ALL">All Lok Sabha ({snapshot.lokSabhaSeats.length})</option>
            {snapshot.lokSabhaSeats.map((ls) => (
              <option key={ls.no} value={String(ls.no)}>
                #{ls.no} {ls.name}
              </option>
            ))}
          </select>
          <select aria-label="Sort" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)} className="field">
            <option value="no-asc">Sort: seat number</option>
            <option value="margin-asc">Sort: closest margin</option>
            <option value="margin-desc">Sort: largest margin</option>
            <option value="electorate-desc">Sort: largest electorate</option>
            <option value="villages-desc">Sort: most villages</option>
            <option value="turnout-desc">Sort: highest turnout</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
          <select aria-label="Party" value={party} onChange={(e) => withPageReset(setParty)(e.target.value)} className="field h-[30px] w-auto rounded-full text-[12px]">
            <option value="ALL">All parties</option>
            {Object.keys(facetCounts.party)
              .sort()
              .map((p) => (
                <option key={p} value={p}>
                  {p} ({facetCounts.party[p]})
                </option>
              ))}
          </select>
          <select aria-label="Reservation" value={reservation} onChange={(e) => withPageReset(setReservation)(e.target.value)} className="field h-[30px] w-auto rounded-full text-[12px]">
            <option value="ALL">All categories</option>
            {(["General", "SC", "ST"] as const).map((r) => (
              <option key={r} value={r}>
                {r} ({facetCounts.res[r] ?? 0})
              </option>
            ))}
          </select>
          <button type="button" className="chip" aria-pressed={onlyBattleground} onClick={() => withPageReset(setOnlyBattleground)(!onlyBattleground)}>
            Close contests (&lt;5k margin)
          </button>
          <button type="button" className="chip" aria-pressed={onlyByElection} onClick={() => withPageReset(setOnlyByElection)(!onlyByElection)}>
            By-election / mandate updates
          </button>
          <button type="button" className="chip" aria-pressed={onlyLgdAlert} onClick={() => withPageReset(setOnlyLgdAlert)(!onlyLgdAlert)}>
            <AlertTriangle className="h-3.5 w-3.5" /> LGD data checks <span className="chip-count">{facetCounts.lgd}</span>
          </button>
          {filterCount > 0 && (
            <button type="button" onClick={resetFilters} className="btn btn-ghost btn-sm ml-auto">
              <RotateCcw className="h-3.5 w-3.5" /> Reset ({filterCount})
            </button>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[12.5px] text-fg-muted">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <strong className="text-fg tabular">{filtered.length}</strong> of {snapshot.constituencies.length} seats
          </span>
          {Object.entries(summary.byParty)
            .sort((a, b) => b[1] - a[1])
            .map(([p, n]) => (
              <span key={p} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ background: getPartyColor(p) }} /> {p} <span className="tabular">{n}</span>
              </span>
            ))}
          <span>Avg est. turnout {summary.avgTurnout}%</span>
        </div>
        {viewMode !== "map" && (
          <div className="flex items-center gap-1.5">
            <span>Per page</span>
            <Segmented
              label="Rows per page"
              size="sm"
              value={String(pageSize)}
              onChange={(v) => {
                setPageSize(Number(v));
                setPage(1);
              }}
              options={[
                { value: "25", label: "25" },
                { value: "50", label: "50" },
                { value: "230", label: "All" },
              ]}
            />
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No seats match these filters"
          description="Try removing a filter or searching for a different name."
          action={
            <button type="button" className="btn btn-secondary" onClick={resetFilters}>
              Reset filters
            </button>
          }
        />
      ) : viewMode === "table" ? (
        <div className="card overflow-x-auto">
          <table className="data-table min-w-[1080px]">
            <thead>
              <tr>
                <th className="w-12">#</th>
                <th>Constituency</th>
                <th>District</th>
                <th>Lok Sabha</th>
                <th>Sitting MLA</th>
                <th className="text-right">2023 margin</th>
                <th className="text-right">Electorate</th>
                <th className="text-right">Villages / wards</th>
                <th className="text-center">Activity</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {paginated.map((c) => {
                const ops = opsBySeat.get(c.no);
                const totalOps = ops ? ops.issues + ops.stories + ops.visits + ops.episodes : 0;
                const close = (c.margin_2023 ?? 999999) < 5000;
                return (
                  <tr key={c.no}>
                    <td className="font-semibold text-fg-subtle tabular">{c.no}</td>
                    <td>
                      <Link href={`/constituencies/${c.no}`} className="font-semibold text-fg hover:text-accent-ink">
                        {c.name}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-fg-muted">
                        {c.reserved_for}
                        {c.data_check && (
                          <span title={c.data_check} className="inline-flex items-center gap-0.5 text-warning-ink">
                            <AlertTriangle className="h-3 w-3" /> LGD
                          </span>
                        )}
                        {c.by_election_note && <span className="text-info-ink">By-poll</span>}
                      </div>
                    </td>
                    <td>
                      <div className="text-fg">{c.primary_district}</div>
                      <div className="text-[11.5px] text-fg-muted">{c.division ?? "—"} division</div>
                    </td>
                    <td className="text-fg-muted">
                      <span className="tabular">#{c.lok_sabha_no}</span> {c.lok_sabha_name}
                    </td>
                    <td>
                      <div className="flex items-center gap-1.5">
                        <span className="text-fg">{c.current_mla}</span>
                        <PartyBadge party={c.current_party} />
                      </div>
                      {c.runner_up_2023 && (
                        <div className="mt-0.5 text-[11.5px] text-fg-muted">
                          vs {c.runner_up_2023} ({c.runner_up_party_2023})
                        </div>
                      )}
                    </td>
                    <td className="text-right tabular">
                      <div className={close ? "font-semibold text-accent-ink" : "text-fg"}>{c.margin_2023?.toLocaleString("en-IN") ?? "—"}</div>
                      <div className="text-[11.5px] text-fg-muted">{c.winner_pct_2023 ? `${c.winner_pct_2023}%` : ""}</div>
                    </td>
                    <td className="text-right tabular">
                      <div className="text-fg">{c.electorate_2023?.toLocaleString("en-IN") ?? "—"}</div>
                      <div className="text-[11.5px] text-fg-muted">{c.est_turnout_pct_2023 ? `${c.est_turnout_pct_2023}% turnout` : ""}</div>
                    </td>
                    <td className="text-right text-fg-muted tabular">
                      {c.villages_count} · {c.urban_wards_count}
                    </td>
                    <td className="text-center">{totalOps > 0 ? <Badge tone="accent">{totalOps}</Badge> : <span className="text-fg-subtle">—</span>}</td>
                    <td>
                      <div className="flex items-center justify-end gap-0.5">
                        <Link href={`/history/${c.no}`} className="btn btn-ghost btn-icon btn-sm" aria-label={`${c.name} MLA history`} title="MLA history">
                          <History className="h-4 w-4" />
                        </Link>
                        <Link href={`/constituencies/${c.no}`} className="btn btn-ghost btn-icon btn-sm" aria-label={`Open ${c.name} dossier`}>
                          <ArrowUpRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {paginated.map((c) => {
            const ops = opsBySeat.get(c.no);
            return (
              <Link
                key={c.no}
                href={`/constituencies/${c.no}`}
                className="card group flex flex-col gap-3 p-4 transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-pop"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-fg-muted">
                    AC {c.no} · {c.reserved_for}
                  </span>
                  <PartyBadge party={c.current_party} />
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-fg group-hover:text-accent-ink">{c.name}</h3>
                  <p className="text-[12.5px] text-fg-muted">
                    {c.primary_district} · {c.division ?? "—"} division · LS {c.lok_sabha_name}
                  </p>
                </div>
                <dl className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-[12px]">
                  <div className="min-w-0">
                    <dt className="text-fg-muted">MLA</dt>
                    <dd className="truncate font-medium text-fg">{c.current_mla}</dd>
                  </div>
                  <div>
                    <dt className="text-fg-muted">Margin</dt>
                    <dd className="font-medium text-fg tabular">{c.margin_2023?.toLocaleString("en-IN") ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-fg-muted">Activity</dt>
                    <dd className="font-medium text-fg tabular">{ops ? ops.issues + ops.stories + ops.visits + ops.episodes : 0}</dd>
                  </div>
                </dl>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="card p-3 xl:col-span-8">
            <MPGeoMap
              constituencies={snapshot.constituencies}
              selectedParty={party}
              selectedReservation={reservation}
              selectedDivision={division}
              selectedDistrict={district}
              inspectedSeat={mapSeat}
              activeOpsSeats={activeOpsSeats}
              onSelectSeat={setMapSeat}
              heightClass="h-[380px] sm:h-[540px]"
            />
          </div>
          <div className="xl:col-span-4">
            <AnimatePresence mode="wait" initial={false}>
              {mapSeat ? (
                <motion.div
                  key={mapSeat.no}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="card space-y-3 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[12px] font-medium text-fg-muted">
                        AC {mapSeat.no} · {mapSeat.reserved_for}
                      </div>
                      <h3 className="text-[19px] font-bold text-fg">{mapSeat.name}</h3>
                      <p className="text-[12.5px] text-fg-muted">
                        {mapSeat.districts.join(", ")} · {mapSeat.division ?? "—"} division
                      </p>
                    </div>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setMapSeat(null)} aria-label="Clear selection">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-[12.5px]">
                    <div>
                      <dt className="text-fg-muted">Sitting MLA</dt>
                      <dd className="font-medium text-fg">
                        {mapSeat.current_mla} <PartyBadge party={mapSeat.current_party} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-fg-muted">2023 margin</dt>
                      <dd className="font-medium text-fg tabular">{mapSeat.margin_2023?.toLocaleString("en-IN") ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-fg-muted">Runner-up</dt>
                      <dd className="font-medium text-fg">
                        {mapSeat.runner_up_2023 ?? "—"} {mapSeat.runner_up_party_2023 && `(${mapSeat.runner_up_party_2023})`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-fg-muted">Electorate</dt>
                      <dd className="font-medium text-fg tabular">{mapSeat.electorate_2023?.toLocaleString("en-IN") ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-fg-muted">Ground activity</dt>
                      <dd className="font-medium text-fg tabular">{mapSeatOps ? `${mapSeatOps.issues} issues · ${mapSeatOps.stories} stories` : "None yet"}</dd>
                    </div>
                    <div>
                      <dt className="text-fg-muted">Lok Sabha</dt>
                      <dd className="font-medium text-fg">{mapSeat.lok_sabha_name}</dd>
                    </div>
                  </dl>
                  <div className="grid grid-cols-2 gap-2">
                    <Link href={`/constituencies/${mapSeat.no}`} className="btn btn-primary w-full">
                      Open dossier <ArrowUpRight className="h-4 w-4" />
                    </Link>
                    <Link href={`/history/${mapSeat.no}`} className="btn btn-secondary w-full">
                      <History className="h-4 w-4" /> MLA history
                    </Link>
                  </div>
                </motion.div>
              ) : (
                <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card p-4 text-[13px] text-fg-muted">
                  <p className="font-semibold text-fg">{filtered.length} seats match the current filters.</p>
                  <p className="mt-1">Non-matching seats are dimmed on the map. Click any constituency to see its details here.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {viewMode !== "map" && totalPages > 1 && (
        <nav className="flex items-center justify-between text-[13px]" aria-label="Pagination">
          <span className="text-fg-muted">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn btn-secondary btn-sm">
              Previous
            </button>
            <button type="button" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="btn btn-secondary btn-sm">
              Next
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}

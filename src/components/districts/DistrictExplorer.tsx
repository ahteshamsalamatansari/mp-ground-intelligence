"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight, Info, Landmark, MapPin, Sparkles } from "lucide-react";
import { MPDistrictMap } from "@/components/map/MPGeoMap";
import { Badge, EmptyState, PageHeader, SEVERITY_TONE, SearchInput, SectionCard, SourceModeBadge, VISIT_STATUS_TONE } from "@/components/ui/primitives";
import { COMMISSIONERATE_DISTRICTS, DISTRICT_ADMIN } from "@/lib/administration";
import { DISTRICTS_WITHOUT_BOUNDARY, getPartyBg, getPartyColor } from "@/lib/constituency-utils";
import { useOpsData } from "@/lib/hooks/useOpsData";
import type { Constituency, DashboardSnapshot } from "@/types/mp-intel";

const fmt = (n: number | null | undefined) => (n == null ? "—" : n.toLocaleString("en-IN"));

export function DistrictExplorer({ snapshot, initialDistrict }: { snapshot: DashboardSnapshot; initialDistrict?: string }) {
  const { issues, stories, visits, episodes } = useOpsData(snapshot);
  const valid = snapshot.districts.find((d) => d.name === initialDistrict)?.name ?? null;

  const [selected, setSelected] = useState<string | null>(valid);
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("ALL");

  const divisions = useMemo(() => Array.from(new Set(snapshot.districts.map((d) => d.division))).sort(), [snapshot.districts]);

  const seatsByDistrict = useMemo(() => {
    const m = new Map<string, Constituency[]>();
    for (const c of snapshot.constituencies) {
      const arr = m.get(c.primary_district) ?? [];
      arr.push(c);
      m.set(c.primary_district, arr);
    }
    return m;
  }, [snapshot.constituencies]);

  const districtOfSeat = useMemo(() => new Map(snapshot.constituencies.map((c) => [c.no, c.primary_district])), [snapshot.constituencies]);

  const opsByDistrict = useMemo(() => {
    const m = new Map<string, number>();
    for (const list of [issues, stories, visits, episodes]) {
      for (const x of list) {
        const d = districtOfSeat.get(x.constituency_no);
        if (d) m.set(d, (m.get(d) ?? 0) + 1);
      }
    }
    return m;
  }, [issues, stories, visits, episodes, districtOfSeat]);

  // The boundary layer uses pre-2023 outlines; map activity in new districts onto their parent outline.
  const mapValues = useMemo(() => {
    const m = new Map(opsByDistrict);
    for (const [child, parent] of Object.entries(DISTRICTS_WITHOUT_BOUNDARY)) {
      const v = m.get(child);
      if (v) m.set(parent, (m.get(parent) ?? 0) + v);
    }
    return m;
  }, [opsByDistrict]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.districts
      .filter((d) => (division === "ALL" || d.division === division) && (!q || d.name.toLowerCase().includes(q) || d.headquarters.toLowerCase().includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [snapshot.districts, query, division]);

  const district = selected ? snapshot.districts.find((d) => d.name === selected) ?? null : null;
  const seats = district ? seatsByDistrict.get(district.name) ?? [] : [];
  const seatNos = new Set(seats.map((s) => s.no));
  const dIssues = issues.filter((i) => seatNos.has(i.constituency_no));
  const dStories = stories.filter((s) => seatNos.has(s.constituency_no));
  const dVisits = visits.filter((v) => seatNos.has(v.constituency_no));
  const partyMix = seats.reduce<Record<string, number>>((acc, s) => ((acc[s.current_party] = (acc[s.current_party] ?? 0) + 1), acc), {});

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Districts"
        description={`All ${snapshot.districts.length} districts across ${divisions.length} divisions, with their constituencies and ground research activity.`}
        meta={<SourceModeBadge mode={snapshot.sourceMode} />}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* List */}
        <div className="card flex flex-col xl:col-span-3 xl:max-h-[calc(100vh-180px)]">
          <div className="space-y-2 border-b border-line p-3">
            <SearchInput value={query} onChange={setQuery} placeholder="District or HQ…" />
            <select aria-label="Division" value={division} onChange={(e) => setDivision(e.target.value)} className="field">
              <option value="ALL">All divisions</option>
              {divisions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <ul className="max-h-[320px] flex-1 overflow-y-auto p-1.5 xl:max-h-none" aria-label="Districts">
            {list.map((d) => {
              const active = d.name === selected;
              return (
                <li key={d.name}>
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => setSelected(d.name)}
                    className={`relative flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors ${
                      active ? "bg-accent/10 font-semibold text-fg" : "text-fg-muted hover:bg-surface-2 hover:text-fg"
                    }`}
                  >
                    {active && <motion.span layoutId="district-active" className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-accent" />}
                    <span className="truncate">{d.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5 text-[11.5px] tabular">
                      {(opsByDistrict.get(d.name) ?? 0) > 0 && <span className="h-1.5 w-1.5 rounded-full bg-accent" title="Has ground activity" />}
                      {(seatsByDistrict.get(d.name) ?? []).length} seats
                    </span>
                  </button>
                </li>
              );
            })}
            {list.length === 0 && <li className="p-4 text-center text-[13px] text-fg-muted">No districts match.</li>}
          </ul>
        </div>

        {/* Map + detail */}
        <div className="space-y-4 xl:col-span-9">
          <div className="card p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-fg-muted">
              <span>Shading shows ground activity (issues, stories, visits, episodes) per district.</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-accent/25" /> less
                <span className="h-2.5 w-2.5 rounded-sm bg-accent/80" /> more
              </span>
            </div>
            <MPDistrictMap selected={district?.name && DISTRICTS_WITHOUT_BOUNDARY[district.name] ? DISTRICTS_WITHOUT_BOUNDARY[district.name] : (district?.name ?? null)} onSelect={setSelected} valueByDistrict={mapValues} />
            <p className="mt-2 px-1 text-[11.5px] text-fg-subtle">
              Outlines: 52 pre-2023 district polygons. Maihar, Mauganj and Pandhurna (created 2023) have no separate outline yet and highlight their parent district.
            </p>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {district ? (
              <motion.div
                key={district.name}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4"
              >
                <div className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="accent">{district.division} division</Badge>
                        <Badge>LGD {district.lgd_code}</Badge>
                        {DISTRICTS_WITHOUT_BOUNDARY[district.name] && <Badge tone="info">Created 2023</Badge>}
                      </div>
                      <h2 className="mt-2 text-[22px] font-bold tracking-tight text-fg">{district.name}</h2>
                      <p className="text-[13px] text-fg-muted">Headquarters: {district.headquarters}</p>
                    </div>
                    <Link href={`/constituencies?district=${encodeURIComponent(district.name)}`} className="btn btn-secondary">
                      View seats in explorer <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
                    {[
                      { k: "Assembly seats", v: fmt(seats.length) },
                      { k: "Tehsils", v: fmt(district.tehsils_count) },
                      { k: "Villages (LGD)", v: fmt(district.villages_count) },
                      { k: "Inhabited villages", v: fmt(district.inhabited_villages_count) },
                      { k: "Population (2011)", v: fmt(district.population_2011) },
                      { k: "Area (sq km)", v: fmt(district.area_sq_km) },
                      { k: "Density (/sq km)", v: fmt(district.density_per_sq_km) },
                      { k: "Lok Sabha", v: district.lok_sabha_seats_text || "—" },
                    ].map((x) => (
                      <div key={x.k} className="bg-surface px-3 py-2.5">
                        <dt className="text-[11.5px] text-fg-muted">{x.k}</dt>
                        <dd className="mt-0.5 truncate text-[14px] font-semibold text-fg tabular" title={String(x.v)}>
                          {x.v}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {DISTRICT_ADMIN[district.name] && (
                    <div className="mt-3 rounded-lg border border-line bg-surface-2/60 px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-fg">
                          <Landmark className="h-3.5 w-3.5 text-fg-subtle" /> Administration
                        </span>
                        <Link href={`/administration?d=${encodeURIComponent(district.name)}`} className="text-[12px] font-medium text-accent-ink hover:underline">
                          Who&rsquo;s who →
                        </Link>
                      </div>
                      <dl className="mt-1.5 grid gap-x-4 gap-y-1 text-[12.5px] sm:grid-cols-3">
                        {(
                          [
                            ["Collector", DISTRICT_ADMIN[district.name].collector?.name],
                            [COMMISSIONERATE_DISTRICTS.has(district.name) ? "Police Commissioner" : "SP", DISTRICT_ADMIN[district.name].sp?.name],
                            ["CEO, Zila Panchayat", DISTRICT_ADMIN[district.name].zpCeo?.name],
                          ] as Array<[string, string | undefined]>
                        ).map(([k, v]) => (
                          <div key={k} className="min-w-0">
                            <dt className="text-[11px] text-fg-muted">{k}</dt>
                            <dd className="truncate font-medium text-fg">{v ?? <span className="font-normal text-fg-subtle">Not listed</span>}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                  {district.census_2011_code?.toLowerCase().includes("new") && (
                    <p className="mt-3 flex gap-2 text-[12px] text-fg-muted">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Census 2011 figures are not available separately for districts created after 2011 ({district.census_2011_code}).
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <SectionCard title="Constituency breakdown" description="Seats whose primary district this is." bodyClassName="p-0">
                    {seats.length === 0 ? (
                      <p className="p-4 text-[13px] text-fg-muted">No seats list this as their primary district.</p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-3 border-b border-line px-4 py-2 text-[12px] text-fg-muted">
                          {Object.entries(partyMix).map(([p, n]) => (
                            <span key={p} className="inline-flex items-center gap-1.5">
                              <span className="h-2 w-2 rounded-sm" style={{ background: getPartyColor(p) }} /> {p} {n}
                            </span>
                          ))}
                        </div>
                        <table className="data-table">
                          <thead>
                            <tr>
                              <th>Seat</th>
                              <th>MLA</th>
                              <th className="text-right">Margin</th>
                            </tr>
                          </thead>
                          <tbody>
                            {seats.map((s) => (
                              <tr key={s.no}>
                                <td>
                                  <Link href={`/constituencies/${s.no}`} className="font-medium text-fg hover:text-accent-ink">
                                    <span className="text-fg-subtle tabular">{s.no}</span> {s.name}
                                  </Link>
                                  <div className="text-[11.5px] text-fg-muted">{s.reserved_for}</div>
                                </td>
                                <td>
                                  <span className="text-fg">{s.current_mla}</span>{" "}
                                  <span className="badge" style={{ color: getPartyColor(s.current_party), background: getPartyBg(s.current_party) }}>
                                    {s.current_party}
                                  </span>
                                </td>
                                <td className="text-right text-fg tabular">{fmt(s.margin_2023)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </>
                    )}
                  </SectionCard>

                  <div className="space-y-4">
                    <SectionCard title={`Related issues (${dIssues.length})`} icon={AlertTriangle} bodyClassName="p-2">
                      {dIssues.length === 0 ? (
                        <p className="p-2 text-[13px] text-fg-muted">No issues logged in this district.</p>
                      ) : (
                        <ul>
                          {dIssues.map((i) => (
                            <li key={i.id} className="flex items-start justify-between gap-2 rounded-md px-2 py-1.5 text-[13px]">
                              <span className="text-fg">
                                {i.title}
                                <span className="block text-[11.5px] text-fg-muted">{i.constituency_name}</span>
                              </span>
                              <Badge tone={SEVERITY_TONE[i.severity]}>{i.severity}</Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </SectionCard>
                    <SectionCard title={`Ground research (${dStories.length + dVisits.length})`} icon={MapPin} bodyClassName="p-2">
                      {dStories.length + dVisits.length === 0 ? (
                        <p className="p-2 text-[13px] text-fg-muted">No story leads or visits here yet.</p>
                      ) : (
                        <ul>
                          {dStories.map((s) => (
                            <li key={s.id} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-fg">
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-fg-subtle" /> <span className="flex-1 truncate">{s.title}</span>
                              <Badge>{s.status}</Badge>
                            </li>
                          ))}
                          {dVisits.map((v) => (
                            <li key={v.id} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-fg">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
                              <span className="flex-1 truncate">
                                {v.location_name} <span className="text-fg-muted tabular">· {v.visit_date}</span>
                              </span>
                              <Badge tone={VISIT_STATUS_TONE[v.status]}>{v.status}</Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </SectionCard>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <EmptyState icon={MapPin} title="Select a district" description="Choose a district from the list or click it on the map to see its profile, seats and activity." />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ArrowRight, BarChart3, Crown, ExternalLink, History as HistoryIcon, Landmark, ScrollText, Users } from "lucide-react";
import { Badge, EmptyState, PageHeader, SearchInput, Segmented, SectionCard, StatCard } from "@/components/ui/primitives";
import {
  CHIEF_MINISTERS,
  CM_SOURCE,
  PRE_1956_HEADS,
  PRESIDENTS_RULE,
  fmtDate,
  historyPartyColor,
  tenure,
  type HistorySource,
  type SeatIndexRow,
  type StatewideResult,
} from "@/lib/history";

type Tab = "cms" | "seats" | "results";
const TABS: Tab[] = ["cms", "seats", "results"];

/** Tab lives in the URL hash so Back returns to the same tab. */
function useHashTab(): [Tab, (t: Tab) => void] {
  const hash = useSyncExternalStore(
    (cb) => {
      window.addEventListener("hashchange", cb);
      return () => window.removeEventListener("hashchange", cb);
    },
    () => window.location.hash.slice(1),
    () => ""
  );
  const tab = (TABS as string[]).includes(hash) ? (hash as Tab) : "cms";
  const set = (t: Tab) => {
    window.history.replaceState(null, "", `#${t}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
  return [tab, set];
}

export function PartyChip({ p, names, small = false }: { p: string; names: Record<string, string>; small?: boolean }) {
  const color = historyPartyColor(p);
  return (
    <span
      title={names[p] ?? p}
      className={`inline-flex items-center gap-1 rounded font-semibold tabular ${small ? "px-1.5 py-0 text-[10.5px]" : "px-1.5 py-0.5 text-[11px]"}`}
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 14%, transparent)` }}
    >
      {p}
    </span>
  );
}

export function HistoryView({
  seats,
  statewide,
  partyNames,
  builtAt,
  sources,
}: {
  seats: SeatIndexRow[];
  statewide: StatewideResult[];
  partyNames: Record<string, string>;
  builtAt: string;
  sources: HistorySource[];
}) {
  const [tab, setTab] = useHashTab();
  const totalTerms = seats.reduce((a, s) => a + s.strip.length, 0);
  const cmPeople = new Set(CHIEF_MINISTERS.map((c) => c.name)).size;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Political history"
        description="Every Chief Minister since the state was reorganised in 1956, and every MLA elected from each of today's 230 seats, from the first elections onward. Click a seat to see its full record."
        meta={
          <>
            <Badge tone="neutral">Built {fmtDate(builtAt)}</Badge>
            <Badge tone="info">{totalTerms.toLocaleString("en-IN")} results</Badge>
            <Badge tone="info">{statewide.length} general elections</Badge>
          </>
        }
        actions={
          <Segmented
            label="History section"
            value={tab}
            onChange={setTab}
            options={[
              { value: "cms", label: "Chief Ministers", icon: Crown },
              { value: "seats", label: "Seats", icon: Landmark, count: seats.length },
              { value: "results", label: "Assembly results", icon: BarChart3 },
            ]}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Chief Ministers since 1956" value={cmPeople} context={`${CHIEF_MINISTERS.length} terms, ${PRESIDENTS_RULE.length} spells of President's rule`} icon={Crown} accent />
        <StatCard label="Assembly elections" value={statewide.length} context={`${statewide[0]?.y}–${statewide[statewide.length - 1]?.y}, plus by-elections`} icon={BarChart3} />
        <StatCard label="Results recorded" value={totalTerms.toLocaleString("en-IN")} context="Winners mapped onto today's 230 seats" icon={ScrollText} />
        <StatCard label="Seats with pre-1977 history" value={seats.filter((s) => (s.firstYear ?? 9999) < 1977).length} context={`${seats.filter((s) => s.firstYear === 2008).length} seats first appear in 2008`} icon={HistoryIcon} />
      </div>

      {tab === "cms" && <ChiefMinisters partyNames={partyNames} />}
      {tab === "seats" && <SeatIndex seats={seats} partyNames={partyNames} />}
      {tab === "results" && <AssemblyResults statewide={statewide} partyNames={partyNames} />}

      <SectionCard title="Sources and method" icon={ScrollText}>
        <ul className="space-y-1.5 text-[12.5px] leading-relaxed text-fg-muted">
          {sources.map((s) => (
            <li key={s.id}>
              <a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-fg hover:text-accent-ink">
                {s.label}
              </a>{" "}
              · {s.covers}
            </li>
          ))}
          <li>
            1951–52 members of the Madhya Bharat, Vindhya Pradesh and Bhopal assemblies come from each seat&apos;s Wikipedia article only.{" "}
            <a href={CM_SOURCE} target="_blank" rel="noreferrer" className="font-medium text-fg hover:text-accent-ink">
              Chief Ministers
            </a>{" "}
            are from the Wikipedia list, which cites the Vidhan Sabha.
          </li>
          <li>
            Seats were redrawn before the 1962, 1967, 1977 and 2008 elections. A seat&apos;s history follows its name, or a known earlier spelling of it. It does not follow the same land, so older results cover different areas. Every winner was checked against the seat&apos;s Wikipedia article. Results where the sources still disagree are flagged on the seat page.
          </li>
        </ul>
      </SectionCard>
    </div>
  );
}

/* ---------------- Chief Ministers ---------------- */

function ChiefMinisters({ partyNames }: { partyNames: Record<string, string> }) {
  const rows = useMemo(() => {
    type Row = { kind: "cm"; i: number } | { kind: "pr"; i: number };
    const all: Array<Row & { from: string }> = [
      ...CHIEF_MINISTERS.map((c, i) => ({ kind: "cm" as const, i, from: c.from })),
      ...PRESIDENTS_RULE.map((p, i) => ({ kind: "pr" as const, i, from: p.from })),
    ];
    return all.sort((a, b) => b.from.localeCompare(a.from));
  }, []);

  const longest = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of CHIEF_MINISTERS) {
      const days = ((c.to ? new Date(c.to) : new Date()).getTime() - new Date(c.from).getTime()) / 86400000;
      m.set(c.name, (m.get(c.name) ?? 0) + days);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, []);

  const cmNumber = useMemo(() => {
    const seen = new Map<string, number>();
    return CHIEF_MINISTERS.map((c) => {
      if (!seen.has(c.name)) seen.set(c.name, seen.size + 1);
      return seen.get(c.name)!;
    });
  }, []);

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <SectionCard
        className="xl:col-span-2"
        title="Chief Ministers of Madhya Pradesh"
        description="Newest first. A number in brackets marks a person's second or later term."
        icon={Crown}
        bodyClassName="p-0"
      >
        <ol className="divide-y divide-line">
          {rows.map((r) => {
            if (r.kind === "pr") {
              const p = PRESIDENTS_RULE[r.i];
              return (
                <li key={`pr-${r.i}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 bg-surface-2/60 px-4 py-2.5 text-[12.5px]">
                  <Badge tone="warning">President&apos;s rule</Badge>
                  <span className="tabular text-fg-muted">
                    {fmtDate(p.from)} – {fmtDate(p.to)} · {tenure(p.from, p.to)}
                  </span>
                  <span className="text-fg-muted">{p.note}</span>
                </li>
              );
            }
            const c = CHIEF_MINISTERS[r.i];
            const first = CHIEF_MINISTERS.findIndex((x) => x.name === c.name) === r.i;
            const current = c.to === null;
            return (
              <li key={`cm-${r.i}`} className={`px-4 py-3 ${current ? "bg-accent/6" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular text-[12px] font-semibold text-fg-subtle">{first ? `#${cmNumber[r.i]}` : `(#${cmNumber[r.i]})`}</span>
                      <span className="text-[15px] font-semibold text-fg">{c.name}</span>
                      <PartyChip p={c.party} names={partyNames} />
                      {current && <Badge tone="success" dot>In office</Badge>}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 text-[12px] text-fg-muted">
                      <span className="tabular">
                        {fmtDate(c.from)} – {fmtDate(c.to)}
                      </span>
                      <span className="tabular">{tenure(c.from, c.to)}</span>
                      <span>
                        Seat:{" "}
                        {c.seatNo ? (
                          <Link href={`/history/${c.seatNo}`} className="font-medium text-fg hover:text-accent-ink">
                            {c.seat}
                          </Link>
                        ) : (
                          c.seat
                        )}
                      </span>
                    </div>
                  </div>
                </div>
                {c.note && <p className="mt-1.5 text-[12px] leading-relaxed text-fg-muted">{c.note}</p>}
              </li>
            );
          })}
        </ol>
      </SectionCard>

      <div className="space-y-4">
        <SectionCard title="Longest in office" icon={Users}>
          <ol className="space-y-2">
            {longest.map(([name, days], i) => (
              <li key={name} className="flex items-baseline justify-between gap-2 text-[13px]">
                <span>
                  <span className="tabular text-fg-subtle">{i + 1}.</span> <span className="font-medium text-fg">{name}</span>
                </span>
                <span className="tabular text-fg-muted">{(days / 365.25).toFixed(1)} yr</span>
              </li>
            ))}
          </ol>
        </SectionCard>

        <SectionCard title="Before 1956" description="The states merged into Madhya Pradesh on 1 November 1956" icon={Landmark}>
          <div className="space-y-3">
            {PRE_1956_HEADS.map((s) => (
              <div key={s.state}>
                <div className="eyebrow">{s.state}</div>
                <ul className="mt-1 space-y-1">
                  {s.people.map((p, i) => (
                    <li key={`${p.name}-${i}`} className="text-[12.5px]">
                      <span className="font-medium text-fg">{p.name}</span>{" "}
                      <span className="tabular text-fg-muted">
                        {fmtDate(p.from)} – {fmtDate(p.to)}
                      </span>
                      {p.note && <span className="block text-[11.5px] text-fg-subtle">{p.note}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

/* ---------------- seat index ---------------- */

function SeatIndex({ seats, partyNames }: { seats: SeatIndexRow[]; partyNames: Record<string, string> }) {
  const [query, setQuery] = useState("");
  const [since, setSince] = useState<"all" | "old" | "new">("all");
  const q = query.trim().toLowerCase();
  const list = seats.filter((s) => {
    if (since === "old" && (s.firstYear ?? 9999) >= 1977) return false;
    if (since === "new" && s.firstYear !== 2008) return false;
    if (!q) return true;
    return String(s.no) === q || s.name.toLowerCase().includes(q) || s.district.toLowerCase().includes(q) || s.topPerson?.n.toLowerCase().includes(q);
  });

  return (
    <SectionCard
      title="MLA history by seat"
      description="Each strip shows who won, election by election, from oldest to newest. Taller marks are by-elections."
      icon={Landmark}
      bodyClassName="p-0"
      actions={
        <Segmented
          size="sm"
          label="Filter seats"
          value={since}
          onChange={setSince}
          options={[
            { value: "all", label: "All" },
            { value: "old", label: "Pre-1977" },
            { value: "new", label: "New in 2008" },
          ]}
        />
      }
    >
      <div className="border-b border-line p-3">
        <SearchInput value={query} onChange={setQuery} placeholder="Search seat, district or MLA…" className="max-w-md" />
      </div>
      {list.length === 0 ? (
        <div className="p-4">
          <EmptyState title="No seats match" description="Try a seat name, a district, or a seat number." />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table w-full">
            <thead>
              <tr>
                <th className="w-12">#</th>
                <th>Seat</th>
                <th className="hidden md:table-cell">First record</th>
                <th className="hidden sm:table-cell">Polls</th>
                <th>Winners over time</th>
                <th className="hidden lg:table-cell">Most wins</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.no} className="group">
                  <td className="tabular text-fg-subtle">{s.no}</td>
                  <td>
                    <Link href={`/history/${s.no}`} className="font-medium text-fg hover:text-accent-ink">
                      {s.name}
                    </Link>
                    <div className="text-[11.5px] text-fg-subtle">
                      {s.district}
                      {s.reserved !== "General" ? ` · ${s.reserved}` : ""}
                    </div>
                  </td>
                  <td className="hidden tabular text-fg-muted md:table-cell">{s.firstYear ?? "—"}</td>
                  <td className="hidden tabular text-fg-muted sm:table-cell">
                    {s.elections}
                    {s.byElections ? <span className="text-fg-subtle"> +{s.byElections}</span> : null}
                  </td>
                  <td>
                    <div className="flex items-end gap-[2px]" aria-label={`${s.strip.length} results`}>
                      {s.strip.map((t, i) => (
                        <span
                          key={i}
                          title={`${t.y}${t.by ? " by-election" : ""}: ${partyNames[t.p] ?? t.p}`}
                          className={`w-[7px] rounded-[2px] ${t.by ? "h-4" : "h-3"}`}
                          style={{ background: historyPartyColor(t.p) }}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="hidden text-[12.5px] text-fg-muted lg:table-cell">
                    {s.topPerson ? (
                      <>
                        <span className="text-fg">{s.topPerson.n}</span> · {s.topPerson.wins}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <Link href={`/history/${s.no}`} aria-label={`${s.name} history`} className="text-fg-subtle group-hover:text-accent-ink">
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}

/* ---------------- assembly results ---------------- */

function AssemblyResults({ statewide, partyNames }: { statewide: StatewideResult[]; partyNames: Record<string, string> }) {
  const rows = [...statewide].reverse();
  return (
    <SectionCard
      title="Seats won in each general election"
      description="Whole assembly, as it was then: 288 seats in 1957–62, 296 in 1967–72, 320 until Chhattisgarh was formed in 2000, and 230 since 2003."
      icon={BarChart3}
    >
      <div className="space-y-3">
        {rows.map((r) => {
          const parts = Object.entries(r.parties).sort((a, b) => b[1] - a[1]);
          const [lead, leadSeats] = parts[0];
          const majority = Math.floor(r.total / 2) + 1;
          return (
            <div key={r.y} className="grid grid-cols-[3.25rem_1fr] items-center gap-3">
              <div className="tabular text-[13px] font-semibold text-fg">{r.y}</div>
              <div>
                <div className="relative flex h-5 overflow-hidden rounded bg-surface-2">
                  {parts.map(([p, n]) => (
                    <span
                      key={p}
                      title={`${partyNames[p] ?? p}: ${n}`}
                      style={{ width: `${(n / r.total) * 100}%`, background: historyPartyColor(p) }}
                      className="h-full border-r border-surface last:border-r-0"
                    />
                  ))}
                  <span className="absolute inset-y-0 w-px bg-fg/60" style={{ left: `${(majority / r.total) * 100}%` }} title={`Majority: ${majority}`} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11.5px] text-fg-muted">
                  {parts.slice(0, 5).map(([p, n]) => (
                    <span key={p} className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full" style={{ background: historyPartyColor(p) }} />
                      {p} <span className="tabular text-fg">{n}</span>
                    </span>
                  ))}
                  {parts.length > 5 && <span>+{parts.length - 5} more</span>}
                  <span className="text-fg-subtle">
                    · {r.total} seats · {leadSeats >= majority ? `${lead} majority` : "no majority"}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-[11.5px] text-fg-subtle">
        The thin line marks the majority mark. 1957 totals are from the ECI statistical report, as summarised on{" "}
        <a href="https://en.wikipedia.org/wiki/1957_Madhya_Pradesh_Legislative_Assembly_election" target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 hover:text-accent-ink">
          Wikipedia <ExternalLink className="h-3 w-3" />
        </a>
        .
      </p>
    </SectionCard>
  );
}

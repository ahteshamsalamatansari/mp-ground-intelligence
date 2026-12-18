"use client";

import Link from "next/link";
import { AlertTriangle, ArrowLeft, ArrowRight, Compass, Crown, ExternalLink, History as HistoryIcon, Info, ScrollText, Trophy } from "lucide-react";
import { Badge, SectionCard, StatCard } from "@/components/ui/primitives";
import { PartyChip } from "@/components/history/HistoryView";
import { MONTHS, fmtDate, historyPartyColor, type ChiefMinisterTerm, type HistoryTerm, type SeatHistory } from "@/lib/history";

interface SeatMeta {
  no: number;
  name: string;
  reserved: string;
  districts: string[];
  lokSabha: string;
}

const SRC_LABEL: Record<HistoryTerm["src"], string> = {
  tcpd: "ECI via TCPD",
  eci: "ECI",
  wp1957: "1957 table (Wikipedia)",
  wpseat: "Wikipedia",
};

/** Which delimitation a term belongs to. */
function eraOf(t: HistoryTerm) {
  if (t.y < 1957) return "1951–52 · before the 1956 reorganisation";
  if (t.y < 1962) return "1957 · first assembly of the new state";
  if (t.y < 1967) return "1962 delimitation";
  if (t.y < 1977) return "1967–1972 delimitation";
  if (t.y < 2008) return "1977–2003 delimitation";
  return "2008 delimitation · today's boundaries";
}

export function SeatHistoryView({
  seat,
  history,
  partyNames,
  cms,
  prev,
  next,
}: {
  seat: SeatMeta;
  history: SeatHistory;
  partyNames: Record<string, string>;
  cms: ChiefMinisterTerm[];
  prev: { no: number; name: string } | null;
  next: { no: number; name: string } | null;
}) {
  const terms = history.terms;
  const general = terms.filter((t) => !t.by);
  const latest = terms[terms.length - 1];

  const partyWins = new Map<string, number>();
  const people = new Map<number, { n: string; wins: number; years: number[] }>();
  for (const t of terms) {
    partyWins.set(t.p, (partyWins.get(t.p) ?? 0) + 1);
    const p = people.get(t.pid) ?? { n: t.n, wins: 0, years: [] };
    p.wins++;
    p.years.push(t.y);
    p.n = t.n; // latest spelling
    people.set(t.pid, p);
  }
  const parties = [...partyWins.entries()].sort((a, b) => b[1] - a[1]);
  const repeat = [...people.values()].filter((p) => p.wins > 1).sort((a, b) => b.wins - a.wins);
  const flagged = terms.filter((t) => t.chk === "diff");
  const renamed = history.eras.filter((e) => e.era !== "1951–52" && e.names.some((n) => n.toLowerCase() !== seat.name.toLowerCase()));

  // Group terms by delimitation for the timeline
  const groups: Array<{ label: string; terms: HistoryTerm[] }> = [];
  for (const t of [...terms].reverse()) {
    const label = eraOf(t);
    const g = groups[groups.length - 1];
    if (g?.label === label) g.terms.push(t);
    else groups.push({ label, terms: [t] });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/history#seats" className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-fg-muted transition-colors hover:text-accent-ink">
          <ArrowLeft className="h-3.5 w-3.5" />
          All seats
        </Link>
        <div className="flex items-center gap-2 font-mono-tech text-xs">
          {prev && (
            <Link href={`/history/${prev.no}`} className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-2.5 py-1.5 text-fg hover:border-accent">
              <ArrowLeft className="h-3 w-3" />#{prev.no} {prev.name}
            </Link>
          )}
          {next && (
            <Link href={`/history/${next.no}`} className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-2.5 py-1.5 text-fg hover:border-accent">
              #{next.no} {next.name}
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>

      <section className="card space-y-3 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono-tech text-[11px]">
              <span className="rounded bg-accent/15 px-2 py-0.5 font-semibold text-accent-ink">Assembly constituency {seat.no}</span>
              <span className="rounded border border-line bg-surface-2 px-2 py-0.5 text-fg">Reserved: {seat.reserved}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-fg sm:text-3xl">{seat.name}: MLA history</h1>
            <p className="mt-1 text-sm text-fg-muted">
              {seat.districts.join(", ")} · Lok Sabha: {seat.lokSabha}
            </p>
          </div>
          <Link href={`/constituencies/${seat.no}`} className="btn btn-secondary btn-sm shrink-0">
            <Compass className="h-3.5 w-3.5" />
            Seat profile
          </Link>
        </div>

        {renamed.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-fg-muted">
            <span className="font-medium text-fg">Name over time:</span>
            {history.eras
              .filter((e) => e.era !== "1951–52")
              .map((e, i, arr) => (
                <span key={e.era} className="inline-flex items-center gap-1.5">
                  <span>
                    {e.names.join(" / ")} <span className="tabular text-fg-subtle">({e.era})</span>
                  </span>
                  {i < arr.length - 1 && <ArrowRight className="h-3 w-3 text-fg-subtle" />}
                </span>
              ))}
          </div>
        )}
        {history.note && (
          <div className="rounded border border-info/40 bg-info/10 px-3.5 py-2.5 text-xs text-info-ink">
            <Info className="mr-1 inline h-3.5 w-3.5" />
            {history.note}
          </div>
        )}
        {cms.length > 0 && (
          <div className="rounded border border-accent/40 bg-accent/8 px-3.5 py-2.5 text-[12.5px] text-fg">
            <Crown className="mr-1 inline h-3.5 w-3.5 text-accent-ink" />
            Represented by Chief Minister{cms.length > 1 && new Set(cms.map((c) => c.name)).size > 1 ? "s" : ""}{" "}
            {cms.map((c, i) => (
              <span key={c.from}>
                {i > 0 && (i === cms.length - 1 ? " and " : ", ")}
                <strong>{c.name}</strong> ({fmtDate(c.from)} – {fmtDate(c.to)})
              </span>
            ))}
            .
          </div>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="First recorded result" value={terms[0]?.y ?? "—"} context={terms[0]?.st ? `${terms[0].st} assembly` : terms[0] ? "Madhya Pradesh assembly" : undefined} icon={HistoryIcon} accent />
        <StatCard label="Elections" value={new Set(general.map((t) => t.y)).size} context={`${terms.filter((t) => t.by).length} by-elections on record`} icon={ScrollText} />
        <StatCard label="Different MLAs" value={people.size} context={repeat[0] ? `${repeat[0].n} won ${repeat[0].wins} times` : "No one won twice"} icon={Trophy} />
        <StatCard
          label="Sitting MLA"
          value={<span className="text-[18px]">{latest?.n ?? "—"}</span>}
          context={latest ? `${latest.p}, ${latest.by ? "by-election " : ""}${latest.m ? `${MONTHS[latest.m - 1]} ` : ""}${latest.y}` : undefined}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Every MLA, newest first"
          description="Vote share and margin are from ECI results. They are not available for 1951–57."
          icon={ScrollText}
          bodyClassName="p-0"
        >
          <div className="overflow-x-auto">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th className="w-20">Year</th>
                  <th>MLA</th>
                  <th>Party</th>
                  <th className="hidden text-right sm:table-cell">Vote share</th>
                  <th className="hidden text-right sm:table-cell">Margin</th>
                  <th className="hidden md:table-cell">Source</th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => [
                  <tr key={g.label}>
                    <td colSpan={6} className="bg-surface-2/70 py-1.5 font-mono-tech text-[10.5px] uppercase tracking-wider text-fg-subtle">
                      {g.label}
                    </td>
                  </tr>,
                  ...g.terms.map((t, i) => <TermRow key={`${g.label}-${i}-${t.n}`} t={t} partyNames={partyNames} current={t === latest} />),
                ])}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Wins by party" icon={Trophy}>
            <div className="flex h-3 overflow-hidden rounded bg-surface-2">
              {parties.map(([p, n]) => (
                <span key={p} title={`${partyNames[p] ?? p}: ${n}`} style={{ width: `${(n / terms.length) * 100}%`, background: historyPartyColor(p) }} />
              ))}
            </div>
            <ul className="mt-3 space-y-1.5">
              {parties.map(([p, n]) => (
                <li key={p} className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="flex min-w-0 items-center gap-2">
                    <PartyChip p={p} names={partyNames} small />
                    <span className="truncate text-fg-muted">{partyNames[p] ?? p}</span>
                  </span>
                  <span className="tabular font-semibold text-fg">{n}</span>
                </li>
              ))}
            </ul>
          </SectionCard>

          {repeat.length > 0 && (
            <SectionCard title="Won more than once" icon={Crown}>
              <ul className="space-y-1.5">
                {repeat.map((p) => (
                  <li key={p.n + p.years[0]} className="text-[12.5px]">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-medium text-fg">{p.n}</span>
                      <span className="tabular text-fg-muted">{p.wins} wins</span>
                    </div>
                    <div className="tabular text-[11.5px] text-fg-subtle">{p.years.join(", ")}</div>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          <SectionCard title="How this was checked" icon={Info}>
            <div className="space-y-2 text-[12px] leading-relaxed text-fg-muted">
              <p>
                Results from 1962 onward come from ECI records, compiled by TCPD and in-rolls. Each winner was compared with the members table on{" "}
                {history.wiki ? (
                  <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(history.wiki.replace(/ /g, "_"))}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-fg hover:text-accent-ink">
                    the seat&apos;s Wikipedia article <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  "the seat's Wikipedia article (none exists for this seat)"
                )}
                .
              </p>
              {flagged.length > 0 ? (
                <p className="text-warning-ink">
                  <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                  {flagged.length} result{flagged.length > 1 ? "s" : ""} where the sources still disagree {flagged.length > 1 ? "are" : "is"} marked in the table.
                </p>
              ) : (
                <p>No unresolved disagreements for this seat.</p>
              )}
              <p>Boundaries changed with each delimitation, so results from before 2008 cover a different area from today&apos;s seat.</p>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function TermRow({ t, partyNames, current }: { t: HistoryTerm; partyNames: Record<string, string>; current: boolean }) {
  return (
    <tr className={current ? "bg-accent/6" : undefined}>
      <td className="align-top">
        <div className="tabular font-semibold text-fg">{t.y}</div>
        {t.by && (
          <div className="font-mono-tech text-[10px] uppercase tracking-wide text-info-ink">
            By-poll{t.m ? ` · ${MONTHS[t.m - 1]}` : ""}
          </div>
        )}
      </td>
      <td className="align-top">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-fg">{t.n}</span>
          {current && <Badge tone="success" dot>Sitting</Badge>}
          {t.chk === "diff" && (
            <Badge tone="warning" title={`The seat's Wikipedia article lists ${t.wp} instead`}>
              <AlertTriangle className="h-3 w-3" />
              Sources disagree
            </Badge>
          )}
        </div>
        <div className="mt-0.5 space-y-0.5 text-[11.5px] text-fg-subtle">
          {t.as && <div>Seat then called {t.as}</div>}
          {t.st && <div>{t.st} assembly</div>}
          {t.two && <div>Two-member seat</div>}
          {t.aka && <div>Also written {t.aka}</div>}
          {t.chk === "diff" && t.wp && <div className="text-warning-ink">Wikipedia lists {t.wp}</div>}
          {t.note && <div className="text-info-ink">{t.note}</div>}
        </div>
      </td>
      <td className="align-top">
        <PartyChip p={t.p} names={partyNames} />
        <div className="mt-0.5 hidden max-w-[12rem] text-[11px] leading-snug text-fg-subtle lg:block">{partyNames[t.p] ?? t.p}</div>
      </td>
      <td className="hidden text-right align-top tabular text-fg-muted sm:table-cell">{t.vs != null ? `${t.vs.toFixed(1)}%` : "—"}</td>
      <td className="hidden text-right align-top tabular text-fg-muted sm:table-cell">{t.mg != null ? t.mg.toLocaleString("en-IN") : "—"}</td>
      <td className="hidden align-top text-[11.5px] text-fg-subtle md:table-cell">{SRC_LABEL[t.src]}</td>
    </tr>
  );
}

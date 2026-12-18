import "server-only";
import historyJson from "@/data/mla-history.json";
import constituenciesJson from "@/data/constituencies.json";
import type { Constituency } from "@/types/mp-intel";
import {
  CHIEF_MINISTERS,
  PARTY_EXTRA,
  type HistorySource,
  type SeatHistory,
  type SeatIndexRow,
  type StatewideResult,
} from "@/lib/history";

interface HistoryData {
  builtAt: string;
  sources: HistorySource[];
  parties: Record<string, string>;
  statewide: StatewideResult[];
  seats: Record<string, SeatHistory>;
}

const data = historyJson as unknown as HistoryData;
const seats = constituenciesJson as Constituency[];

export const HISTORY_BUILT_AT = data.builtAt;
export const HISTORY_SOURCES = data.sources;
export const PARTY_NAMES: Record<string, string> = { ...data.parties, ...PARTY_EXTRA };

export function getStatewide(): StatewideResult[] {
  return data.statewide;
}

export function getSeatHistory(no: number): SeatHistory | null {
  return data.seats[String(no)] ?? null;
}

/** Party names used by one seat's terms, so pages ship only what they show. */
export function partyNamesFor(codes: Iterable<string>) {
  const out: Record<string, string> = {};
  for (const c of codes) out[c] = PARTY_NAMES[c] ?? c;
  return out;
}

export function getSeatIndex(): SeatIndexRow[] {
  return seats.map((c) => {
    const h = data.seats[String(c.no)];
    const terms = h?.terms ?? [];
    const general = terms.filter((t) => !t.by);
    const partyWins = new Map<string, number>();
    const personWins = new Map<number, { n: string; wins: number }>();
    for (const t of terms) {
      partyWins.set(t.p, (partyWins.get(t.p) ?? 0) + 1);
      const p = personWins.get(t.pid);
      personWins.set(t.pid, { n: t.n, wins: (p?.wins ?? 0) + 1 });
    }
    const topParty = [...partyWins.entries()].sort((a, b) => b[1] - a[1])[0];
    const topPerson = [...personWins.values()].sort((a, b) => b.wins - a.wins)[0];
    return {
      no: c.no,
      name: c.name,
      district: c.primary_district,
      reserved: c.reserved_for,
      firstYear: terms[0]?.y ?? null,
      elections: new Set(general.map((t) => t.y)).size,
      byElections: terms.filter((t) => t.by).length,
      people: personWins.size,
      strip: terms.map((t) => ({ y: t.y, p: t.p, by: t.by })),
      topParty: topParty ? { p: topParty[0], wins: topParty[1] } : null,
      topPerson: topPerson && topPerson.wins > 1 ? topPerson : null,
      flagged: terms.filter((t) => t.chk === "diff").length,
    };
  });
}

/** Chief Ministers whose constituency was this seat (under its present name). */
export function chiefMinistersFrom(no: number) {
  return CHIEF_MINISTERS.filter((cm) => cm.seatNo === no || (no === 30 && cm.name === "Digvijaya Singh"));
}

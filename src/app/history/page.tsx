import { HistoryView } from "@/components/history/HistoryView";
import { CHIEF_MINISTERS, PARTY_EXTRA } from "@/lib/history";
import { HISTORY_BUILT_AT, HISTORY_SOURCES, getSeatIndex, getStatewide, partyNamesFor } from "@/lib/history-data";

export default function HistoryPage() {
  const seats = getSeatIndex();
  const statewide = getStatewide();
  const codes = new Set<string>([
    ...seats.flatMap((s) => s.strip.map((t) => t.p)),
    ...statewide.flatMap((s) => Object.keys(s.parties)),
    ...CHIEF_MINISTERS.map((c) => c.party),
    ...Object.keys(PARTY_EXTRA),
  ]);
  return (
    <HistoryView
      seats={seats}
      statewide={statewide}
      partyNames={partyNamesFor(codes)}
      builtAt={HISTORY_BUILT_AT}
      sources={HISTORY_SOURCES}
    />
  );
}

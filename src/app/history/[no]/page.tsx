import { notFound } from "next/navigation";
import constituenciesJson from "@/data/constituencies.json";
import { SeatHistoryView } from "@/components/history/SeatHistoryView";
import { chiefMinistersFrom, getSeatHistory, partyNamesFor } from "@/lib/history-data";
import type { Constituency } from "@/types/mp-intel";

const seats = constituenciesJson as Constituency[];

export function generateStaticParams() {
  return seats.map((c) => ({ no: String(c.no) }));
}

export default async function SeatHistoryPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params;
  const seatNo = Number.parseInt(no, 10);
  const c = seats.find((s) => s.no === seatNo);
  const history = getSeatHistory(seatNo);
  if (!c || !history) notFound();

  const prev = seats.find((s) => s.no === seatNo - 1);
  const next = seats.find((s) => s.no === seatNo + 1);
  const cms = chiefMinistersFrom(seatNo);

  return (
    <SeatHistoryView
      seat={{
        no: c.no,
        name: c.name,
        reserved: c.reserved_for,
        districts: c.districts,
        lokSabha: `#${c.lok_sabha_no} ${c.lok_sabha_name}`,
      }}
      history={history}
      partyNames={partyNamesFor(new Set([...history.terms.map((t) => t.p), ...cms.map((x) => x.party)]))}
      cms={cms}
      prev={prev ? { no: prev.no, name: prev.name } : null}
      next={next ? { no: next.no, name: next.name } : null}
    />
  );
}

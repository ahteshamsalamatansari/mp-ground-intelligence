import { ConstituencyExplorer } from "@/components/constituencies/ConstituencyExplorer";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function ConstituenciesPage({
  searchParams,
}: {
  searchParams: Promise<{ lgd?: string; district?: string; view?: string }>;
}) {
  const [snapshot, params] = await Promise.all([getDashboardSnapshot(), searchParams]);
  return (
    <ConstituencyExplorer
      snapshot={snapshot}
      initialLgdAlert={params.lgd === "1"}
      initialDistrict={params.district}
      initialView={params.view === "map" ? "map" : undefined}
    />
  );
}

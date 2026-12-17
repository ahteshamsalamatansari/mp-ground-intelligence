import { ConstituencyExplorer } from "@/components/constituencies/ConstituencyExplorer";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function ConstituenciesPage() {
  const snapshot = await getDashboardSnapshot();
  return <ConstituencyExplorer snapshot={snapshot} />;
}

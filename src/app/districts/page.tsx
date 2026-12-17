import { DistrictExplorer } from "@/components/districts/DistrictExplorer";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function DistrictsPage({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const [snapshot, params] = await Promise.all([getDashboardSnapshot(), searchParams]);
  return <DistrictExplorer snapshot={snapshot} initialDistrict={params.d} />;
}

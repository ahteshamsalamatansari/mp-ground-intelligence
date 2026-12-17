import { GroundVisitPlannerView } from "@/components/visits/GroundVisitPlannerView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const [snapshot, params] = await Promise.all([getDashboardSnapshot(), searchParams]);
  return <GroundVisitPlannerView snapshot={snapshot} autoCreate={params.new === "1"} />;
}

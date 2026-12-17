import { GroundVisitPlannerView } from "@/components/visits/GroundVisitPlannerView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function VisitsPage() {
  const snapshot = await getDashboardSnapshot();
  return <GroundVisitPlannerView snapshot={snapshot} />;
}

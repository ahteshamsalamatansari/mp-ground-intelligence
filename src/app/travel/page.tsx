import { TravelPlanView } from "@/components/travel/TravelPlanView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function TravelPage() {
  const snapshot = await getDashboardSnapshot();
  return <TravelPlanView snapshot={snapshot} />;
}

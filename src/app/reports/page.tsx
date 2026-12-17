import { ReportsView } from "@/components/reports/ReportsView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function ReportsPage() {
  const snapshot = await getDashboardSnapshot();
  return <ReportsView snapshot={snapshot} />;
}

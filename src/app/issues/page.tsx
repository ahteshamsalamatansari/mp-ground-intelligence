import { IssueTrackerView } from "@/components/ops/IssueTrackerView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function IssuesPage() {
  const snapshot = await getDashboardSnapshot();
  return <IssueTrackerView snapshot={snapshot} />;
}

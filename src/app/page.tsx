import { CommandOverview } from "@/components/dashboard/CommandOverview";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function HomePage() {
  const snapshot = await getDashboardSnapshot();
  return <CommandOverview snapshot={snapshot} />;
}

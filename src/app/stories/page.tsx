import { StoryFinderView } from "@/components/ops/StoryFinderView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function StoriesPage() {
  const snapshot = await getDashboardSnapshot();
  return <StoryFinderView snapshot={snapshot} />;
}

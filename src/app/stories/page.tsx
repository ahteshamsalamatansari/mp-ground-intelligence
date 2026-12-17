import { StoryFinderView } from "@/components/ops/StoryFinderView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const [snapshot, params] = await Promise.all([getDashboardSnapshot(), searchParams]);
  return <StoryFinderView snapshot={snapshot} autoCreate={params.new === "1"} />;
}

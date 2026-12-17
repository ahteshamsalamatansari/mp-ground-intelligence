import { EpisodePipelineView } from "@/components/pipeline/EpisodePipelineView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const [snapshot, params] = await Promise.all([getDashboardSnapshot(), searchParams]);
  return <EpisodePipelineView snapshot={snapshot} autoCreate={params.new === "1"} />;
}

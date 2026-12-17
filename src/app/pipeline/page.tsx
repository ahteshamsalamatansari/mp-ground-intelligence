import { EpisodePipelineView } from "@/components/pipeline/EpisodePipelineView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function PipelinePage() {
  const snapshot = await getDashboardSnapshot();
  return <EpisodePipelineView snapshot={snapshot} />;
}

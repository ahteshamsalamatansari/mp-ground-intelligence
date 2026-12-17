import { EvidenceVaultView } from "@/components/ops/EvidenceVaultView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function EvidencePage() {
  const snapshot = await getDashboardSnapshot();
  return <EvidenceVaultView snapshot={snapshot} />;
}

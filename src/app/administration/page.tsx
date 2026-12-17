import { AdministrationView } from "@/components/administration/AdministrationView";
import { getDashboardSnapshot } from "@/lib/data/mp-repository";

export default async function AdministrationPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; d?: string }>;
}) {
  const [snapshot, params] = await Promise.all([getDashboardSnapshot(), searchParams]);
  return (
    <AdministrationView
      snapshot={snapshot}
      initialTab={params.tab === "districts" || params.d ? "districts" : "state"}
      initialDistrict={params.d}
    />
  );
}

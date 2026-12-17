import { notFound } from "next/navigation";
import { ConstituencyProfile } from "@/components/constituencies/ConstituencyProfile";
import { getConstituencyProfile } from "@/lib/data/mp-repository";

export default async function ConstituencyDetailPage({
  params,
}: {
  params: Promise<{ no: string }>;
}) {
  const { no } = await params;
  const seatNo = Number.parseInt(no, 10);
  const profile = await getConstituencyProfile(seatNo);

  if (!profile) {
    notFound();
  }

  return <ConstituencyProfile data={profile} />;
}

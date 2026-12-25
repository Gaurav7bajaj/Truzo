import { AreasBoard } from "@/components/partner/areas-board";
import { loadAreas } from "@/lib/partner-data";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

export default async function PartnerAreasPage() {
  const { broker } = await requirePartner();
  const data = await loadAreas(broker.id);
  return <AreasBoard initial={data} />;
}

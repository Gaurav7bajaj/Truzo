import { EarningsBoard } from "@/components/partner/earnings-board";
import { loadEarnings } from "@/lib/partner-data";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

export default async function PartnerEarningsPage() {
  const { broker } = await requirePartner();
  const data = await loadEarnings(broker.id);
  return <EarningsBoard data={data} />;
}

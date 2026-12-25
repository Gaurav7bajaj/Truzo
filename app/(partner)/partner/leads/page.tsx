import { LeadsBoard } from "@/components/partner/leads-board";
import { listPartnerLeads } from "@/lib/partner-data";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

export default async function PartnerLeadsPage() {
  const { broker } = await requirePartner();
  const leads = await listPartnerLeads(broker.id);
  return <LeadsBoard leads={leads} />;
}

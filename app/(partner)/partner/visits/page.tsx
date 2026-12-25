import { VisitsBoard } from "@/components/partner/visits-board";
import { listPartnerLeads, loadVisits } from "@/lib/partner-data";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

export default async function PartnerVisitsPage() {
  const { broker } = await requirePartner();
  const [visits, leads] = await Promise.all([loadVisits(broker.id), listPartnerLeads(broker.id)]);
  return <VisitsBoard visits={visits} leads={leads.map((lead) => ({ id: lead.id, name: lead.clientName, project: lead.projectName }))} />;
}

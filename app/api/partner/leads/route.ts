import { listPartnerLeads } from "@/lib/partner-data";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET() {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const leads = await listPartnerLeads(auth.broker.id);
  return Response.json({ leads });
}

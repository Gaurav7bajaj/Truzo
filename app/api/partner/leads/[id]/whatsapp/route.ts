import { prisma } from "@/lib/db";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const lead = await prisma.lead.findFirst({
    where: { id, brokerId: auth.broker.id },
    include: { project: { select: { name: true } } },
  });
  if (!lead) return Response.json({ error: "Lead not found." }, { status: 404 });
  const text = encodeURIComponent(`Truzo relay for ${lead.project.name}. The client number is not shared with the partner.`);
  return Response.redirect(`https://wa.me/?text=${text}`);
}

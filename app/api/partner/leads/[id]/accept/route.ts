import { prisma } from "@/lib/db";
import { requirePartnerApi } from "@/lib/partner-session";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const lead = await prisma.lead.findFirst({ where: { id, brokerId: auth.broker.id } });
  if (!lead) return Response.json({ error: "Lead not found." }, { status: 404 });
  const body = (await request.json()) as { action?: string };
  if (body.action === "decline") {
    const desk = await prisma.broker.findFirst({ where: { isDesk: true } });
    await prisma.lead.update({
      where: { id },
      data: { brokerId: desk?.id ?? lead.brokerId, acceptedAt: null, assignedAt: new Date() },
    });
    await prisma.leadEvent.create({ data: { leadId: id, type: "DECLINED", actorId: auth.user.id, payload: {} } });
    return Response.json({ ok: true });
  }
  await prisma.lead.update({ where: { id }, data: { acceptedAt: new Date(), stage: lead.stage === "NEW" ? "CONTACTED" : lead.stage } });
  await prisma.leadEvent.create({ data: { leadId: id, type: "ACCEPTED", actorId: auth.user.id, payload: {} } });
  return Response.json({ ok: true });
}

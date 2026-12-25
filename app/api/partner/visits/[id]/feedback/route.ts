import { prisma } from "@/lib/db";
import { recalculateLeadTemperature } from "@/lib/partner-data";
import { requirePartnerApi } from "@/lib/partner-session";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const visit = await prisma.siteVisit.findFirst({ where: { id, lead: { brokerId: auth.broker.id } } });
  if (!visit) return Response.json({ error: "Visit not found." }, { status: 404 });
  const body = (await request.json()) as { interest?: string; objections?: string; nextStep?: string };
  await prisma.siteVisit.update({
    where: { id },
    data: {
      status: "COMPLETED",
      brokerNotes: [body.interest, body.objections, body.nextStep].filter(Boolean).join(" · "),
    },
  });
  await prisma.lead.update({
    where: { id: visit.leadId },
    data: { stage: "VISIT_DONE", nextAction: body.nextStep || "Follow up after the visit" },
  });
  await prisma.leadEvent.create({
    data: { leadId: visit.leadId, type: "VISIT_FEEDBACK", actorId: auth.user.id, payload: { interest: body.interest ?? "" } },
  });
  await recalculateLeadTemperature(visit.leadId);
  return Response.json({ ok: true });
}

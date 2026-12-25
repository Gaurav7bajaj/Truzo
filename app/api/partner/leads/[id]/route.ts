import { prisma } from "@/lib/db";
import { partnerLeadDetail, recalculateLeadTemperature } from "@/lib/partner-data";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const lead = await partnerLeadDetail(auth.broker.id, id);
  if (!lead) return Response.json({ error: "Lead not found." }, { status: 404 });
  return Response.json(lead);
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const owned = await prisma.lead.findFirst({ where: { id, brokerId: auth.broker.id } });
  if (!owned) return Response.json({ error: "Lead not found." }, { status: 404 });

  const body = (await request.json()) as Record<string, string>;
  if (body.notes !== undefined) {
    await prisma.lead.update({ where: { id }, data: { notes: body.notes } });
    await prisma.leadEvent.create({ data: { leadId: id, type: "NOTE", actorId: auth.user.id, payload: { saved: true } } });
  }
  if (body.stage) {
    await prisma.lead.update({
      where: { id },
      data: { stage: body.stage as typeof owned.stage, lostReason: body.stage === "LOST" ? body.lostReason || "Not proceeding" : owned.lostReason },
    });
    await prisma.leadEvent.create({ data: { leadId: id, type: "STAGE", actorId: auth.user.id, payload: { stage: body.stage } } });
  }
  if (body.temperature) {
    await prisma.lead.update({
      where: { id },
      data: {
        temperatureOverride: body.temperature as typeof owned.temperature,
        temperatureReason: body.temperatureReason || "Broker override",
        temperature: body.temperature as typeof owned.temperature,
      },
    });
  }
  if (body.action === "checklist") {
    await prisma.notification.create({
      data: {
        userId: owned.buyerId,
        title: "Document checklist",
        body: "Upload pending documents in your Truzo account.",
        href: "/account",
      },
    });
    await prisma.leadEvent.create({ data: { leadId: id, type: "CHECKLIST_SENT", actorId: auth.user.id, payload: {} } });
  }
  if (body.action === "share") {
    await prisma.leadEvent.create({
      data: { leadId: id, type: "HOME_SHARED", actorId: auth.user.id, payload: { projectId: owned.projectId } },
    });
  }
  await recalculateLeadTemperature(id);
  const lead = await partnerLeadDetail(auth.broker.id, id);
  return Response.json({ lead, message: body.action === "checklist" ? "Checklist sent to the buyer’s account." : body.action === "share" ? "Home card shared." : "Lead updated." });
}

import { prisma } from "@/lib/db";
import { loadVisits, recalculateLeadTemperature } from "@/lib/partner-data";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET() {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  return Response.json({ visits: await loadVisits(auth.broker.id) });
}

export async function POST(request: Request) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const body = (await request.json()) as { leadId?: string; slotStart?: string; mode?: "IN_PERSON" | "VIDEO"; pickup?: boolean };
  if (!body.leadId || !body.slotStart) return Response.json({ error: "Pick a lead and a slot." }, { status: 400 });
  const lead = await prisma.lead.findFirst({ where: { id: body.leadId, brokerId: auth.broker.id } });
  if (!lead) return Response.json({ error: "Lead not found." }, { status: 404 });
  const start = new Date(body.slotStart);
  const visit = await prisma.siteVisit.create({
    data: {
      leadId: lead.id,
      slotStart: start,
      slotEnd: new Date(start.getTime() + 60 * 60_000),
      mode: body.mode === "VIDEO" ? "VIDEO" : "IN_PERSON",
      pickup: Boolean(body.pickup),
      status: "REQUESTED",
    },
  });
  await prisma.lead.update({ where: { id: lead.id }, data: { stage: "VISIT_SCHEDULED" } });
  await prisma.leadEvent.create({ data: { leadId: lead.id, type: "VISIT_SCHEDULED", actorId: auth.user.id, payload: { visitId: visit.id } } });
  await prisma.notification.create({
    data: {
      userId: auth.user.id,
      title: "Visit reminder set",
      body: "We will remind you 24 hours and 2 hours before this visit.",
      href: "/partner/visits",
    },
  });
  await recalculateLeadTemperature(lead.id);
  return Response.json({ ok: true, id: visit.id });
}

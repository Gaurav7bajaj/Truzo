import { prisma } from "@/lib/db";
import { requirePartnerApi } from "@/lib/partner-session";

export async function PATCH(request: Request) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const body = (await request.json()) as Record<string, string | boolean>;
  await prisma.broker.update({
    where: { id: auth.broker.id },
    data: {
      notifyPrefs: { push: Boolean(body.push), sms: Boolean(body.sms), whatsapp: Boolean(body.whatsapp) },
      quietHours: { start: String(body.quietStart ?? "21:00"), end: String(body.quietEnd ?? "08:00") },
      workingHours: { start: String(body.workStart ?? "09:30"), end: String(body.workEnd ?? "19:00") },
      language: String(body.language ?? "en"),
    },
  });
  return Response.json({ ok: true });
}

export async function POST() {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  await prisma.broker.update({ where: { id: auth.broker.id }, data: { sessionVersion: { increment: 1 } } });
  return Response.json({ ok: true });
}

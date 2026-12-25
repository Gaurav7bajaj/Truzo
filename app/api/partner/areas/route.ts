import { prisma } from "@/lib/db";
import { loadAreas } from "@/lib/partner-data";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET() {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  return Response.json(await loadAreas(auth.broker.id));
}

export async function PUT(request: Request) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const body = (await request.json()) as { areas?: Array<{ level: "COUNTRY" | "CITY" | "ZONE" | "LOCALITY"; refKey: string; label: string }> };
  const areas = body.areas ?? [];
  await prisma.brokerArea.deleteMany({ where: { brokerId: auth.broker.id } });
  if (areas.length) {
    await prisma.brokerArea.createMany({
      data: areas.map((area) => ({
        brokerId: auth.broker.id,
        level: area.level,
        refKey: area.refKey,
        label: area.label,
      })),
    });
  }
  return Response.json(await loadAreas(auth.broker.id));
}

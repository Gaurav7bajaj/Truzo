import { prisma } from "@/lib/db";
import { requirePartnerApi } from "@/lib/partner-session";

export async function PATCH(request: Request) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const body = (await request.json()) as Record<string, string | number>;
  await prisma.user.update({
    where: { id: auth.user.id },
    data: {
      name: String(body.name ?? auth.broker.user.name),
      email: String(body.email ?? auth.broker.user.email ?? ""),
    },
  });
  await prisma.broker.update({
    where: { id: auth.broker.id },
    data: {
      agency: String(body.agency ?? ""),
      officeAddress: String(body.officeAddress ?? ""),
      experienceYears: Number(body.experienceYears ?? auth.broker.experienceYears),
      languages: String(body.languages ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      reraAgentNo: String(body.reraAgentNo ?? auth.broker.reraAgentNo),
      reraState: String(body.reraState ?? ""),
    },
  });
  return Response.json({ ok: true });
}

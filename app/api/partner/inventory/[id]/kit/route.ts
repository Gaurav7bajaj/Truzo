import { prisma } from "@/lib/db";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const project = await prisma.project.findUnique({ where: { id }, select: { name: true, priceMin: true, address: true } });
  if (!project) return Response.json({ error: "Project not found." }, { status: 404 });
  const body = `${project.name}\n${project.address}\nPrice from ₹${project.priceMin}\nShared for partner ${auth.broker.partnerCode ?? ""}\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain",
      "Content-Disposition": `attachment; filename="${project.name.replaceAll(" ", "-")}-kit.txt"`,
    },
  });
}

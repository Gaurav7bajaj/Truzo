import { prisma } from "@/lib/db";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const lead = await prisma.lead.findFirst({ where: { id, brokerId: auth.broker.id }, select: { id: true } });
  if (!lead) return Response.json({ error: "Lead not found." }, { status: 404 });
  return new Response(
    `<!doctype html><html lang="en"><body style="font-family:Manrope,sans-serif;background:#F6F3EC;color:#17140E;padding:32px"><h1>Masked call</h1><p>Truzo is connecting this call. The client’s number stays hidden.</p></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

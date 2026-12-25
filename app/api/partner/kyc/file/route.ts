import { prisma } from "@/lib/db";
import { readFileToken } from "@/lib/partner-crypto";
import { readPrivateFile } from "@/lib/partner-files";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET(request: Request) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const parsed = readFileToken(token);
  if (!parsed || parsed.actorId !== auth.user.id) return Response.json({ error: "This link has expired." }, { status: 403 });
  const doc = await prisma.kycDocument.findFirst({ where: { id: parsed.documentId, brokerId: auth.broker.id } });
  if (!doc?.storageKey) return Response.json({ error: "Document not found." }, { status: 404 });
  await prisma.documentAccessLog.create({ data: { documentId: doc.id, actorId: auth.user.id, action: "DOWNLOAD" } });
  const bytes = await readPrivateFile(doc.storageKey);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": doc.mimeType ?? "application/octet-stream",
      "Cache-Control": "private, max-age=60",
    },
  });
}

import { prisma } from "@/lib/db";
import { signFileToken } from "@/lib/partner-crypto";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const doc = await prisma.kycDocument.findFirst({ where: { id, brokerId: auth.broker.id } });
  if (!doc) return Response.json({ error: "Document not found." }, { status: 404 });
  await prisma.documentAccessLog.create({ data: { documentId: doc.id, actorId: auth.user.id, action: "VIEW" } });
  if (!doc.storageKey) {
    return Response.json({
      status: doc.status,
      panMasked: doc.panMasked,
      aadhaar: doc.aadhaarLast4 ? `XXXX XXXX ${doc.aadhaarLast4}` : null,
      note: "The file is held by Truzo verification. This demo record has no uploaded file yet.",
    });
  }
  const token = signFileToken(doc.id, auth.user.id, Date.now() + 5 * 60_000);
  return Response.json({ url: `/api/partner/kyc/file?token=${encodeURIComponent(token)}`, expiresIn: 300 });
}

import { prisma } from "@/lib/db";
import { maskAadhaarLast4, maskPan } from "@/lib/partner-privacy";
import { storePrivateFile } from "@/lib/partner-files";
import { requirePartnerApi } from "@/lib/partner-session";

const KINDS = new Set(["PAN", "AADHAAR_FRONT", "AADHAAR_BACK", "RERA", "CHEQUE", "PHOTO"]);
const TYPES = new Set(["image/jpeg", "image/png", "application/pdf"]);

export async function POST(request: Request) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const form = await request.formData();
  const kind = String(form.get("kind") ?? "");
  const file = form.get("file");
  if (!KINDS.has(kind) || !(file instanceof File)) return Response.json({ error: "Choose a document to upload." }, { status: 400 });
  if (!TYPES.has(file.type) || file.size > 5 * 1024 * 1024) {
    return Response.json({ error: "Use a JPG, PNG or PDF up to 5 MB." }, { status: 400 });
  }

  let panMasked: string | null = null;
  let aadhaarLast4: string | null = null;
  if (kind === "PAN") {
    const pan = String(form.get("pan") ?? "").trim().toUpperCase();
    if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) return Response.json({ error: "Enter a PAN in the form AAAAA9999A." }, { status: 400 });
    panMasked = maskPan(pan);
    await prisma.broker.update({ where: { id: auth.broker.id }, data: { pan: null, panMasked } });
  }
  if (kind.startsWith("AADHAAR")) {
    const last4 = String(form.get("aadhaarLast4") ?? "").replace(/\D/g, "");
    if (!/^\d{4}$/.test(last4)) return Response.json({ error: "Enter only the last 4 digits of Aadhaar." }, { status: 400 });
    aadhaarLast4 = last4;
    await prisma.broker.update({ where: { id: auth.broker.id }, data: { aadhaarMasked: maskAadhaarLast4(last4) } });
  }

  const storageKey = await storePrivateFile(auth.broker.id, kind, Buffer.from(await file.arrayBuffer()));
  const doc = await prisma.kycDocument.upsert({
    where: { brokerId_kind: { brokerId: auth.broker.id, kind: kind as "PAN" } },
    update: { status: "IN_REVIEW", storageKey, mimeType: file.type, byteSize: file.size, panMasked, aadhaarLast4, rejectReason: null },
    create: {
      brokerId: auth.broker.id,
      kind: kind as "PAN",
      status: "IN_REVIEW",
      storageKey,
      mimeType: file.type,
      byteSize: file.size,
      panMasked,
      aadhaarLast4,
    },
  });
  await prisma.broker.update({ where: { id: auth.broker.id }, data: { kycComplete: false, kycStatus: "IN_REVIEW" } });
  return Response.json({ ok: true, id: doc.id, status: doc.status });
}

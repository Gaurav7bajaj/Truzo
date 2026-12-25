import { prisma } from "@/lib/db";
import { createOtp, otpSendAllowed, partnerPhone } from "@/lib/partner-auth";
import { normalizeIdentifier } from "@/lib/phone";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { phone?: string; audience?: string } | null;
  const audience = body?.audience === "partner" ? "partner" : "customer";
  const phone = audience === "partner" ? partnerPhone(body?.phone ?? "") : normalizeIdentifier(body?.phone ?? "");
  if (!phone || !/^\+91\d{10}$/.test(phone)) {
    return Response.json({ ok: false, error: "Enter a 10-digit mobile number." }, { status: 400 });
  }

  if (audience === "customer") {
    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user || user.role !== "BUYER") {
      return Response.json({ ok: false, error: "We couldn't find a Truzo buyer account for that mobile number." }, { status: 404 });
    }
  }

  const allowed = await otpSendAllowed(phone);
  if (!allowed.ok) return Response.json(allowed, { status: 429 });
  await createOtp(phone);
  return Response.json({ ok: true });
}

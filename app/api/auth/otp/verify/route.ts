import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { prisma } from "@/lib/db";
import { CUSTOMER_PARTNER_MESSAGE, ensurePartnerAccount, otpMatches, partnerNext, partnerPhone } from "@/lib/partner-auth";
import { normalizeIdentifier } from "@/lib/phone";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { phone?: string; otp?: string; audience?: string } | null;
  const audience = body?.audience === "partner" ? "partner" : "customer";
  const otp = (body?.otp ?? "").replace(/\D/g, "");
  const phone = audience === "partner" ? partnerPhone(body?.phone ?? "") : normalizeIdentifier(body?.phone ?? "");
  if (!phone || !/^\+91\d{10}$/.test(phone) || otp.length !== 6) {
    return Response.json({ ok: false, error: "Enter the 6-digit code sent to your mobile." }, { status: 400 });
  }

  const matches = await otpMatches(phone, otp);
  if (!matches) {
    return Response.json({ ok: false, error: "That code is incorrect or has expired. Request a new one." }, { status: 401 });
  }

  if (audience === "partner") {
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing?.role === "BUYER") {
      return Response.json({ ok: false, error: CUSTOMER_PARTNER_MESSAGE }, { status: 409 });
    }
    const account = await ensurePartnerAccount(phone);
    if (!account.ok) return Response.json({ ok: false, error: account.error }, { status: 409 });
    try {
      await signIn("credentials", { identifier: phone, otp, audience: "partner", redirect: false });
    } catch (error) {
      if (error instanceof AuthError) {
        return Response.json({ ok: false, error: "That code is incorrect or has expired. Request a new one." }, { status: 401 });
      }
      throw error;
    }
    return Response.json({
      ok: true,
      created: account.created,
      next: account.created ? "/partner/onboarding" : partnerNext(account.kycComplete),
    });
  }

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || user.role !== "BUYER") {
    return Response.json({ ok: false, error: "We couldn't find a Truzo buyer account for that mobile number." }, { status: 404 });
  }
  try {
    await signIn("credentials", { identifier: phone, otp, audience: "customer", redirect: false });
  } catch (error) {
    if (error instanceof AuthError) {
      return Response.json({ ok: false, error: "That code is incorrect or has expired. Request a new one." }, { status: 401 });
    }
    throw error;
  }
  return Response.json({ ok: true, created: false, next: "/account" });
}

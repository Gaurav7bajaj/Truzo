import { prisma } from "@/lib/db";
import { normalizeIdentifier } from "@/lib/phone";

export const CUSTOMER_PARTNER_MESSAGE =
  "This number is registered as a customer. Use a different number for your partner account or contact support.";

export function partnerPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  if (!/^\d{10}$/.test(local)) return null;
  return normalizeIdentifier(local);
}

export function partnerNext(kycComplete: boolean): "/partner/dashboard" | "/partner/onboarding" {
  return kycComplete ? "/partner/dashboard" : "/partner/onboarding";
}

export async function ensurePartnerAccount(phone: string) {
  const existing = await prisma.user.findUnique({
    where: { phone },
    include: { broker: true },
  });
  if (existing?.role === "BUYER" || existing?.role === "ADMIN") {
    return { ok: false as const, error: existing.role === "BUYER" ? CUSTOMER_PARTNER_MESSAGE : "This number cannot be used for a partner account." };
  }
  if (existing?.role === "BROKER") {
    const broker =
      existing.broker ??
      (await prisma.broker.create({
        data: {
          userId: existing.id,
          reraAgentNo: "PENDING",
          experienceYears: 0,
          languages: ["Hindi"],
          bio: "Partner profile pending.",
          kycComplete: false,
        },
      }));
    return { ok: true as const, created: false, kycComplete: broker.kycComplete, user: existing };
  }

  const user = await prisma.user.create({
    data: {
      name: "Truzo Partner",
      phone,
      role: "BROKER",
      broker: {
        create: {
          reraAgentNo: "PENDING",
          experienceYears: 0,
          languages: ["Hindi"],
          bio: "Partner profile pending.",
          kycComplete: false,
        },
      },
    },
    include: { broker: true },
  });
  return { ok: true as const, created: true, kycComplete: false, user };
}

export async function otpSendAllowed(identifier: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const sent = await prisma.otpChallenge.count({
    where: { identifier, createdAt: { gt: hourAgo } },
  });
  if (sent >= 5) return { ok: false, error: "Too many codes sent to this number. Try again in an hour." };
  const recent = await prisma.otpChallenge.findFirst({
    where: { identifier, consumedAt: null, createdAt: { gt: new Date(Date.now() - 30_000) } },
  });
  if (recent) return { ok: false, error: "Please wait 30 seconds before requesting another code." };
  return { ok: true };
}

export async function createOtp(identifier: string) {
  await prisma.otpChallenge.create({
    data: {
      identifier,
      code: "123456",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });
}

function isVercelDemoSqlite(): boolean {
  const url = process.env.DATABASE_URL ?? "";
  return (
    Boolean(process.env.VERCEL) &&
    process.env.NEXT_PUBLIC_DEMO_MODE === "true" &&
    (!url || url.startsWith("file:"))
  );
}

export async function otpMatches(identifier: string, otp: string) {
  const challenge = await prisma.otpChallenge.findFirst({
    where: {
      identifier,
      code: otp,
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });
  if (challenge) return true;
  return isVercelDemoSqlite() && otp === "123456";
}

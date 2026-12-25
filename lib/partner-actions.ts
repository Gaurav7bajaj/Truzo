"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export async function savePartnerKyc(input: { pan: string; aadhaar: string; reraAgentNo: string }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "BROKER") return { ok: false as const, error: "Sign in as a partner to continue." };

  const pan = input.pan.trim().toUpperCase();
  const aadhaar = input.aadhaar.replace(/\D/g, "");
  const reraAgentNo = input.reraAgentNo.trim().toUpperCase();
  if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) return { ok: false as const, error: "Enter a valid PAN." };
  if (!/^\d{4}$/.test(aadhaar)) return { ok: false as const, error: "Enter the last 4 digits of Aadhaar." };
  if (reraAgentNo.length < 6) return { ok: false as const, error: "Enter your RERA number." };

  await prisma.broker.update({
    where: { userId: session.user.id },
    data: {
      pan: null,
      panMasked: `${pan.slice(0, 3)}··${pan.slice(5)}`,
      aadhaarMasked: `XXXX XXXX ${aadhaar}`,
      reraAgentNo,
      kycComplete: true,
      kycStatus: "VERIFIED",
    },
  });
  return { ok: true as const };
}

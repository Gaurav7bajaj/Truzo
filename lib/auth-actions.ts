"use server";

import { AuthError } from "next-auth";
import { z } from "zod";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/db";
import { normalizeIdentifier } from "@/lib/phone";
import { safeCallbackPath } from "@/lib/roles";

const identifierSchema = z.string().trim().min(8).max(20);

async function findBuyer(identifier: string) {
  if (!/^\+91\d{10}$/.test(identifier)) return null;
  const user = await prisma.user.findUnique({ where: { phone: identifier } });
  if (!user || user.role !== "BUYER") return null;
  return user;
}

export async function requestOtp(rawIdentifier: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = identifierSchema.safeParse(rawIdentifier);
  if (!parsed.success) return { ok: false, error: "Enter the mobile number on your Truzo account." };

  const identifier = normalizeIdentifier(parsed.data);
  const user = await findBuyer(identifier);
  if (!user) return { ok: false, error: "We couldn't find a Truzo buyer account for that mobile number." };

  const recent = await prisma.otpChallenge.findFirst({
    where: {
      identifier,
      consumedAt: null,
      createdAt: { gt: new Date(Date.now() - 15_000) },
    },
  });
  if (!recent) {
    await prisma.otpChallenge.create({
      data: {
        identifier,
        code: "123456",
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
  }
  return { ok: true };
}

export async function verifyOtp(
  rawIdentifier: string,
  otp: string,
  callbackUrl: string | null,
): Promise<{ ok: false; error: string } | undefined> {
  const identifier = normalizeIdentifier(rawIdentifier);
  const user = await findBuyer(identifier);
  if (!user) return { ok: false, error: "We couldn't find a Truzo buyer account for that mobile number." };

  try {
    await signIn("credentials", {
      identifier,
      otp,
      redirectTo: safeCallbackPath(callbackUrl, user.role),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "That OTP is incorrect or has expired. Request a new one." };
    }
    throw error;
  }
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}

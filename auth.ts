import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/db";
import { normalizeIdentifier } from "@/lib/phone";

const credentialsSchema = z.object({
  identifier: z.string().min(3),
  otp: z.string().length(6),
});

function demoOtpEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "true" || process.env.NODE_ENV !== "production";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        identifier: { label: "Mobile number" },
        otp: { label: "OTP" },
        audience: { label: "Audience" },
      },
      authorize: async (credentials) => {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;
        if (!demoOtpEnabled() || parsed.data.otp !== "123456") return null;

        const identifier = normalizeIdentifier(parsed.data.identifier);
        if (identifier.includes("@")) return null;
        const challenge = await prisma.otpChallenge.findFirst({
          where: {
            identifier,
            code: parsed.data.otp,
            consumedAt: null,
            expiresAt: { gt: new Date() },
          },
          orderBy: { createdAt: "desc" },
        });
        const vercelDemoSqlite =
          Boolean(process.env.VERCEL) &&
          process.env.NEXT_PUBLIC_DEMO_MODE === "true" &&
          (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:"));
        if (!challenge && !vercelDemoSqlite) return null;

        const user = await prisma.user.findUnique({ where: { phone: identifier }, include: { broker: true } });
        const audience = typeof credentials?.audience === "string" ? credentials.audience : "customer";
        if (!user) return null;
        if (audience === "partner" ? user.role !== "BROKER" : user.role !== "BUYER") return null;

        if (challenge) {
          await prisma.otpChallenge.update({
            where: { id: challenge.id },
            data: { consumedAt: new Date() },
          });
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          sessionVersion: user.broker?.sessionVersion ?? 0,
        };
      },
    }),
  ],
});

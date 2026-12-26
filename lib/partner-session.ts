import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

const PARTNER_INCLUDE = { user: true, areas: true, bankAccount: true } as const;

type SessionPartnerUser = {
  id: string;
  role: string;
  phone?: string | null;
  name?: string | null;
  sessionVersion?: number;
};

function isVercelSqlite(): boolean {
  const url = process.env.DATABASE_URL ?? "";
  return Boolean(process.env.VERCEL) && (!url || url.startsWith("file:"));
}

export async function resolvePartnerForSession(user: SessionPartnerUser) {
  if (user.role !== "BROKER") return null;

  if (user.id) {
    const byId = await prisma.broker.findUnique({
      where: { userId: user.id },
      include: PARTNER_INCLUDE,
    });
    if (byId) return byId;
  }

  if (user.phone) {
    const byPhone = await prisma.user.findUnique({
      where: { phone: user.phone },
      include: { broker: { include: PARTNER_INCLUDE } },
    });
    if (byPhone?.role === "BROKER" && byPhone.broker) return byPhone.broker;
  }

  if (!isVercelSqlite() || !user.id || !user.phone || !/^\+91\d{10}$/.test(user.phone)) {
    return null;
  }

  try {
    const created = await prisma.user.create({
      data: {
        id: user.id,
        name: user.name?.trim() || "Truzo Partner",
        phone: user.phone,
        role: "BROKER",
        broker: {
          create: {
            reraAgentNo: "PENDING",
            experienceYears: 0,
            languages: ["Hindi"],
            bio: "Partner profile pending.",
            kycComplete: false,
            sessionVersion: user.sessionVersion ?? 0,
          },
        },
      },
      include: { broker: { include: PARTNER_INCLUDE } },
    });
    return created.broker;
  } catch {
    const retry = await prisma.broker.findUnique({
      where: { userId: user.id },
      include: PARTNER_INCLUDE,
    });
    if (retry) return retry;
    const retryByPhone = await prisma.user.findUnique({
      where: { phone: user.phone },
      include: { broker: { include: PARTNER_INCLUDE } },
    });
    return retryByPhone?.role === "BROKER" ? retryByPhone.broker : null;
  }
}

export async function requirePartner() {
  const session = await auth();
  if (!session?.user) redirect("/partner/login");
  if (session.user.role !== "BROKER") redirect("/partner/login?notice=customer");

  const broker = await resolvePartnerForSession(session.user);
  if (!broker) redirect("/partner/login");

  const tokenVersion = session.user.sessionVersion ?? 0;
  if (tokenVersion !== broker.sessionVersion) redirect("/partner/login");

  return { user: session.user, broker };
}

export async function requirePartnerApi() {
  const session = await auth();
  if (!session?.user || session.user.role !== "BROKER") {
    return { ok: false as const, status: 401, error: "Sign in as a partner." };
  }
  const broker = await resolvePartnerForSession(session.user);
  if (!broker) return { ok: false as const, status: 401, error: "Sign in as a partner." };
  if ((session.user.sessionVersion ?? 0) !== broker.sessionVersion) {
    return { ok: false as const, status: 401, error: "This session was signed out." };
  }
  return { ok: true as const, user: session.user, broker };
}

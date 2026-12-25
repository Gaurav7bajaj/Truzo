import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export async function requirePartner() {
  const session = await auth();
  if (!session?.user) redirect("/partner/login");
  if (session.user.role !== "BROKER") redirect("/partner/login?notice=customer");

  const broker = await prisma.broker.findUnique({
    where: { userId: session.user.id },
    include: { user: true, areas: true, bankAccount: true },
  });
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
  const broker = await prisma.broker.findUnique({
    where: { userId: session.user.id },
    include: { user: true, areas: true },
  });
  if (!broker) return { ok: false as const, status: 401, error: "Sign in as a partner." };
  if ((session.user.sessionVersion ?? 0) !== broker.sessionVersion) {
    return { ok: false as const, status: 401, error: "This session was signed out." };
  }
  return { ok: true as const, user: session.user, broker };
}

import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export async function buyerIdFromSession(): Promise<string | null> {
  const session = await auth();
  if (!session?.user || session.user.role !== "BUYER") return null;

  if (session.user.id) {
    const byId = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, role: true },
    });
    if (byId?.role === "BUYER") return byId.id;
  }

  if (session.user.phone) {
    const byPhone = await prisma.user.findUnique({
      where: { phone: session.user.phone },
      select: { id: true, role: true },
    });
    if (byPhone?.role === "BUYER") return byPhone.id;
  }

  return null;
}

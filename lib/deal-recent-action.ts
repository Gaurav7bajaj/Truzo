"use server";

import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { prisma } from "@/lib/db";

export async function rememberDealView(projectId: string, dealId?: string): Promise<void> {
  const buyerId = await buyerIdFromSession();
  if (dealId) {
    const now = new Date();
    const deal = await prisma.deal.findFirst({
      where: { id: dealId, projectId, status: "LIVE", startsAt: { lte: now }, endsAt: { gt: now } },
      select: { dealPrice: true },
    });
    if (!deal) return;
    const jar = await cookies();
    let anonymousId = buyerId ? null : jar.get("truzo-visitor")?.value;
    if (!buyerId && !anonymousId) {
      anonymousId = randomUUID();
      jar.set("truzo-visitor", anonymousId, {
        path: "/", httpOnly: true, sameSite: "lax", maxAge: 365 * 86400,
        secure: process.env.AUTH_URL?.startsWith("https://") ?? false,
      });
    }
    await prisma.dealView.create({
      data: { dealId, buyerId, anonymousId, priceAtView: deal.dealPrice },
    });
  }
  if (!buyerId) return;
  await prisma.recentlyViewed.upsert({
    where: { userId_projectId: { userId: buyerId, projectId } },
    update: { viewedAt: new Date() },
    create: { userId: buyerId, projectId },
  });
}

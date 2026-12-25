"use server";

import { revalidatePath } from "next/cache";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { prisma } from "@/lib/db";
import { scoreLead } from "@/lib/leadScoring";
import { normalizeIdentifier } from "@/lib/phone";
import { chooseBroker } from "@/lib/routing";
import { attachWheelWin } from "@/lib/wheel";

export async function claimDeal(
  dealId: string,
  otp?: { phone: string; code: string },
  options?: { lock?: boolean },
): Promise<{ ok: true; code: string; lockedUntil: string | null } | { ok: false; error: string }> {
  let buyerId = await buyerIdFromSession();

  if (!buyerId && otp) {
    const phone = normalizeIdentifier(otp.phone);
    const challenge = await prisma.otpChallenge.findFirst({
      where: {
        identifier: phone,
        code: otp.code,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });
    if (!challenge) return { ok: false, error: "That OTP is incorrect or has expired. Request a new one." };
    const buyer = await prisma.user.findUnique({ where: { phone } });
    if (!buyer || buyer.role !== "BUYER") return { ok: false, error: "Use a buyer mobile number to claim this deal." };
    await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { consumedAt: new Date() } });
    buyerId = buyer.id;
  }

  if (!buyerId) return { ok: false, error: "Sign in with OTP to claim this deal." };

  const deal = await prisma.deal.findUnique({
    where: { id: dealId },
    include: {
      project: { include: { territory: { include: { backups: true } }, collections: true } },
    },
  });
  if (!deal || deal.status !== "LIVE" || deal.endsAt <= new Date() || deal.startsAt > new Date()) {
    return { ok: false, error: "This offer has ended." };
  }

  const existing = await prisma.dealClaim.findFirst({
    where: { dealId: deal.id, buyerId },
  });
  if (existing) {
    if (options?.lock && !existing.lockedUntil) {
      const lockedUntil = new Date(Date.now() + 48 * 3600_000);
      await prisma.dealClaim.update({ where: { id: existing.id }, data: { lockedUntil } });
      revalidatePath("/");
      revalidatePath("/account/deals");
      return { ok: true, code: existing.code, lockedUntil: lockedUntil.toISOString() };
    }
    return { ok: true, code: existing.code, lockedUntil: existing.lockedUntil?.toISOString() ?? null };
  }

  if (deal.unitsOffered !== null && deal.unitsClaimed >= deal.unitsOffered) {
    return { ok: false, error: "This offer is fully claimed." };
  }

  const desk = await prisma.broker.findFirst({ where: { isDesk: true } });
  if (!desk) return { ok: false, error: "The desk is unavailable just now." };

  const previous = await prisma.lead.findFirst({
    where: { buyerId },
    orderBy: { createdAt: "desc" },
    select: { brokerId: true },
  });
  const luxury =
    deal.project.collections.some((item) => item.collection === "LUXURY") || deal.project.priceMin >= 3_00_00_000;
  const route = chooseBroker({
    isLuxury: luxury,
    primaryBrokerId: deal.project.territory.primaryBrokerId,
    backupBrokerIds: deal.project.territory.backups.map((item) => item.brokerId),
    luxuryBrokerId: deal.project.territory.luxuryBrokerId,
    previousBrokerId: previous?.brokerId ?? null,
    skippedBrokerIds: [],
    deskBrokerId: desk.id,
  });

  const buyer = await prisma.user.findUnique({ where: { id: buyerId } });
  const scored = scoreLead({
    claimedDeal: true,
    bookedVisit: false,
    startedLoan: false,
    downloadedPriceSheet: false,
    budgetMatches: buyer?.budgetMax != null && deal.dealPrice <= buyer.budgetMax,
    chatted: false,
    shortlistedTwoInTerritory: false,
    repeatedSiteVisits: false,
    noReplyOver7Days: false,
    budgetMismatch: buyer?.budgetMax != null && deal.dealPrice > buyer.budgetMax,
    inactiveWeeks: 0,
    closed: null,
  });

  const code = `GAP-${deal.id.slice(-4).toUpperCase()}${buyerId.slice(-2).toUpperCase()}`;
  const lockedUntil = options?.lock ? new Date(Date.now() + 48 * 3600_000) : null;
  await prisma.$transaction(async (tx) => {
    const lead =
      (await tx.lead.findFirst({ where: { buyerId, projectId: deal.projectId, dealClaim: null } })) ??
      (await tx.lead.create({
        data: {
          buyerId,
          projectId: deal.projectId,
          brokerId: route.brokerId,
          source: "DEAL_CLAIM",
          score: scored.score,
          temperature: scored.temperature,
          stage: "NEW",
          budget: buyer?.budgetMax ?? null,
          assignedAt: new Date(),
        },
      }));

    const claim = await tx.dealClaim.create({
      data: {
        dealId: deal.id,
        buyerId,
        leadId: lead.id,
        code,
        expiresAt: deal.endsAt,
        lockedUntil,
      },
    });
    await tx.deal.update({
      where: { id: deal.id },
      data: { unitsClaimed: { increment: 1 } },
    });
    await tx.leadEvent.create({
      data: {
        leadId: lead.id,
        type: "DEAL_CLAIMED",
        actorId: buyerId,
        payload: { dealId: deal.id, code },
      },
    });
    await attachWheelWin(tx, buyerId, { claimId: claim.id });
  });

  revalidatePath("/");
  revalidatePath("/account");
  revalidatePath("/account/deals");
  return { ok: true, code, lockedUntil: lockedUntil?.toISOString() ?? null };
}

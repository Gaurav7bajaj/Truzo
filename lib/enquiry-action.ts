"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { scoreLead } from "@/lib/leadScoring";
import { chooseAreaBroker } from "@/lib/partner-routing";
import { normalizeIdentifier } from "@/lib/phone";
import { chooseBroker } from "@/lib/routing";
import { attachWheelWin } from "@/lib/wheel";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(16),
  budget: z.string().trim().min(1),
  locality: z.string().trim().min(1),
  preferredTime: z.string().trim().min(1),
  projectSlug: z.string().trim().min(1).optional(),
});

const budgetMax: Record<string, number> = {
  "Under ₹50 L": 50_00_000,
  "₹50 L–1 Cr": 1_00_00_000,
  "₹1–3 Cr": 3_00_00_000,
  "₹3 Cr+": 8_00_00_000,
};

export async function saveEnquiry(input: z.infer<typeof schema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please complete every field." };

  const phone = normalizeIdentifier(parsed.data.phone);
  if (!/^\+91\d{10}$/.test(phone)) return { ok: false, error: "Enter a 10-digit mobile number." };

  const session = await auth();
  const budget = budgetMax[parsed.data.budget] ?? null;

  const sessionBuyer =
    session?.user.role === "BUYER" && session.user.id
      ? await prisma.user.findUnique({ where: { id: session.user.id } })
      : null;
  let buyer = sessionBuyer ?? (await prisma.user.findUnique({ where: { phone } }));

  if (!buyer) {
    try {
      buyer = await prisma.user.create({
        data: {
          name: parsed.data.name,
          phone,
          role: "BUYER",
          budgetMax: budget,
        },
      });
    } catch {
      buyer = await prisma.user.findUnique({ where: { phone } });
    }
  }

  if (!buyer) return { ok: false, error: "Could not save this enquiry. Try again." };
  if (buyer.role !== "BUYER") {
    return { ok: false, error: "This number belongs to a partner account. Use a buyer number." };
  }

  buyer = await prisma.user.update({
    where: { id: buyer.id },
    data: { name: parsed.data.name, budgetMax: budget ?? buyer.budgetMax },
  });

  const project =
    (parsed.data.projectSlug
      ? await prisma.project.findFirst({
          where: { slug: parsed.data.projectSlug, publishState: "PUBLISHED" },
          include: { territory: { include: { backups: true } }, collections: true },
        })
      : null) ??
    (await prisma.project.findFirst({
      where: {
        publishState: "PUBLISHED",
        territory: { locality: parsed.data.locality },
        ...(budget ? { priceMin: { lte: budget } } : {}),
      },
      include: {
        territory: { include: { backups: true } },
        collections: true,
      },
      orderBy: { featured: "desc" },
    })) ??
    (await prisma.project.findFirst({
      where: { publishState: "PUBLISHED" },
      include: { territory: { include: { backups: true } }, collections: true },
      orderBy: { featured: "desc" },
    }));

  if (!project) return { ok: false, error: "No home is available to attach this enquiry to." };

  const desk = await prisma.broker.findFirst({ where: { isDesk: true } });
  if (!desk) return { ok: false, error: "The desk is unavailable just now." };

  const previous = await prisma.lead.findFirst({
    where: { buyerId: buyer.id },
    orderBy: { createdAt: "desc" },
    select: { brokerId: true },
  });

  const luxury = project.collections.some((item) => item.collection === "LUXURY") || project.priceMin >= 3_00_00_000;
  const referralCode = (await cookies()).get("truzo_ref")?.value;
  const referred = referralCode
    ? await prisma.broker.findFirst({ where: { partnerCode: referralCode, kycComplete: true } })
    : null;
  const areaBrokers = await prisma.broker.findMany({
    where: { isDesk: false, areas: { some: {} } },
    include: {
      areas: true,
      leads: { where: { stage: { notIn: ["BOOKED", "LOST"] } }, select: { id: true } },
    },
  });
  const areaBrokerId = chooseAreaBroker(
    areaBrokers.map((broker) => ({
      id: broker.id,
      kycComplete: broker.kycComplete,
      responseMinutesAvg: broker.responseMinutesAvg,
      openLeads: broker.leads.length,
      areas: broker.areas.map((area) => ({ level: area.level, refKey: area.refKey })),
    })),
    {
      localitySlug: project.territory.slug,
      zoneSlug: project.territory.zone.toLowerCase().replaceAll(" ", "-"),
      citySlug: project.territory.city.toLowerCase().replaceAll(" ", "-"),
    },
  );
  const route = chooseBroker({
    isLuxury: luxury,
    primaryBrokerId: project.territory.primaryBrokerId,
    backupBrokerIds: project.territory.backups.map((item) => item.brokerId),
    luxuryBrokerId: project.territory.luxuryBrokerId,
    previousBrokerId: previous?.brokerId ?? referred?.id ?? areaBrokerId,
    skippedBrokerIds: [],
    deskBrokerId: desk.id,
  });

  const existing = await prisma.lead.findFirst({
    where: { buyerId: buyer.id, projectId: project.id },
  });

  const scored = scoreLead({
    claimedDeal: false,
    bookedVisit: false,
    startedLoan: false,
    downloadedPriceSheet: false,
    budgetMatches: budget !== null && project.priceMin <= budget,
    chatted: false,
    shortlistedTwoInTerritory: false,
    repeatedSiteVisits: false,
    noReplyOver7Days: false,
    budgetMismatch: budget !== null && project.priceMin > budget,
    inactiveWeeks: 0,
    closed: null,
  });

  await prisma.$transaction(async (tx) => {
    const lead =
      existing ??
      (await tx.lead.create({
        data: {
          buyerId: buyer.id,
          projectId: project.id,
          brokerId: route.brokerId,
          firstAttributedBrokerId: route.brokerId,
          attributedAt: new Date(),
          source: "ENQUIRY",
          score: scored.score,
          temperature: scored.temperature,
          stage: "NEW",
          budget,
          assignedAt: new Date(),
        },
      }));

    await tx.leadEvent.create({
      data: {
        leadId: lead.id,
        type: "ENQUIRY",
        actorId: buyer.id,
        payload: {
          name: parsed.data.name,
          phone,
          budget: parsed.data.budget,
          locality: parsed.data.locality,
          preferredTime: parsed.data.preferredTime,
          route: route.reason,
        },
      },
    });
    // A guest entering a buyer's phone number cannot spend that buyer's bonus.
    if (sessionBuyer) await attachWheelWin(tx, sessionBuyer.id, { leadId: lead.id });
  });

  if (sessionBuyer) revalidatePath("/account");
  revalidatePath("/account/enquiries");
  return { ok: true };
}

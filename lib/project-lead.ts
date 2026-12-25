import { prisma } from "@/lib/db";
import { scoreLead } from "@/lib/leadScoring";
import { chooseBroker } from "@/lib/routing";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { normalizeIdentifier } from "@/lib/phone";

export async function ensureBuyer(name: string, phoneRaw: string) {
  const phone = normalizeIdentifier(phoneRaw);
  if (!/^\+91\d{10}$/.test(phone)) return { ok: false as const, error: "Enter a 10-digit mobile number." };

  const sessionId = await buyerIdFromSession();
  const sessionBuyer = sessionId ? await prisma.user.findUnique({ where: { id: sessionId } }) : null;
  let buyer = sessionBuyer ?? (await prisma.user.findUnique({ where: { phone } }));

  if (!buyer) {
    try {
      buyer = await prisma.user.create({ data: { name, phone, role: "BUYER" } });
    } catch {
      buyer = await prisma.user.findUnique({ where: { phone } });
    }
  }
  if (!buyer) return { ok: false as const, error: "Could not save this request. Try again." };
  if (buyer.role !== "BUYER") return { ok: false as const, error: "This number belongs to a partner account. Use a buyer number." };

  buyer = await prisma.user.update({ where: { id: buyer.id }, data: { name } });
  return { ok: true as const, buyer, phone };
}

export async function leadForProject(buyerId: string, projectId: string, source: "ENQUIRY" | "VISIT" | "LOAN" | "CALLBACK") {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { territory: { include: { backups: true } }, collections: true },
  });
  if (!project) return null;

  const desk = await prisma.broker.findFirst({ where: { isDesk: true } });
  if (!desk) return null;

  const previous = await prisma.lead.findFirst({
    where: { buyerId },
    orderBy: { createdAt: "desc" },
    select: { brokerId: true },
  });
  const luxury = project.collections.some((item) => item.collection === "LUXURY") || project.priceMin >= 3_00_00_000;
  const route = chooseBroker({
    isLuxury: luxury,
    primaryBrokerId: project.territory.primaryBrokerId,
    backupBrokerIds: project.territory.backups.map((item) => item.brokerId),
    luxuryBrokerId: project.territory.luxuryBrokerId,
    previousBrokerId: previous?.brokerId ?? null,
    skippedBrokerIds: [],
    deskBrokerId: desk.id,
  });

  const existing = await prisma.lead.findFirst({ where: { buyerId, projectId } });
  if (existing) return existing;

  const scored = scoreLead({
    claimedDeal: false,
    bookedVisit: source === "VISIT",
    startedLoan: source === "LOAN",
    downloadedPriceSheet: false,
    budgetMatches: true,
    chatted: false,
    shortlistedTwoInTerritory: false,
    repeatedSiteVisits: false,
    noReplyOver7Days: false,
    budgetMismatch: false,
    inactiveWeeks: 0,
    closed: null,
  });

  return prisma.lead.create({
    data: {
      buyerId,
      projectId,
      brokerId: route.brokerId,
      source,
      score: scored.score,
      temperature: scored.temperature,
      stage: source === "VISIT" ? "VISIT_SCHEDULED" : "NEW",
      assignedAt: new Date(),
    },
  });
}

import { after, connection } from "next/server";
import { cache } from "react";
import { prisma } from "@/lib/db";
import { formatDealPrice } from "@/lib/format";

const DAY_MS = 86_400_000;
const ALERT_PREFIX = "favourite:";

export type FavouriteSummary = {
  projectId: string;
  dealId: string | null;
  savedPrice: number;
  id: string;
  currentPrice: number;
  priceDropped: boolean;
  endsAt: string | null;
  dealLive: boolean;
};

export type FavouriteAlert = {
  id: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  read: boolean;
};

type DealSnapshot = {
  id: string;
  status: string;
  startsAt: Date;
  endsAt: Date;
  dealPrice: number;
  bannerUrl: string | null;
};

function isLive(deal: DealSnapshot | null | undefined, now: Date): deal is DealSnapshot {
  return Boolean(deal && deal.status === "LIVE" && deal.startsAt <= now && deal.endsAt > now);
}

// Persist new events after the response. Deterministic primary keys make
// concurrent or repeated renders idempotent and leave readAt untouched.
async function storeAlerts(userId: string, alerts: FavouriteAlert[]) {
  const existing = await prisma.notification.findMany({
    where: { userId, id: { in: alerts.map(({ id }) => id) } },
    select: { id: true },
  });
  const seen = new Set(existing.map(({ id }) => id));
  for (const alert of alerts) {
    if (seen.has(alert.id)) continue;
    try {
      await prisma.notification.create({
        data: { id: alert.id, userId, title: alert.title, body: alert.body, href: alert.href },
      });
    } catch (error) {
      if ((error as { code?: string }).code !== "P2002") throw error;
    }
  }
}

export const loadFavouriteDetails = cache(async (userId: string) => {
  await connection();
  const now = new Date();
  const rows = await prisma.favourite.findMany({
    where: { userId, project: { publishState: "PUBLISHED" } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      projectId: true,
      dealId: true,
      savedPrice: true,
      createdAt: true,
      project: {
        select: {
          name: true,
          slug: true,
          priceMin: true,
          developer: { select: { name: true } },
          territory: { select: { locality: true, city: true } },
          media: {
            where: { type: "PHOTO" },
            orderBy: [{ isCover: "desc" }, { order: "asc" }],
            take: 1,
            select: { url: true },
          },
          deals: {
            where: { status: "LIVE", startsAt: { lte: now }, endsAt: { gt: now } },
            orderBy: { endsAt: "asc" },
            take: 1,
            select: { id: true, status: true, startsAt: true, endsAt: true, dealPrice: true, bannerUrl: true },
          },
        },
      },
      deal: {
        select: { id: true, status: true, startsAt: true, endsAt: true, dealPrice: true, bannerUrl: true },
      },
    },
  });

  const alerts: FavouriteAlert[] = [];
  const favourites = rows.map(({ deal, project, ...row }) => {
    const savedDeal = deal && deal.id === row.dealId ? deal : null;
    const liveDeal = isLive(savedDeal, now) ? savedDeal : (project.deals.find((item) => isLive(item, now)) ?? null);
    const currentPrice = liveDeal ? liveDeal.dealPrice : project.priceMin;
    const href = `/projects/${project.slug}`;
    const priceDropped = Boolean(liveDeal && liveDeal.dealPrice < row.savedPrice);
    const endingSoon = Boolean(liveDeal && liveDeal.endsAt.getTime() - now.getTime() <= DAY_MS);

    if (liveDeal && priceDropped) {
      alerts.push({
        id: `${ALERT_PREFIX}${row.id}:price:${liveDeal.id}:${liveDeal.dealPrice}`,
        title: "Price dropped",
        body: `${project.name} is now ${formatDealPrice(liveDeal.dealPrice)}, down from ${formatDealPrice(row.savedPrice)} when you saved it.`,
        href,
        createdAt: now.toISOString(),
        read: false,
      });
    }
    if (liveDeal && endingSoon) {
      alerts.push({
        id: `${ALERT_PREFIX}${row.id}:ending:${liveDeal.id}:${liveDeal.endsAt.getTime()}`,
        title: "Ending soon",
        body: `The offer on ${project.name} ends within 24 hours.`,
        href,
        createdAt: now.toISOString(),
        read: false,
      });
    }

    return {
      ...row,
      createdAt: row.createdAt.toISOString(),
      projectId: row.projectId,
      dealId: row.dealId,
      savedPrice: row.savedPrice,
      currentPrice,
      priceDropped,
      endingSoon,
      dealLive: Boolean(liveDeal),
      endsAt: liveDeal ? liveDeal.endsAt.toISOString() : null,
      liveDealId: liveDeal?.id ?? null,
      name: project.name,
      slug: project.slug,
      href,
      developer: project.developer.name,
      locality: project.territory.locality,
      city: project.territory.city,
      imageUrl: project.media[0]?.url ?? liveDeal?.bannerUrl ?? savedDeal?.bannerUrl ?? "/media/fallback-home.svg",
    };
  });

  if (alerts.length) {
    after(() =>
      storeAlerts(userId, alerts).catch((error) => {
        console.error("Could not store favourite alerts", error);
      }),
    );
  }
  return { favourites, alerts, serverNow: now.getTime() };
});

export async function loadFavourites(userId: string | null): Promise<FavouriteSummary[]> {
  if (!userId) return [];
  const { favourites } = await loadFavouriteDetails(userId);
  return favourites.map(({ projectId, dealId, savedPrice, id, currentPrice, priceDropped, endsAt, dealLive }) => ({
    projectId,
    dealId,
    savedPrice,
    id,
    currentPrice,
    priceDropped,
    endsAt,
    dealLive,
  }));
}

export const loadFavouriteAlerts = cache(async (userId: string): Promise<FavouriteAlert[]> => {
  const { alerts } = await loadFavouriteDetails(userId);
  const stored = await prisma.notification.findMany({
    where: { userId, id: { startsWith: ALERT_PREFIX } },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, title: true, body: true, href: true, createdAt: true, readAt: true },
  });
  const byId = new Map<string, FavouriteAlert>();
  for (const row of stored) {
    byId.set(row.id, {
      id: row.id,
      title: row.title,
      body: row.body,
      href: row.href ?? "/account/favourites",
      createdAt: row.createdAt.toISOString(),
      read: Boolean(row.readAt),
    });
  }
  for (const alert of alerts) {
    if (!byId.has(alert.id)) byId.set(alert.id, alert);
  }
  return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});

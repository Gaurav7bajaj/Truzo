import { HEATMAP_CITIES } from "@/prisma/seed-data/heatmap-world";
import { citySlug } from "@/lib/cities";
import { prisma } from "@/lib/db";

export type HeatTile = {
  slug: string;
  name: string;
  deals: number;
  totalSaving: number;
  maxSaving: number;
  avgSavingPct: number;
  endingToday: number;
  avgPricePerSqft: number;
  topProject: string | null;
};

export type HeatLevel = "city" | "zone" | "locality";

type LiveDeal = {
  referencePrice: number;
  dealPrice: number;
  waivedCharges: number;
  giftValue: number;
  endsAt: Date;
  project: {
    name: string;
    avgPricePerSqft: number;
    territory: {
      city: string;
      zone: string;
      locality: string;
      slug: string;
      avgPricePerSqft: number | null;
      zoneRef: { slug: string; name: string; city: { slug: string; name: string } } | null;
    };
  };
};

function savingOf(deal: LiveDeal): number {
  return Math.max(0, deal.referencePrice - deal.dealPrice) + deal.waivedCharges + deal.giftValue;
}

function pctOf(deal: LiveDeal): number {
  if (deal.referencePrice <= 0) return 0;
  return (savingOf(deal) / deal.referencePrice) * 100;
}

function summarize(name: string, slug: string, rows: LiveDeal[], now: Date): HeatTile {
  const day = new Date(now);
  day.setHours(24, 0, 0, 0);
  const endingToday = rows.filter((deal) => deal.endsAt < day).length;
  const top = [...rows].sort((a, b) => savingOf(b) - savingOf(a))[0];
  const avgSavingPct = rows.length ? rows.reduce((sum, deal) => sum + pctOf(deal), 0) / rows.length : 0;
  const rates = rows.map((deal) => deal.project.territory.avgPricePerSqft || deal.project.avgPricePerSqft).filter((value) => value > 0);
  return {
    slug,
    name,
    deals: rows.length,
    totalSaving: rows.reduce((sum, deal) => sum + savingOf(deal), 0),
    maxSaving: rows.reduce((max, deal) => Math.max(max, savingOf(deal)), 0),
    avgSavingPct: Math.round(avgSavingPct * 10) / 10,
    endingToday,
    avgPricePerSqft: rates.length ? Math.round(rates.reduce((sum, value) => sum + value, 0) / rates.length) : 0,
    topProject: top?.project.name ?? null,
  };
}

async function liveDeals(): Promise<LiveDeal[]> {
  const now = new Date();
  return prisma.deal.findMany({
    where: { status: "LIVE", endsAt: { gt: now }, startsAt: { lte: now } },
    select: {
      referencePrice: true,
      dealPrice: true,
      waivedCharges: true,
      giftValue: true,
      endsAt: true,
      project: {
        select: {
          name: true,
          avgPricePerSqft: true,
          territory: {
            select: {
              city: true,
              zone: true,
              locality: true,
              slug: true,
              avgPricePerSqft: true,
              zoneRef: { select: { slug: true, name: true, city: { select: { slug: true, name: true } } } },
            },
          },
        },
      },
    },
  });
}

export async function loadHeatmap(level: HeatLevel, parent: string | null): Promise<HeatTile[]> {
  const now = new Date();
  const deals = await liveDeals();
  const allowed = new Set<string>(HEATMAP_CITIES);

  if (level === "city") {
    const cities = await prisma.city.findMany({ orderBy: { name: "asc" } });
    return cities
      .filter((city) => allowed.has(city.name as (typeof HEATMAP_CITIES)[number]))
      .map((city) => summarize(city.name, city.slug, deals.filter((deal) => deal.project.territory.city === city.name), now))
      .sort((a, b) => b.deals - a.deals);
  }

  if (level === "zone") {
    const city = await prisma.city.findFirst({
      where: { OR: [{ slug: parent ?? "" }, { name: parent ?? "" }] },
      include: { zones: { orderBy: { name: "asc" } } },
    });
    if (!city || !allowed.has(city.name as (typeof HEATMAP_CITIES)[number])) return [];
    return city.zones.map((zone) =>
      summarize(
        zone.name,
        zone.slug,
        deals.filter((deal) => deal.project.territory.zoneRef?.slug === zone.slug),
        now,
      ),
    );
  }

  const zone = await prisma.zone.findFirst({
    where: { slug: parent ?? "" },
    include: { localities: { where: { locality: { not: "" } }, orderBy: { locality: "asc" } } },
  });
  if (!zone) return [];
  return zone.localities.map((locality) =>
    summarize(
      locality.locality,
      citySlug(locality.locality),
      deals.filter((deal) => deal.project.territory.slug === locality.slug),
      now,
    ),
  );
}

export async function loadUrgency() {
  const now = new Date();
  const inThreeHours = new Date(now.getTime() + 3 * 3600_000);
  const [endingSoon, claims, promo] = await Promise.all([
    prisma.deal.count({ where: { status: "LIVE", endsAt: { gt: now, lte: inThreeHours }, startsAt: { lte: now } } }),
    prisma.dealClaim.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        deal: {
          select: {
            referencePrice: true,
            dealPrice: true,
            waivedCharges: true,
            giftValue: true,
            project: { select: { name: true, territory: { select: { locality: true } } } },
          },
        },
      },
    }),
    prisma.setting.findUnique({ where: { key: "promo.priceLockWindow" } }),
  ]);

  const promoValue = promo?.value as { label?: string; closesAt?: string } | null;
  return {
    endingSoon,
    promoLabel: promoValue?.closesAt && Date.parse(promoValue.closesAt) > now.getTime() ? promoValue.label ?? "" : "",
    ticker: claims.map((claim) => {
      const saving = Math.max(0, claim.deal.referencePrice - claim.deal.dealPrice) + claim.deal.waivedCharges + claim.deal.giftValue;
      return {
        id: claim.id,
        locality: claim.deal.project.territory.locality,
        project: claim.deal.project.name,
        saving,
        createdAt: claim.createdAt.toISOString(),
      };
    }),
  };
}

export async function loadLockNudge(buyerId: string | null) {
  if (!buyerId) return null;
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * 3600_000);
  const claim = await prisma.dealClaim.findFirst({
    where: {
      buyerId,
      OR: [{ lockedUntil: null, deal: { endsAt: { gt: now, lte: soon } } }, { lockedUntil: { gt: now, lte: soon } }],
    },
    orderBy: { createdAt: "desc" },
    include: { deal: { include: { project: true } } },
  });
  if (!claim) return null;
  const endsAt = claim.lockedUntil && claim.lockedUntil > now ? claim.lockedUntil : claim.deal.endsAt;
  return { project: claim.deal.project.name, endsAt: endsAt.toISOString(), locked: Boolean(claim.lockedUntil) };
}

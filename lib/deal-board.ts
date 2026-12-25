import { citySlug } from "@/lib/cities";
import { prisma } from "@/lib/db";
import { dealMeter, effectiveValue, savingsAmount, type DealMeter, type DealTypeName } from "@/lib/deals";
import { formatAreaRange, formatBhkList } from "@/lib/format";

export type DealListing = {
  id: string;
  projectId: string;
  title: string;
  subtitle: string;
  type: DealTypeName;
  slug: string;
  projectName: string;
  developer: string;
  locality: string;
  localitySlug: string;
  city: string;
  citySlug: string;
  zone: string;
  zoneSlug: string;
  imageUrl: string;
  images: { url: string; alt: string }[];
  referencePrice: number;
  dealPrice: number;
  waivedCharges: number;
  giftValue: number;
  effectivePrice: number;
  savings: number;
  unitsOffered: number | null;
  unitsClaimed: number;
  claimsLast24h: number;
  viewsToday: number;
  hot: boolean;
  endsAt: string;
  dealOfDay: boolean;
  terms: string;
  bhkLabel: string;
  areaLabel: string;
  carpetMin: number;
  pricePerSqft: number;
  localityAvgPerSqft: number;
  meter: DealMeter;
  expert: { name: string; photoUrl: string | null; rating: number } | null;
  gifts: string[];
  eligibility: string | null;
};

export const DEAL_TYPE_LABEL: Record<DealTypeName, string> = {
  PRICE_DROP: "Price drop",
  LIGHTNING: "Lightning",
  EARLY_BIRD: "Early bird",
  CHARGES_WAIVED: "Charges waived",
  STAMP_DUTY_COVERED: "Stamp duty",
  GIFT_BUNDLE: "Gift bundle",
  BANK_OFFER: "Bank offer",
  FESTIVE: "Festive",
};

export const DEAL_TYPE_TAG: Record<DealTypeName, string> = {
  PRICE_DROP: "Price drop",
  LIGHTNING: "Lightning",
  EARLY_BIRD: "Early bird",
  CHARGES_WAIVED: "Waived",
  STAMP_DUTY_COVERED: "Stamp duty",
  GIFT_BUNDLE: "Gifts",
  BANK_OFFER: "HDFC",
  FESTIVE: "Festive",
};

export async function loadLiveDeals(slug?: string, dealId?: string): Promise<DealListing[]> {
  const now = new Date();
  const deals = await prisma.deal.findMany({
    where: {
      id: dealId, project: { slug, publishState: "PUBLISHED" },
      status: "LIVE", endsAt: { gt: now }, startsAt: { lte: now },
    },
    include: {
      project: {
        include: {
          developer: true,
          territory: { include: { primaryBroker: { include: { user: true } }, zoneRef: true } },
          configurations: true,
          media: { where: { type: "PHOTO" }, orderBy: [{ isCover: "desc" }, { order: "asc" }], take: 6 },
          giftBundles: { where: { validTill: { gt: now } }, include: { items: { include: { product: true } } }, take: 1 },
        },
      },
    },
    orderBy: [{ isDealOfDay: "desc" }, { endsAt: "asc" }],
  });

  const localityIds = [...new Set(deals.map((deal) => deal.project.territoryId))];
  const localityProjects = await prisma.project.findMany({
    where: { territoryId: { in: localityIds }, publishState: "PUBLISHED" },
    select: { territoryId: true, avgPricePerSqft: true },
  });
  const localityAvg = new Map<string, number>();
  for (const id of localityIds) {
    const rows = localityProjects.filter((project) => project.territoryId === id);
    const avg = rows.length ? Math.round(rows.reduce((sum, row) => sum + row.avgPricePerSqft, 0) / rows.length) : 0;
    localityAvg.set(id, avg);
  }

  const since = new Date(now.getTime() - 24 * 3600_000);
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const dealIds = deals.map((deal) => deal.id);
  const [recentClaims, todayViews] = await Promise.all([
    prisma.dealClaim.groupBy({
      by: ["dealId"],
      where: { dealId: { in: dealIds }, createdAt: { gte: since } },
      _count: { _all: true },
    }),
    prisma.dealView.groupBy({
      by: ["dealId"],
      where: { dealId: { in: dealIds }, viewedAt: { gte: startOfDay } },
      _count: { _all: true },
    }),
  ]);
  const claims24 = new Map(recentClaims.map((row) => [row.dealId, row._count._all]));
  const viewsToday = new Map(todayViews.map((row) => [row.dealId, row._count._all]));
  const hotIds = new Set(
    [...deals]
      .sort((a, b) => (claims24.get(b.id) ?? 0) - (claims24.get(a.id) ?? 0))
      .slice(0, 3)
      .filter((deal) => (claims24.get(deal.id) ?? 0) > 0)
      .map((deal) => deal.id),
  );

  return deals.map((deal) => {
    const carpets = deal.project.configurations.map((item) => item.carpetArea);
    const carpetMin = carpets.length ? Math.min(...carpets) : 0;
    const carpetMax = carpets.length ? Math.max(...carpets) : 0;
    const pricePerSqft = carpetMin > 0 ? Math.round(deal.dealPrice / carpetMin) : deal.project.avgPricePerSqft;
    const localityAvgPerSqft = localityAvg.get(deal.project.territoryId) || deal.project.avgPricePerSqft;
    const images = deal.project.media.map((item) => ({
      url: item.url,
      alt: item.caption ?? `${deal.project.name} photo`,
    }));
    const broker = deal.project.territory.primaryBroker;
    const bundle = deal.project.giftBundles[0];

    return {
      id: deal.id,
      projectId: deal.projectId,
      title: deal.title,
      subtitle: deal.subtitle,
      type: deal.type,
      slug: deal.project.slug,
      projectName: deal.project.name,
      developer: deal.project.developer.name,
      locality: deal.project.territory.locality,
      localitySlug: citySlug(deal.project.territory.locality),
      city: deal.project.territory.city,
      citySlug: citySlug(deal.project.territory.city),
      zone: deal.project.territory.zone,
      zoneSlug: deal.project.territory.zoneRef?.slug ?? citySlug(deal.project.territory.zone),
      imageUrl: images[0]?.url ?? deal.bannerUrl ?? "/media/fallback-home.svg",
      images: images.length ? images : [{ url: deal.bannerUrl ?? "/media/fallback-home.svg", alt: deal.project.name }],
      referencePrice: deal.referencePrice,
      dealPrice: deal.dealPrice,
      waivedCharges: deal.waivedCharges,
      giftValue: deal.giftValue,
      effectivePrice: Math.max(0, effectiveValue(deal)),
      savings: savingsAmount(deal.referencePrice, deal.dealPrice) + deal.waivedCharges + deal.giftValue,
      unitsOffered: deal.unitsOffered,
      unitsClaimed: deal.unitsClaimed,
      claimsLast24h: claims24.get(deal.id) ?? 0,
      viewsToday: viewsToday.get(deal.id) ?? 0,
      hot: hotIds.has(deal.id),
      endsAt: deal.endsAt.toISOString(),
      dealOfDay: deal.isDealOfDay,
      terms: deal.terms,
      bhkLabel: formatBhkList(deal.project.configurations.map((item) => item.bhk)),
      areaLabel: formatAreaRange(carpetMin, carpetMax),
      carpetMin,
      pricePerSqft,
      localityAvgPerSqft,
      meter: dealMeter(pricePerSqft, localityAvgPerSqft),
      expert: broker
        ? { name: broker.user.name, photoUrl: broker.photoUrl, rating: broker.rating }
        : null,
      gifts: bundle?.items.map((item) => `${item.product.brand} ${item.product.model}`) ?? [],
      eligibility: bundle?.eligibility ?? null,
    };
  });
}

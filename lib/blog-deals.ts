import { prisma } from "@/lib/db";
import { savingsAmount, type DealTypeName } from "@/lib/deals";
import type { DealFilter } from "@/lib/blog";

export type BlogDeal = {
  id: string;
  slug: string;
  projectName: string;
  locality: string;
  city: string;
  type: DealTypeName;
  imageUrl: string;
  imageAlt: string;
  dealPrice: number;
  referencePrice: number;
  savings: number;
  unitsLeft: number | null;
  endsAt: string;
  dealOfDay: boolean;
};

type InventoryDeal = BlogDeal & {
  localitySlug: string;
  citySlug: string;
  zoneSlug: string;
  status: string;
};

const TYPE_ALIASES: Record<string, DealTypeName> = {
  "stamp-duty": "STAMP_DUTY_COVERED",
  stamp_duty_covered: "STAMP_DUTY_COVERED",
  "price-drop": "PRICE_DROP",
  price_drop: "PRICE_DROP",
  "bank-offer": "BANK_OFFER",
  bank_offer: "BANK_OFFER",
  "charges-waived": "CHARGES_WAIVED",
  charges_waived: "CHARGES_WAIVED",
  lightning: "LIGHTNING",
  "early-bird": "EARLY_BIRD",
  festive: "FESTIVE",
  "gift-bundle": "GIFT_BUNDLE",
};

function norm(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function localityMatches(deal: InventoryDeal, locality: string) {
  const wanted = norm(locality);
  const hay = [deal.localitySlug, deal.zoneSlug, norm(deal.locality), norm(deal.city)].map(norm);
  if (hay.some((item) => item === wanted || item.endsWith(`-${wanted}`) || item.includes(wanted))) return true;
  if (wanted === "dwarka-expressway") return hay.some((item) => item.includes("dwarka-expressway") || item === "gurugram-expressway");
  return false;
}

export function matchesDealFilter(deal: InventoryDeal, filter: DealFilter) {
  if (filter.type) {
    const key = norm(filter.type);
    if (key === "ready-to-move") {
      if (deal.status !== "READY_TO_MOVE") return false;
    } else if (key === "under-construction") {
      if (deal.status !== "UNDER_CONSTRUCTION") return false;
    } else {
      const type = TYPE_ALIASES[key] ?? (filter.type.toUpperCase() as DealTypeName);
      if (deal.type !== type) return false;
    }
  }
  if (filter.locality && !localityMatches(deal, filter.locality)) return false;
  if (filter.city && norm(deal.city) !== norm(filter.city) && deal.citySlug !== norm(filter.city)) return false;
  return true;
}

export async function loadBlogInventory(): Promise<InventoryDeal[]> {
  const now = new Date();
  const deals = await prisma.deal.findMany({
    where: { status: "LIVE", endsAt: { gt: now }, startsAt: { lte: now }, project: { publishState: "PUBLISHED" } },
    include: {
      project: {
        include: {
          territory: { include: { zoneRef: true } },
          media: { where: { type: "PHOTO" }, orderBy: [{ isCover: "desc" }, { order: "asc" }], take: 1 },
        },
      },
    },
    orderBy: [{ isDealOfDay: "desc" }, { endsAt: "asc" }],
  });
  return deals.map((deal) => {
    const territory = deal.project.territory;
    const photo = deal.project.media[0];
    return {
      id: deal.id,
      slug: deal.project.slug,
      projectName: deal.project.name,
      locality: territory.locality,
      city: territory.city,
      type: deal.type,
      imageUrl: photo?.url ?? deal.bannerUrl ?? "/media/fallback-home.svg",
      imageAlt: photo?.caption ?? `${deal.project.name}, ${territory.locality}`,
      dealPrice: deal.dealPrice,
      referencePrice: deal.referencePrice,
      savings: savingsAmount(deal.referencePrice, deal.dealPrice) + deal.waivedCharges + deal.giftValue,
      unitsLeft: deal.unitsOffered === null ? null : Math.max(0, deal.unitsOffered - deal.unitsClaimed),
      endsAt: deal.endsAt.toISOString(),
      dealOfDay: deal.isDealOfDay,
      localitySlug: territory.slug,
      citySlug: norm(territory.city),
      zoneSlug: territory.zoneRef?.slug ?? norm(territory.zone),
      status: deal.project.status,
    };
  });
}

export function compactDeal(deal: InventoryDeal): BlogDeal {
  const { localitySlug: _a, citySlug: _b, zoneSlug: _c, status: _d, ...dealCard } = deal;
  void _a;
  void _b;
  void _c;
  void _d;
  return dealCard;
}

export function dealsForFilter(inventory: InventoryDeal[], filter: DealFilter | null) {
  if (!filter) return [];
  return inventory.filter((deal) => matchesDealFilter(deal, filter));
}

export async function loadBlogDeals(filter: DealFilter | null) {
  const inventory = await loadBlogInventory();
  return dealsForFilter(inventory, filter).map(compactDeal);
}

export function parseDealFilter(params: URLSearchParams): DealFilter | null {
  const filter: DealFilter = {};
  const type = params.get("type");
  const locality = params.get("locality");
  const city = params.get("city");
  if (type) filter.type = type;
  if (locality) filter.locality = locality;
  if (city) filter.city = city;
  return filter.type || filter.locality || filter.city ? filter : null;
}

export function dealFilterQuery(filter: DealFilter) {
  const params = new URLSearchParams();
  if (filter.type) params.set("type", filter.type);
  if (filter.locality) params.set("locality", filter.locality);
  if (filter.city) params.set("city", filter.city);
  return params.toString();
}

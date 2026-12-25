import type { Configuration, Deal, Developer, Media, Project, ProjectCollection, Territory } from "@prisma/client";
import { formatAreaRange, formatBhkList, formatPriceOnwards } from "@/lib/format";

export type MarketCard = {
  slug: string;
  name: string;
  developer: string;
  locality: string;
  city: string;
  zone: string;
  status: "NEW_LAUNCH" | "UNDER_CONSTRUCTION" | "READY_TO_MOVE";
  bhkLabel: string;
  areaLabel: string;
  priceLabel: string;
  priceMin: number;
  avgPsf: number;
  imageUrl: string;
  imageAlt: string;
  hasDeal: boolean;
  expertName: string;
  featured: boolean;
  luxury: boolean;
  collection: "GROWING" | "READY" | "LUXURY" | null;
  homeType: "apartment" | "villa" | "builder-floor" | "penthouse";
  localitySlug: string;
};

export type MarketProject = Project & {
  developer: Developer;
  territory: Territory & {
    primaryBroker: { user: { name: string } } | null;
  };
  configurations: Configuration[];
  collections: ProjectCollection[];
  media: Media[];
  deals: Deal[];
};

export function toMarketCard(project: MarketProject): MarketCard {
  const carpets = project.configurations.map((item) => item.carpetArea);
  const minArea = carpets.length > 0 ? Math.min(...carpets) : 0;
  const maxArea = carpets.length > 0 ? Math.max(...carpets) : 0;
  const cover = project.media.find((item) => item.isCover) ?? project.media[0];
  return {
    slug: project.slug,
    name: project.name,
    developer: project.developer.name,
    locality: project.territory.locality,
    city: project.territory.city,
    zone: project.territory.zone,
    status: project.status,
    bhkLabel: formatBhkList(project.configurations.map((item) => item.bhk)),
    areaLabel: formatAreaRange(minArea, maxArea),
    priceLabel: formatPriceOnwards(project.priceMin),
    priceMin: project.priceMin,
    avgPsf: project.avgPricePerSqft,
    imageUrl: cover?.url ?? "/media/fallback-home.svg",
    imageAlt: cover?.caption ?? `${project.name} exterior`,
    hasDeal: project.deals.some((deal) => deal.status === "LIVE"),
    expertName: project.territory.primaryBroker?.user.name ?? "ApnaGhar desk",
    featured: project.featured,
    luxury: project.collections.some((item) => item.collection === "LUXURY") || project.priceMin >= 3_00_00_000,
    collection: project.collections[0]?.collection ?? null,
    homeType: homeTypeOf(project),
    localitySlug: project.territory.slug,
  };
}

function homeTypeOf(project: MarketProject): MarketCard["homeType"] {
  const text = `${project.name} ${project.signatureFeature ?? ""} ${project.description}`.toLowerCase();
  if (text.includes("penthouse") || text.includes("sky terrace")) return "penthouse";
  if (text.includes("villa") || project.floors <= 4) return "villa";
  if (text.includes("builder floor") || (project.floors <= 4 && project.totalUnits <= 16)) return "builder-floor";
  return "apartment";
}

export const marketProjectInclude = {
  developer: true,
  territory: { include: { primaryBroker: { include: { user: true } } } },
  configurations: true,
  collections: true,
  media: { where: { type: "PHOTO" as const }, orderBy: { order: "asc" as const }, take: 1 },
  deals: { where: { status: "LIVE" as const }, take: 1 },
};

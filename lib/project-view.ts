import type { Configuration, Deal, Developer, Media, Project, Territory } from "@prisma/client";
import { formatAreaRange, formatBhkList, formatPriceOnwards } from "@/lib/format";

export type ProjectCardData = {
  slug: string;
  name: string;
  developer: string;
  locality: string;
  city: string;
  status: "NEW_LAUNCH" | "UNDER_CONSTRUCTION" | "READY_TO_MOVE";
  bhkLabel: string;
  areaLabel: string;
  priceLabel: string;
  imageUrl: string;
  imageAlt: string;
  hasDeal: boolean;
};

export type ProjectCardSource = Project & {
  developer: Developer;
  territory: Territory;
  configurations: Configuration[];
  media: Media[];
  deals: Deal[];
};

export function toProjectCard(project: ProjectCardSource): ProjectCardData {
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
    status: project.status,
    bhkLabel: formatBhkList(project.configurations.map((item) => item.bhk)),
    areaLabel: formatAreaRange(minArea, maxArea),
    priceLabel: formatPriceOnwards(project.priceMin),
    imageUrl: cover?.url ?? "/media/fallback-home.svg",
    imageAlt: cover?.caption ?? `${project.name} exterior`,
    hasDeal: project.deals.length > 0,
  };
}

import { buyerIdFromSession } from "@/lib/buyer-session";
import { marketProjectInclude, toMarketCard, type MarketCard } from "@/lib/catalogue";
import { matchesCity, type CityFilter, CITY_FILTERS } from "@/lib/cities";
import { prisma } from "@/lib/db";

export type CatalogueQuery = {
  q?: string;
  city?: string;
  type?: string;
  budget?: string;
  locality?: string;
  developer?: string;
  collection?: "GROWING" | "READY" | "LUXURY";
};

function budgetRange(budget: string | undefined): { min: number; max: number } | null {
  if (budget === "under-50") return { min: 0, max: 50_00_000 };
  if (budget === "50-100") return { min: 50_00_000, max: 1_00_00_000 };
  if (budget === "100-300") return { min: 1_00_00_000, max: 3_00_00_000 };
  if (budget === "300-plus") return { min: 3_00_00_000, max: Number.POSITIVE_INFINITY };
  return null;
}

export async function loadCatalogue(query: CatalogueQuery): Promise<{ projects: MarketCard[]; saved: string[] }> {
  const userId = await buyerIdFromSession();
  const [rows, saved] = await Promise.all([
    prisma.project.findMany({
      where: { publishState: "PUBLISHED" },
      include: marketProjectInclude,
      orderBy: { priceMin: "asc" },
    }),
    userId
      ? prisma.shortlist.findMany({ where: { userId }, select: { project: { select: { slug: true } } } })
      : Promise.resolve([]),
  ]);

  const city = CITY_FILTERS.includes(query.city as CityFilter) ? (query.city as CityFilter) : "ALL";
  const needle = query.q?.trim().toLowerCase() ?? "";
  const range = budgetRange(query.budget);

  const projects = rows.map(toMarketCard).filter((project) => {
    if (query.collection && project.collection !== query.collection) return false;
    if (!matchesCity(project, city)) return false;
    if (query.type && project.homeType !== query.type) return false;
    if (query.locality && project.localitySlug !== query.locality) return false;
    if (query.developer && project.developer !== query.developer) return false;
    if (range && (project.priceMin < range.min || project.priceMin >= range.max)) return false;
    if (!needle) return true;
    return `${project.name} ${project.locality} ${project.developer} ${project.city}`.toLowerCase().includes(needle);
  });

  return { projects, saved: saved.map((item) => item.project.slug) };
}

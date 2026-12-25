import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { dealMeter, savingsAmount } from "@/lib/deals";
import { formatBhkList } from "@/lib/format";
import { allInclusive, componentValue } from "@/lib/price-math";
import type { AssistBrief, ExpertCard, MatchCard } from "@/lib/assist/types";

export const projectInclude = {
  developer: true,
  territory: { include: { primaryBroker: { include: { user: true } } } },
  rera: true,
  configurations: { include: { priceComponents: true } },
  amenities: { include: { amenity: true } },
  media: { orderBy: { order: "asc" as const } },
  nearbyPlaces: true,
  deals: true,
  giftBundles: { include: { items: { include: { product: true } } } },
  bankApprovals: { include: { bank: { include: { rates: true } } } },
} satisfies Prisma.ProjectInclude;

export type LoadedProject = Prisma.ProjectGetPayload<{ include: typeof projectInclude }>;

export function liveDeal(project: LoadedProject, now = new Date()) {
  return project.deals
    .filter((deal) => deal.status === "LIVE" && deal.startsAt <= now && deal.endsAt > now)
    .sort((a, b) => a.dealPrice - b.dealPrice)[0] ?? null;
}

export function chosenConfig(project: LoadedProject, bhk?: number[]) {
  const configs = [...project.configurations].sort((a, b) => a.basePrice - b.basePrice);
  if (bhk?.length) {
    const match = configs.find((config) => bhk.includes(config.bhk));
    if (match) return match;
  }
  return configs[0] ?? null;
}

export function allInFor(project: LoadedProject, bhk?: number[]) {
  const config = chosenConfig(project, bhk);
  const deal = liveDeal(project);
  const dealConfig = deal?.configurationId
    ? project.configurations.find((item) => item.id === deal.configurationId) ?? config
    : config;
  const configAllIn = dealConfig
    ? allInclusive(dealConfig.basePrice, dealConfig.superArea, dealConfig.priceComponents)
    : project.priceMin;
  if (!deal || !dealConfig) {
    return { allIn: configAllIn, reference: configAllIn, savings: 0, deal: null, config: dealConfig };
  }
  const extras = dealConfig.priceComponents.reduce(
    (sum, part) => sum + componentValue(part, dealConfig.superArea, dealConfig.basePrice),
    0,
  );
  const allIn = Math.max(0, deal.dealPrice + extras - deal.waivedCharges);
  const reference = deal.referencePrice + extras;
  return {
    allIn,
    reference,
    savings: savingsAmount(deal.referencePrice, deal.dealPrice) + deal.waivedCharges + deal.giftValue,
    deal,
    config: dealConfig,
  };
}

function nearest(project: LoadedProject, category: "METRO" | "SCHOOL") {
  const places = project.nearbyPlaces.filter((place) => place.category === category).sort((a, b) => a.distanceKm - b.distanceKm);
  return places[0] ?? null;
}

export function expertOf(project: LoadedProject): ExpertCard | null {
  const broker = project.territory.primaryBroker;
  if (!broker) return null;
  return {
    id: broker.id,
    name: broker.user.name,
    photoUrl: broker.photoUrl,
    rating: broker.rating,
    experienceYears: broker.experienceYears,
    languages: Array.isArray(broker.languages) ? broker.languages.map(String) : [],
    locality: project.territory.locality,
    bio: broker.bio,
    responseMinutesAvg: broker.responseMinutesAvg,
  };
}

export function toMatch(project: LoadedProject, brief: AssistBrief): MatchCard {
  const priced = allInFor(project, brief.bhk);
  const metro = nearest(project, "METRO");
  const school = nearest(project, "SCHOOL");
  const cover = project.media.find((item) => item.isCover) ?? project.media[0];
  const reasons: string[] = [];
  let score = 40;

  if (brief.budgetMax) {
    if (priced.allIn <= brief.budgetMax) {
      score += 18;
      reasons.push("Within your all-in budget");
    } else if (priced.allIn <= brief.budgetMax * 1.1) {
      score += 4;
      reasons.push("Slightly over budget");
    } else {
      score -= 20;
    }
  }
  if (brief.bhk?.length && project.configurations.some((config) => brief.bhk?.includes(config.bhk))) {
    score += 10;
  }
  if (metro) {
    if (metro.distanceKm <= 1.5) {
      score += 10;
      reasons.push(`${metro.distanceKm} km to ${metro.name}`);
    } else if (metro.distanceKm <= 3) {
      score += 5;
    }
  }
  if (school && school.distanceKm <= 2) {
    score += 6;
    reasons.push(`School ${school.distanceKm} km away`);
  }
  if (brief.possessionBy) {
    const by = Date.parse(brief.possessionBy);
    if (Number.isFinite(by) && project.possessionDate.getTime() <= by) {
      score += 8;
      reasons.push("Possession on time");
    }
  } else if (project.status === "READY_TO_MOVE") {
    score += 4;
  }
  if (priced.savings > 0) {
    score += Math.min(8, Math.round((priced.savings / Math.max(priced.allIn, 1)) * 80));
    reasons.push("Live deal savings");
  }
  const psf = priced.config ? priced.allIn / Math.max(priced.config.carpetArea, 1) : project.avgPricePerSqft;
  const meter = dealMeter(psf, project.territory.avgPricePerSqft ?? project.avgPricePerSqft);
  if (meter === "GREAT") {
    score += 6;
    reasons.push("Strong Deal Meter");
  } else if (meter === "GOOD") {
    score += 3;
  }
  if (brief.mustHaves?.length) {
    const amenities = project.amenities.map((item) => item.amenity.name.toLowerCase());
    for (const want of brief.mustHaves) {
      const needle = want.toLowerCase();
      if (amenities.some((name) => name.includes(needle) || needle.includes(name))) score += 2;
    }
  }
  score = Math.max(0, Math.min(98, score));
  const unitsLeft = priced.deal?.unitsOffered == null ? null : Math.max(0, priced.deal.unitsOffered - priced.deal.unitsClaimed);

  return {
    projectId: project.id,
    dealId: priced.deal?.id ?? null,
    slug: project.slug,
    name: project.name,
    locality: project.territory.locality,
    city: project.territory.city,
    imageUrl: cover?.url ?? "/media/fallback-home.svg",
    imageAlt: cover?.caption || project.name,
    score,
    reasons: reasons.slice(0, 3),
    allInPrice: priced.allIn,
    referencePrice: priced.deal ? priced.reference : null,
    savings: priced.savings,
    endsAt: priced.deal?.endsAt.toISOString() ?? null,
    unitsLeft,
    bhkLabel: formatBhkList(project.configurations.map((config) => config.bhk)),
    status: project.status,
    metroKm: metro?.distanceKm ?? null,
    schoolKm: school?.distanceKm ?? null,
    possession: project.possessionLabel || project.possessionDate.toISOString().slice(0, 10),
    lat: project.lat,
    lng: project.lng,
  };
}

export async function loadProjects(where: Prisma.ProjectWhereInput = {}) {
  return prisma.project.findMany({
    where: { publishState: "PUBLISHED", ...where },
    include: projectInclude,
  });
}

export async function findProject(id: string) {
  const direct = await prisma.project.findFirst({
    where: { publishState: "PUBLISHED", OR: [{ id }, { slug: id }] },
    include: projectInclude,
  });
  if (direct) return direct;
  const deal = await prisma.deal.findUnique({ where: { id }, select: { projectId: true } });
  if (!deal) return null;
  return prisma.project.findFirst({ where: { id: deal.projectId, publishState: "PUBLISHED" }, include: projectInclude });
}

export function matchesPlace(project: LoadedProject, places: string[]) {
  if (!places.length) return true;
  const hay = `${project.territory.city} ${project.territory.zone} ${project.territory.locality} ${project.territory.slug}`.toLowerCase();
  return places.some((place) => {
    const needle = place.toLowerCase().replace(/gurgaon/g, "gurugram");
    return hay.includes(needle) || needle.split(/\s+/).every((part) => part.length > 2 && hay.includes(part));
  });
}

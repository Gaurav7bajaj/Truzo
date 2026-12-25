import { cache } from "react";
import type { DealListing } from "@/lib/deal-board";
import { loadLiveDeals } from "@/lib/deal-board";
import { marketProjectInclude, toMarketCard, type MarketCard } from "@/lib/catalogue";
import { prisma } from "@/lib/db";
import { jsonStringArray } from "@/lib/utils";
import { allInclusive, bookingAmount, componentValue } from "@/lib/price-math";

export type DetailMedia = {
  id: string;
  type: "PHOTO" | "VIDEO" | "TOUR_360" | "PROGRESS";
  category: "EXTERIOR" | "INTERIOR" | "AMENITY" | "PROGRESS" | "VIDEO" | "TOUR_360";
  url: string;
  caption: string;
  takenAt: string | null;
};

export type DetailAmenity = { name: string; icon: string; group: "LIFESTYLE" | "SPORTS" | "KIDS" | "SAFETY" | "GREEN" };

export type DetailConfig = {
  id: string;
  bhk: number;
  label: string;
  carpetArea: number;
  builtUpArea: number;
  superArea: number;
  basePrice: number;
  floorPlanUrl: string;
  pricePerSqft: number;
  allInclusive: number;
  bookingAmount: number;
  parts: { label: string; value: number }[];
};

export type DetailPlace = {
  id: string;
  category: string;
  name: string;
  distanceKm: number;
  travelMinutes: number;
  lat: number;
  lng: number;
};

export type ProjectDetail = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  type: string;
  status: "NEW_LAUNCH" | "UNDER_CONSTRUCTION" | "READY_TO_MOVE";
  collection: "GROWING" | "READY" | "LUXURY" | null;
  priceMin: number;
  possessionLabel: string;
  lastUpdatedAt: string;
  towers: number;
  totalUnits: number;
  lat: number;
  lng: number;
  locality: string;
  localitySlug: string;
  city: string;
  localityHighlights: string[];
  developer: {
    name: string;
    slug: string;
    logoUrl: string;
    about: string;
    establishedYear: number;
    projectsDelivered: number;
    ongoingProjects: number;
    citiesPresent: string[];
  };
  expert: {
    name: string;
    photoUrl: string | null;
    rating: number;
    languages: string[];
    phone: string | null;
  } | null;
  rera: {
    state: string;
    reraNumber: string;
    validTill: string;
    promoterName: string;
    portalUrl: string;
    lastCheckedAt: string;
    possessionDate: string;
  } | null;
  media: DetailMedia[];
  amenities: DetailAmenity[];
  configurations: DetailConfig[];
  nearby: DetailPlace[];
  faqs: { question: string; answer: string }[];
  gifts: {
    title: string;
    eligibility: string;
    validTill: string;
    total: number;
    items: { brand: string; model: string; imageUrl: string; mrp: number; category: string }[];
  } | null;
  deal: DealListing | null;
  similar: MarketCard[];
  banks: {
    name: string;
    rateFrom: number;
    processingFeeLabel: string;
    maxTenureYears: number;
    approved: boolean;
  }[];
};

export const loadProjectDetail = cache(async (slug: string, offerId?: string): Promise<ProjectDetail | null> => {
  const project = await prisma.project.findUnique({
    where: { slug },
    include: {
      developer: true,
      territory: { include: { primaryBroker: { include: { user: true } } } },
      collections: true,
      rera: true,
      configurations: { include: { priceComponents: true }, orderBy: { bhk: "asc" } },
      amenities: { include: { amenity: true } },
      media: { orderBy: { order: "asc" } },
      nearbyPlaces: { orderBy: { distanceKm: "asc" } },
      faqs: { orderBy: { order: "asc" } },
      giftBundles: { include: { items: { include: { product: true } } }, take: 1 },
      bankApprovals: true,
    },
  });
  if (!project || project.publishState !== "PUBLISHED") return null;

  const [liveDeals, banks, localityProjects, budgetProjects] = await Promise.all([
    loadLiveDeals(),
    prisma.bank.findMany({ include: { rates: { orderBy: { effectiveFrom: "desc" }, take: 1 } }, orderBy: { name: "asc" } }),
    prisma.project.findMany({
      where: { publishState: "PUBLISHED", territoryId: project.territoryId, id: { not: project.id } },
      include: marketProjectInclude,
      take: 6,
    }),
    prisma.project.findMany({
      where: {
        publishState: "PUBLISHED",
        id: { not: project.id },
        priceMin: { gte: Math.round(project.priceMin * 0.8), lte: Math.round(project.priceMin * 1.2) },
      },
      include: marketProjectInclude,
      take: 12,
    }),
  ]);

  const similarMap = new Map<string, MarketCard>();
  for (const item of localityProjects) similarMap.set(item.slug, toMarketCard(item));
  for (const item of budgetProjects) {
    if (similarMap.size >= 6) break;
    if (!similarMap.has(item.slug)) similarMap.set(item.slug, toMarketCard(item));
  }

  const approved = new Set(project.bankApprovals.map((row) => row.bankId));
  const bundle = project.giftBundles[0];
  const broker = project.territory.primaryBroker;

  return {
    id: project.id,
    slug: project.slug,
    name: project.name,
    tagline: project.tagline || project.signatureFeature || project.territory.locality,
    description: project.description,
    type: project.type,
    status: project.status,
    collection: project.collections[0]?.collection ?? null,
    priceMin: project.priceMin,
    possessionLabel: project.possessionLabel || (project.status === "READY_TO_MOVE" ? "Immediate" : project.possessionDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" })),
    lastUpdatedAt: (project.lastUpdatedAt ?? project.updatedAt).toISOString(),
    towers: project.towers,
    totalUnits: project.totalUnits,
    lat: project.lat,
    lng: project.lng,
    locality: project.territory.locality,
    localitySlug: project.territory.slug,
    city: project.territory.city,
    localityHighlights: jsonStringArray(project.territory.highlights),
    developer: {
      name: project.developer.name,
      slug: project.developer.slug,
      logoUrl: project.developer.logoUrl,
      about: project.developer.about,
      establishedYear: project.developer.establishedYear,
      projectsDelivered: project.developer.projectsDelivered,
      ongoingProjects: project.developer.ongoingProjects,
      citiesPresent: jsonStringArray(project.developer.citiesPresent),
    },
    expert: broker
      ? {
          name: broker.user.name,
          photoUrl: broker.photoUrl,
          rating: broker.rating,
          languages: jsonStringArray(broker.languages),
          phone: broker.user.phone,
        }
      : null,
    rera: project.rera
      ? {
          state: project.rera.state,
          reraNumber: project.rera.reraNumber,
          validTill: project.rera.validTill.toISOString(),
          promoterName: project.rera.promoterName,
          portalUrl: project.rera.portalUrl,
          lastCheckedAt: project.rera.lastCheckedAt.toISOString(),
          possessionDate: project.possessionDate.toISOString(),
        }
      : null,
    media: project.media.map((item) => ({
      id: item.id,
      type: item.type,
      category: item.category,
      url: item.url,
      caption: item.caption ?? project.name,
      takenAt: item.takenAt?.toISOString() ?? null,
    })),
    amenities: project.amenities.map((row) => ({
      name: row.amenity.name,
      icon: row.amenity.icon,
      group: row.amenity.group,
    })),
    configurations: project.configurations.map((config) => {
      const parts = config.priceComponents.map((part) => ({
        label: part.label,
        value: componentValue({ label: part.label, amount: part.amount, kind: part.kind }, config.superArea, config.basePrice),
      }));
      return {
        id: config.id,
        bhk: config.bhk,
        label: config.label,
        carpetArea: config.carpetArea,
        builtUpArea: config.builtUpArea,
        superArea: config.superArea,
        basePrice: config.basePrice,
        floorPlanUrl: config.floorPlanUrl,
        pricePerSqft: config.superArea ? Math.round(config.basePrice / config.superArea) : project.avgPricePerSqft,
        allInclusive: allInclusive(
          config.basePrice,
          config.superArea,
          config.priceComponents.map((part) => ({ label: part.label, amount: part.amount, kind: part.kind })),
        ),
        bookingAmount: bookingAmount(config.basePrice),
        parts,
      };
    }),
    nearby: project.nearbyPlaces.map((place) => ({
      id: place.id,
      category: place.category,
      name: place.name,
      distanceKm: place.distanceKm,
      travelMinutes: place.travelMinutes,
      lat: place.lat,
      lng: place.lng,
    })),
    faqs: project.faqs.map((faq) => ({ question: faq.question, answer: faq.answer })),
    gifts: bundle
      ? {
          title: bundle.title,
          eligibility: bundle.eligibility,
          validTill: bundle.validTill.toISOString(),
          total: bundle.items.reduce((sum, item) => sum + item.product.mrp * item.qty, 0),
          items: bundle.items.map((item) => ({
            brand: item.product.brand,
            model: item.product.model,
            imageUrl: item.product.imageUrl,
            mrp: item.product.mrp,
            category: item.product.category,
          })),
        }
      : null,
    deal:
      (offerId ? liveDeals.find((deal) => deal.slug === project.slug && deal.id === offerId) : undefined) ??
      liveDeals.find((deal) => deal.slug === project.slug) ??
      null,
    similar: [...similarMap.values()].slice(0, 6),
    banks: banks.map((bank) => ({
      name: bank.name,
      rateFrom: bank.rates[0]?.rateFrom ?? 8.5,
      processingFeeLabel: bank.processingFeeLabel,
      maxTenureYears: bank.maxTenureYears,
      approved: approved.has(bank.id),
    })),
  };
});

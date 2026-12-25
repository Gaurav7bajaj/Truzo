import { z } from "zod";
import { marketProjectInclude, toMarketCard, type MarketCard } from "@/lib/catalogue";
import { formatBhkList } from "@/lib/format";
import { prisma } from "@/lib/db";
import { HERO_POSTER, HERO_VIDEO, SHOWCASE_POSTER, SHOWCASE_VIDEO } from "@/prisma/seed-data/media";
import { savingsAmount } from "@/lib/deals";

const trendSchema = z.object({
  points: z.array(z.object({ label: z.string(), psf: z.number() })),
});
const distributionSchema = z.object({
  listings: z.number(),
  median: z.number(),
  bars: z.array(z.object({ band: z.string(), count: z.number(), highlight: z.boolean() })),
});
const registrationSchema = z.object({
  transactions: z.number(),
  grossCr: z.number(),
  rate: z.number(),
  note: z.string(),
});
const heatmapSchema = z.object({
  image: z.string(),
  places: z.array(z.object({ name: z.string(), top: z.number(), left: z.number() })),
});

export type HomeDeal = {
  id: string;
  title: string;
  slug: string;
  locality: string;
  city: string;
  zone: string;
  imageUrl: string;
  referencePrice: number;
  dealPrice: number;
  unitsOffered: number | null;
  unitsClaimed: number;
  endsAt: string;
  lightning: boolean;
  bhkLabel: string;
  savings: number;
  giftValue: number;
  waivedCharges: number;
};

export type HomeReel = {
  id: string;
  slug: string;
  name: string;
  city: string;
  zone: string;
  headline: string;
  highlight: string;
  posterUrl: string;
  videoUrl: string;
};

export type InsightCard =
  | { kind: "HEATMAP"; city: string; title: string; callout: string; image: string; places: { name: string; top: number; left: number }[] }
  | { kind: "TREND"; city: string; title: string; callout: string; points: { label: string; psf: number }[] }
  | { kind: "DISTRIBUTION"; city: string; title: string; callout: string; listings: number; median: number; bars: { band: string; count: number; highlight: boolean }[] }
  | { kind: "REGISTRATIONS"; city: string; title: string; callout: string; transactions: number; grossCr: number; rate: number; note: string };

export type HomeLocality = {
  slug: string;
  name: string;
  city: string;
  zone: string;
  count: number;
  avgPsf: number;
  imageUrl: string;
};

export type HomePayload = {
  hero: { videoUrl: string; posterUrl: string; rating: number; families: number; soldCr: number };
  showcase: { videoUrl: string; posterUrl: string; projectName: string; line: string };
  trust: { families: number; projects: number; experts: number; soldCr: number; banks: number };
  collections: { key: string; title: string; line: string; count: number; imageUrl: string; href: string }[];
  nextDropAt: string | null;
  reels: HomeReel[];
  projects: MarketCard[];
  savedSlugs: string[];
  deals: HomeDeal[];
  insights: InsightCard[];
  banks: { name: string; logoUrl: string; rateFrom: number }[];
  localities: HomeLocality[];
  developers: { name: string; logoUrl: string; projects: number }[];
  testimonials: { name: string; city: string; quote: string; rating: number; project: string; avatarUrl: string | null }[];
  suggestions: { kind: "Locality" | "Project" | "Developer"; label: string; hint: string; href: string; city: string; zone: string }[];
  footer: {
    disclaimer: string;
    rera: string;
    localities: { label: string; count: number }[];
    developers: string[];
  };
};

function numberSetting(value: unknown, fallback: number): number {
  return typeof value === "number" ? value : fallback;
}

function stringSetting(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

export async function loadHome(userId: string | null): Promise<HomePayload> {
  const [projects, reels, deals, insights, banks, developers, testimonials, settings, saved] = await Promise.all([
    prisma.project.findMany({
      where: { publishState: "PUBLISHED" },
      include: marketProjectInclude,
      orderBy: { priceMin: "asc" },
    }),
    prisma.projectReel.findMany({
      include: { project: { include: { territory: true } } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.deal.findMany({
      where: { status: "LIVE", startsAt: { lte: new Date() }, endsAt: { gt: new Date() } },
      include: {
        project: {
          include: {
            territory: true,
            configurations: true,
            media: { where: { type: "PHOTO" }, orderBy: { order: "asc" }, take: 1 },
          },
        },
      },
      orderBy: { endsAt: "asc" },
    }),
    prisma.marketInsight.findMany({ orderBy: [{ city: "asc" }, { sortOrder: "asc" }] }),
    prisma.bank.findMany({ include: { rates: { orderBy: { effectiveFrom: "desc" }, take: 1 } }, orderBy: { name: "asc" } }),
    prisma.developer.findMany({ include: { _count: { select: { projects: true } } }, orderBy: { name: "asc" } }),
    prisma.testimonial.findMany({ where: { audience: "BUYER" }, include: { project: true }, orderBy: { createdAt: "asc" } }),
    prisma.setting.findMany(),
    userId
      ? prisma.shortlist.findMany({ where: { userId }, select: { project: { select: { slug: true } } } })
      : Promise.resolve([]),
  ]);

  const setting = new Map(settings.map((item) => [item.key, item.value]));
  const cards = projects.map(toMarketCard);
  const inCollection = (key: "GROWING" | "READY" | "LUXURY") =>
    projects.filter((project) => project.collections.some((item) => item.collection === key));
  const growing = inCollection("GROWING");
  const ready = inCollection("READY");
  const luxury = inCollection("LUXURY");
  const dealProjects = new Set(deals.map((deal) => deal.projectId));

  const collectionImage = (list: typeof projects, fallback: number) => {
    const cover = list[0]?.media[0]?.url;
    return cover ?? cards[fallback]?.imageUrl ?? HERO_POSTER;
  };

  const lightning = deals.filter((deal) => deal.type === "LIGHTNING");
  const nextDrop = lightning[0]?.endsAt ?? deals[0]?.endsAt ?? null;

  const localityMap = new Map<string, HomeLocality>();
  for (const project of projects) {
    const current = localityMap.get(project.territory.slug);
    const image = project.media[0]?.url ?? HERO_POSTER;
    if (!current) {
      localityMap.set(project.territory.slug, {
        slug: project.territory.slug,
        name: project.territory.locality,
        city: project.territory.city,
        zone: project.territory.zone,
        count: 1,
        avgPsf: project.avgPricePerSqft,
        imageUrl: image,
      });
    } else {
      current.avgPsf = Math.round((current.avgPsf * current.count + project.avgPricePerSqft) / (current.count + 1));
      current.count += 1;
    }
  }

  const parsedInsights: InsightCard[] = [];
  for (const insight of insights) {
    if (insight.kind === "HEATMAP") {
      const payload = heatmapSchema.safeParse(insight.payload);
      if (!payload.success) continue;
      parsedInsights.push({ kind: "HEATMAP", city: insight.city, title: insight.title, callout: insight.callout, ...payload.data });
    } else if (insight.kind === "TREND") {
      const payload = trendSchema.safeParse(insight.payload);
      if (!payload.success) continue;
      parsedInsights.push({ kind: "TREND", city: insight.city, title: insight.title, callout: insight.callout, points: payload.data.points });
    } else if (insight.kind === "DISTRIBUTION") {
      const payload = distributionSchema.safeParse(insight.payload);
      if (!payload.success) continue;
      parsedInsights.push({ kind: "DISTRIBUTION", city: insight.city, title: insight.title, callout: insight.callout, ...payload.data });
    } else if (insight.kind === "REGISTRATIONS") {
      const payload = registrationSchema.safeParse(insight.payload);
      if (!payload.success) continue;
      parsedInsights.push({ kind: "REGISTRATIONS", city: insight.city, title: insight.title, callout: insight.callout, ...payload.data });
    }
  }

  const suggestions = [
    ...[...localityMap.values()].map((item) => ({
      kind: "Locality" as const,
      label: item.name,
      hint: item.city,
      href: `/homes?locality=${item.slug}`,
      city: item.city,
      zone: item.zone,
    })),
    ...cards.map((item) => ({
      kind: "Project" as const,
      label: item.name,
      hint: `${item.locality}, ${item.city}`,
      href: `/projects/${item.slug}`,
      city: item.city,
      zone: item.zone,
    })),
    ...developers.map((item) => ({
      kind: "Developer" as const,
      label: item.name,
      hint: `${item._count.projects} projects`,
      href: `/homes?developer=${encodeURIComponent(item.name)}`,
      city: "",
      zone: "",
    })),
  ];

  return {
    hero: {
      videoUrl: stringSetting(setting.get("hero.videoUrl"), HERO_VIDEO),
      posterUrl: stringSetting(setting.get("hero.posterUrl"), HERO_POSTER),
      rating: numberSetting(setting.get("trust.rating"), 4.8),
      families: numberSetting(setting.get("trust.families"), 2400),
      soldCr: numberSetting(setting.get("trust.soldCr"), 1200),
    },
    showcase: {
      videoUrl: SHOWCASE_VIDEO,
      posterUrl: SHOWCASE_POSTER,
      projectName: cards.find((item) => item.featured)?.name ?? cards[0]?.name ?? "a featured home",
      line: "A clubhouse that feels like a private resort",
    },
    trust: {
      families: numberSetting(setting.get("trust.families"), 2400),
      projects: numberSetting(setting.get("trust.projects"), 180),
      experts: numberSetting(setting.get("trust.experts"), 60),
      soldCr: numberSetting(setting.get("trust.soldCr"), 1200),
      banks: banks.length,
    },
    collections: [
      { key: "growing", title: "Growing Projects", line: "Buy early, while the project is still taking shape.", count: growing.length, imageUrl: collectionImage(growing, 0), href: "/growing" },
      { key: "ready", title: "Ready to Move", line: "Keys in hand, with the occupancy certificate on file.", count: ready.length, imageUrl: collectionImage(ready, 1), href: "/ready-to-move" },
      { key: "luxury", title: "Luxury", line: "Residences from ₹3 Cr, shown by private viewing.", count: luxury.length, imageUrl: collectionImage(luxury, 2), href: "/luxury" },
      { key: "deals", title: "Deals for You", line: "Verified developer offers, for a limited time.", count: dealProjects.size, imageUrl: collectionImage(projects.filter((item) => dealProjects.has(item.id)), 3), href: "/" },
    ],
    nextDropAt: nextDrop ? nextDrop.toISOString() : null,
    reels: reels.map((reel) => ({
      id: reel.id,
      slug: reel.project.slug,
      name: reel.project.name,
      city: reel.project.territory.city,
      zone: reel.project.territory.zone,
      headline: reel.headline,
      highlight: reel.highlight,
      posterUrl: reel.posterUrl,
      videoUrl: reel.videoUrl,
    })),
    projects: cards,
    savedSlugs: saved.map((item) => item.project.slug),
    deals: deals.map((deal) => ({
      id: deal.id,
      title: deal.project.name,
      slug: deal.project.slug,
      locality: deal.project.territory.locality,
      city: deal.project.territory.city,
      zone: deal.project.territory.zone,
      imageUrl: deal.project.media[0]?.url ?? deal.bannerUrl ?? HERO_POSTER,
      referencePrice: deal.referencePrice,
      dealPrice: deal.dealPrice,
      unitsOffered: deal.unitsOffered,
      unitsClaimed: deal.unitsClaimed,
      endsAt: deal.endsAt.toISOString(),
      lightning: deal.type === "LIGHTNING",
      bhkLabel: formatBhkList(deal.project.configurations.map((item) => item.bhk)),
      savings: savingsAmount(deal.referencePrice, deal.dealPrice) + deal.waivedCharges + deal.giftValue,
      giftValue: deal.giftValue,
      waivedCharges: deal.waivedCharges,
    })),
    insights: parsedInsights,
    banks: banks.map((bank) => ({
      name: bank.name,
      logoUrl: bank.logoUrl,
      rateFrom: bank.rates[0]?.rateFrom ?? 8.5,
    })),
    localities: [...localityMap.values()].sort((a, b) => b.count - a.count || b.avgPsf - a.avgPsf),
    developers: developers.map((developer) => ({
      name: developer.name,
      logoUrl: developer.logoUrl,
      projects: developer._count.projects,
    })),
    testimonials: testimonials.map((item) => ({
      name: item.name,
      city: item.city,
      quote: item.quote,
      rating: item.rating,
      project: item.project?.name ?? "A home in Delhi NCR",
      avatarUrl: item.avatarUrl,
    })),
    suggestions,
    footer: {
      disclaimer: stringSetting(setting.get("footer.disclaimer"), "Images are artist's impressions. Prices subject to change."),
      rera: stringSetting(setting.get("footer.reraSample"), "DLRERA2026A0001"),
      localities: [...localityMap.values()]
        .sort((a, b) => b.count - a.count)
        .slice(0, 6)
        .map((item) => ({ label: `${item.name}, ${item.city}`, count: item.count })),
      developers: developers.slice(0, 6).map((item) => item.name),
    },
  };
}

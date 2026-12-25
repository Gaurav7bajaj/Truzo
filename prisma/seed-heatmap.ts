import type { PrismaClient, User } from "@prisma/client";
import { CITY_DEAL_TARGETS, HEATMAP_CITIES } from "./seed-data/heatmap-world";
import { LOCALITIES } from "./seed-data/world";
import { hashString, photoUrl } from "./seed-data/media";

type BuiltProject = {
  id: string;
  slug: string;
  name: string;
  priceMin: number;
  locality: string;
  city: string;
};

const NAME_STEMS = [
  "Aarav",
  "Meadow",
  "Crest",
  "Grove",
  "Haven",
  "Vista",
  "Orchid",
  "Maple",
  "Cedar",
  "Lotus",
  "Pearl",
  "Ridge",
  "Willow",
  "Amber",
  "Sage",
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function reraFor(city: string, index: number) {
  if (city === "Delhi") return { state: "Delhi", number: `DLRERA2026H${String(index + 1).padStart(4, "0")}`, portal: "https://www.rera.delhi.gov.in/" };
  if (city === "Gurugram") return { state: "Haryana", number: `RC/REP/HARERA/GGM/920/700/2026/${index + 1}`, portal: "https://haryanarera.gov.in/" };
  if (city === "Mumbai" || city === "Pune") return { state: "Maharashtra", number: `P518000${47000 + index}`, portal: "https://maharera.mahaonline.gov.in/" };
  if (city === "Bengaluru") return { state: "Karnataka", number: `PRM/KA/RERA/1251/446/PR/${180000 + index}`, portal: "https://rera.karnataka.gov.in/" };
  if (city === "Hyderabad") return { state: "Telangana", number: `P0240000${54000 + index}`, portal: "https://rera.telangana.gov.in/" };
  if (city === "Chennai") return { state: "Tamil Nadu", number: `TN/01/Building/${1800 + index}/2026`, portal: "https://www.rera.tn.gov.in/" };
  return { state: "Uttar Pradesh", number: `UPRERAPRJ${480000 + index}`, portal: "https://www.up-rera.in/" };
}

function nextSundayClose(from: Date): Date {
  const ist = new Date(from.getTime() + 5.5 * 3600_000);
  const day = ist.getUTCDay();
  const add = day === 0 ? 7 : 7 - day;
  const sunday = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + add, 18, 29, 0));
  return sunday;
}

export async function seedHeatmapCatalogue(
  prisma: PrismaClient,
  input: {
    now: Date;
    buyers: User[];
    deskId: string;
    built: BuiltProject[];
  },
) {
  const { now, buyers, deskId } = input;
  const developers = await prisma.developer.findMany({ select: { id: true, name: true } });
  const territories = await prisma.territory.findMany({
    where: { locality: { not: "" } },
    select: { id: true, slug: true, city: true, locality: true, lat: true, lng: true, primaryBrokerId: true },
  });
  const territoryBySlug = new Map(territories.map((row) => [row.slug, row]));

  const live = await prisma.deal.findMany({
    where: { status: "LIVE", endsAt: { gt: now }, startsAt: { lte: now } },
    include: { project: { include: { territory: true } } },
  });
  const liveByCity = new Map<string, number>();
  for (const deal of live) {
    liveByCity.set(deal.project.territory.city, (liveByCity.get(deal.project.territory.city) ?? 0) + 1);
  }

  let extraIndex = 0;
  const extraProjects: BuiltProject[] = [];

  for (const city of HEATMAP_CITIES) {
    const target = CITY_DEAL_TARGETS[city];
    const have = liveByCity.get(city) ?? 0;
    const need = Math.max(0, target - have);
    const localities = LOCALITIES.filter((item) => item.city === city);
    if (localities.length === 0) throw new Error(`No localities for ${city}`);

    for (let n = 0; n < need; n += 1) {
      const locality = localities[n % localities.length];
      const territory = locality ? territoryBySlug.get(locality.slug) : undefined;
      const developer = developers[extraIndex % developers.length];
      if (!locality || !territory || !developer) throw new Error(`Heatmap seed missing link in ${city}`);

      const stem = NAME_STEMS[extraIndex % NAME_STEMS.length] ?? "Haven";
      const name = `${stem} ${locality.locality} ${n + 1}`;
      const slug = slugify(`${name}-${city}`);
      const psf = 7200 + (hashString(slug) % 14000);
      const carpet = 980 + (hashString(slug + "c") % 620);
      const superArea = Math.round(carpet * 1.35);
      const priceMin = Math.round((psf * superArea) / 1000) * 1000;
      const priceMax = priceMin + 40_00_000;
      const rera = reraFor(city, extraIndex);
      const created = await prisma.project.create({
        data: {
          name,
          slug,
          developerId: developer.id,
          territoryId: territory.id,
          status: extraIndex % 3 === 0 ? "READY_TO_MOVE" : "UNDER_CONSTRUCTION",
          address: `${locality.locality}, ${city}`,
          lat: (territory.lat ?? locality.lat) + ((hashString(slug) % 40) - 20) / 20000,
          lng: (territory.lng ?? locality.lng) + ((hashString(slug + "x") % 40) - 20) / 20000,
          landAreaAcres: 3.4,
          towers: 3,
          floors: 16,
          totalUnits: 220,
          launchDate: new Date(now.getTime() - 400 * 86_400_000),
          possessionDate: new Date(now.getTime() + 500 * 86_400_000),
          priceMin,
          priceMax,
          avgPricePerSqft: psf,
          launchPricePerSqft: Math.round(psf * 0.92),
          tagline: `${locality.locality} homes with a live offer`,
          description: `${name} is a sample catalogue home in ${locality.locality}, ${city}.`,
          highlights: [`${locality.locality} address`, "Sample inventory for the deals map"],
          constructionPercent: 62,
          publishState: "PUBLISHED",
          isSample: true,
          collections: { create: [{ collection: "GROWING", isSample: true }] },
          rera: {
            create: {
              state: rera.state,
              reraNumber: rera.number,
              validTill: new Date(now.getTime() + 800 * 86_400_000),
              promoterName: developer.name,
              portalUrl: rera.portal,
              lastCheckedAt: now,
              isSample: true,
            },
          },
          configurations: {
            create: [
              {
                bhk: 2,
                label: "2 BHK",
                carpetArea: carpet,
                builtUpArea: Math.round(carpet * 1.15),
                superArea,
                basePrice: priceMin,
                floorPlanUrl: "/media/fallback-home.svg",
                isSample: true,
              },
              {
                bhk: 3,
                label: "3 BHK",
                carpetArea: carpet + 280,
                builtUpArea: Math.round((carpet + 280) * 1.15),
                superArea: superArea + 360,
                basePrice: priceMax,
                floorPlanUrl: "/media/fallback-home.svg",
                isSample: true,
              },
            ],
          },
          media: {
            create: [
              {
                type: "PHOTO",
                category: "EXTERIOR",
                url: photoUrl(extraIndex, 1200),
                caption: `${name} exterior`,
                order: 0,
                isCover: true,
                isSample: true,
              },
            ],
          },
        },
      });

      const savingsPct = 4 + (hashString(slug + "s") % 12);
      const savings = Math.round((priceMin * savingsPct) / 100 / 1000) * 1000;
      const hoursLeft =
        extraIndex < 8 ? 1 + (extraIndex % 3) : extraIndex < 18 ? 3 + (extraIndex % 4) : extraIndex % 5 === 0 ? 8 + (extraIndex % 10) : 24 + (extraIndex % 120);
      const endsAt = new Date(now.getTime() + hoursLeft * 3600_000 + (hashString(slug) % 50) * 60_000);
      const units = 8 + (extraIndex % 6);
      const claims = Math.min(units - 1, 2 + (hashString(slug + "k") % 7));
      const type = hoursLeft <= 20 ? "LIGHTNING" : extraIndex % 4 === 0 ? "PRICE_DROP" : extraIndex % 4 === 1 ? "FESTIVE" : extraIndex % 4 === 2 ? "EARLY_BIRD" : "CHARGES_WAIVED";

      const deal = await prisma.deal.create({
        data: {
          projectId: created.id,
          type,
          title: type === "LIGHTNING" ? "Lightning deal" : "Live offer",
          subtitle: `${locality.locality}, ${city}`,
          bannerUrl: photoUrl(extraIndex, 1600),
          referencePrice: priceMin,
          dealPrice: Math.max(priceMin - savings, Math.round(priceMin * 0.82)),
          waivedCharges: type === "CHARGES_WAIVED" ? 1_50_000 : 0,
          unitsOffered: units,
          unitsClaimed: claims,
          startsAt: new Date(now.getTime() - 8 * 86_400_000),
          endsAt,
          terms: "Test offer. The price is an illustration and is not a booking.",
          status: "LIVE",
          isSample: true,
        },
      });

      const claimCount = Math.min(claims, 3);
      for (let claim = 0; claim < claimCount; claim += 1) {
        const buyer = buyers[(extraIndex + claim + 3) % buyers.length];
        if (!buyer) continue;
        const createdAt = new Date(now.getTime() - (12 + extraIndex * 7 + claim * 11) * 60_000);
        const lead = await prisma.lead.create({
          data: {
            buyerId: buyer.id,
            projectId: created.id,
            brokerId: territory.primaryBrokerId ?? deskId,
            source: "DEAL_CLAIM",
            score: 40,
            temperature: "WARM",
            stage: "NEW",
            assignedAt: createdAt,
            isSample: true,
            createdAt,
          },
        });
        await prisma.dealClaim.create({
          data: {
            dealId: deal.id,
            buyerId: buyer.id,
            leadId: lead.id,
            code: `TRZ-H${String(extraIndex + 1).padStart(3, "0")}${claim + 1}`,
            expiresAt: endsAt,
            isSample: true,
            createdAt,
          },
        });
      }

      const views = 6 + (hashString(slug + "v") % 22);
      await prisma.dealView.createMany({
        data: Array.from({ length: views }, (_, viewIndex) => ({
          dealId: deal.id,
          buyerId: buyers[viewIndex % buyers.length]?.id,
          viewedAt: new Date(now.getTime() - (viewIndex + 1) * 35 * 60_000),
          isSample: true,
        })),
      });

      extraProjects.push({
        id: created.id,
        slug,
        name,
        priceMin,
        locality: locality.slug,
        city,
      });
      extraIndex += 1;
    }
  }

  const originalLive = await prisma.deal.findMany({
    where: { status: "LIVE", endsAt: { gt: now } },
    select: { id: true },
  });
  for (const [index, deal] of originalLive.entries()) {
    const views = 8 + (index % 15);
    await prisma.dealView.createMany({
      data: Array.from({ length: views }, (_, viewIndex) => ({
        dealId: deal.id,
        viewedAt: new Date(now.getTime() - (viewIndex + 2) * 28 * 60_000),
        isSample: true,
      })),
    });
  }

  const recentClaims = await prisma.dealClaim.findMany({
    orderBy: { createdAt: "desc" },
    take: 12,
  });
  for (const [index, claim] of recentClaims.entries()) {
    await prisma.dealClaim.update({
      where: { id: claim.id },
      data: { createdAt: new Date(now.getTime() - (8 + index * 9) * 60_000) },
    });
  }

  const closesAt = nextSundayClose(now);
  await prisma.setting.create({
    data: {
      key: "promo.priceLockWindow",
      value: { label: "Sunday 11:59 PM", closesAt: closesAt.toISOString() },
      isSample: true,
    },
  });

  const localityRows = await prisma.territory.findMany({
    where: { locality: { not: "" } },
    include: { projects: { select: { avgPricePerSqft: true } } },
  });
  for (const locality of localityRows) {
    if (locality.projects.length === 0) continue;
    const total = locality.projects.reduce((sum, project) => sum + project.avgPricePerSqft, 0);
    await prisma.territory.update({
      where: { id: locality.id },
      data: { avgPricePerSqft: Math.round(total / locality.projects.length) },
    });
  }

  return extraProjects;
}

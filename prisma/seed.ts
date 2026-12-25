import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient, type Amenity, type Bank, type GiftProduct, type LeadStage, type Prisma } from "@prisma/client";
import { nextDealStatus, type DealTypeName } from "../lib/deals";
import { emptySignals, scoreLead, type LeadSignals } from "../lib/leadScoring";
import { chooseBroker, endOfTodayIst } from "../lib/routing";
import {
  floorPlanSvg,
  hashString,
  HERO_POSTER,
  HERO_VIDEO,
  initials,
  monogramSvg,
  photoUrl,
  wordmarkSvg,
  writePublicFile,
} from "./seed-data/media";
import { HIGHLIGHT_POOL, PROJECTS, type ProjectSeed } from "./seed-data/projects";
import { seedUrgency } from "./seed-urgency";
import { seedBlog } from "./seed-blog";
import { seedAssist } from "./seed-assist";
import { descriptionParagraphs, extraFaqs, localityHighlights, possessionLabelFor, taglineFor } from "../lib/project-copy";
import {
  AMENITIES,
  BACKUPS,
  BANKS,
  BROKERS,
  CHAT_LINES,
  CITIES,
  DEVELOPERS,
  FIRST_NAMES,
  GIFTS,
  LAST_NAMES,
  LOCALITIES,
  LOST_REASONS,
  LUXURY_BROKER,
} from "./seed-data/world";

loadEnvFile();

const seededDatabase = path.join(process.cwd(), "prisma", "dev.db");
if (process.env.VERCEL && (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:"))) {
  process.env.DATABASE_URL = `file:${seededDatabase.replaceAll("\\", "/")}`;
}

const prisma = new PrismaClient();
const now = new Date();

function loadEnvFile() {
  const file = path.join(process.cwd(), ".env");
  if (!existsSync(file)) return;
  const text = readFileSync(file, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

function addDays(days: number, from = now): Date {
  return new Date(from.getTime() + days * 86_400_000);
}

function addMonths(months: number, from = now): Date {
  const copy = new Date(from);
  copy.setMonth(copy.getMonth() + months);
  return copy;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function monthKey(date = now): string {
  const shifted = new Date(date.getTime() + 5.5 * 60 * 60 * 1000);
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

function mulberry32(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261219);

function rupees(psf: number, superArea: number): number {
  return Math.round((psf * superArea) / 1000) * 1000;
}

async function clearDatabase() {
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.siteVisit.deleteMany();
  await prisma.leadEvent.deleteMany();
  await prisma.dealView.deleteMany();
  await prisma.dealPriceDrop.deleteMany();
  await prisma.favourite.deleteMany();
  await prisma.wheelWin.deleteMany();
  await prisma.wheelPrize.deleteMany();
  await prisma.dealClaim.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.loanApplicationBank.deleteMany();
  await prisma.loanApplication.deleteMany();
  await prisma.shortlist.deleteMany();
  await prisma.savedSearch.deleteMany();
  await prisma.recentlyViewed.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.giftBundleItem.deleteMany();
  await prisma.giftBundle.deleteMany();
  await prisma.giftProduct.deleteMany();
  await prisma.deal.deleteMany();
  await prisma.bankProjectApproval.deleteMany();
  await prisma.bankRate.deleteMany();
  await prisma.bank.deleteMany();
  await prisma.constructionUpdate.deleteMany();
  await prisma.faq.deleteMany();
  await prisma.nearbyPlace.deleteMany();
  await prisma.media.deleteMany();
  await prisma.priceComponent.deleteMany();
  await prisma.configuration.deleteMany();
  await prisma.projectAmenity.deleteMany();
  await prisma.reraInfo.deleteMany();
  await prisma.projectCollection.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.projectReel.deleteMany();
  await prisma.marketInsight.deleteMany();
  await prisma.project.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.otpChallenge.deleteMany();
  await prisma.target.deleteMany();
  await prisma.territoryBackup.deleteMany();
  await prisma.territory.updateMany({ data: { parentId: null, primaryBrokerId: null, luxuryBrokerId: null } });
  await prisma.territory.deleteMany();
  await prisma.zone.deleteMany();
  await prisma.city.deleteMany();
  await prisma.broker.deleteMany();
  await prisma.developer.deleteMany();
  await prisma.amenity.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  console.log("Clearing previous sample data…");
  await clearDatabase();

  const admin = await prisma.user.create({
    data: {
      name: "Nikhil Arora",
      email: "admin@example.com",
      phone: "+919000000001",
      role: "ADMIN",
      city: "Delhi",
      isSample: true,
      avatarUrl: await writePublicFile("media/people/nikhil-arora.svg", monogramSvg("NA", "#0F2A2E")),
    },
  });

  const deskUser = await prisma.user.create({
    data: {
      name: "Truzo Desk",
      email: "desk@example.com",
      phone: "+919000000200",
      role: "BROKER",
      city: "Delhi",
      isSample: true,
      avatarUrl: await writePublicFile("media/people/gap-desk.svg", monogramSvg("GD", "#1E4A4F")),
    },
  });
  const desk = await prisma.broker.create({
    data: {
      userId: deskUser.id,
      reraAgentNo: "DLRERA2026A0001",
      experienceYears: 6,
      languages: ["Hindi", "English"],
      rating: 4.6,
      responseMinutesAvg: 8,
      luxuryCertified: false,
      bio: "The overflow desk. Leads land here when every broker in the territory has missed the window.",
      photoUrl: deskUser.avatarUrl,
      isDesk: true,
      isSample: true,
      kycComplete: true,
    },
  });

  const brokerByKey = new Map<string, { id: string; userId: string }>();
  for (const broker of BROKERS) {
    const avatar = await writePublicFile(
      `media/people/${slugify(broker.name)}.svg`,
      monogramSvg(initials(broker.name), broker.color),
    );
    const user = await prisma.user.create({
      data: {
        name: broker.name,
        email: broker.email,
        phone: broker.phone,
        role: "BROKER",
        city: broker.city,
        avatarUrl: avatar,
        isSample: true,
      },
    });
    const row = await prisma.broker.create({
      data: {
        userId: user.id,
        reraAgentNo: broker.rera,
        experienceYears: broker.years,
        languages: broker.languages,
        rating: broker.rating,
        responseMinutesAvg: broker.response,
        luxuryCertified: broker.luxury,
        bio: broker.bio,
        photoUrl: avatar,
        isSample: true,
        kycComplete: true,
      },
    });
    brokerByKey.set(broker.key, { id: row.id, userId: user.id });
    await prisma.target.create({
      data: {
        brokerId: row.id,
        month: monthKey(),
        visitsTarget: broker.luxury ? 8 : 16,
        bookingsTarget: broker.luxury ? 2 : 4,
        revenueTarget: broker.luxury ? 8_00_00_000 : 1_50_00_000,
        isSample: true,
      },
    });
  }

  const buyers = [];
  for (let index = 0; index < 60; index += 1) {
    const first = FIRST_NAMES[Math.floor(index / 12) % FIRST_NAMES.length] ?? "Aditi";
    const last = LAST_NAMES[index % LAST_NAMES.length] ?? "Mehra";
    const name = `${first} ${last}`;
    const city = CITIES[index % CITIES.length] ?? "Delhi";
    const budgetMin = [1_80_00_000, 1_40_00_000, 90_00_000, 70_00_000][index % 4] ?? 1_00_00_000;
    const avatar = await writePublicFile(`media/people/buyer-${index}.svg`, monogramSvg(initials(name), "#1E4A4F"));
    const user = await prisma.user.create({
      data: {
        name,
        email: `${first}.${last}@example.com`.toLowerCase(),
        phone: index === 0 ? "+919000001234" : `+9190000${String(10001 + index).padStart(5, "0")}`,
        role: "BUYER",
        city,
        budgetMin,
        budgetMax: budgetMin + 80_00_000,
        avatarUrl: avatar,
        isSample: true,
      },
    });
    buyers.push(user);
  }

  const cityIds = new Map<string, string>();
  const cityModelIds = new Map<string, string>();
  for (const city of CITIES) {
    const row = await prisma.territory.create({
      data: { city, zone: "", locality: "", slug: slugify(city), isSample: true },
    });
    cityIds.set(city, row.id);
    const cityRow = await prisma.city.create({
      data: { name: city, slug: slugify(city), isSample: true },
    });
    cityModelIds.set(city, cityRow.id);
  }
  const zoneIds = new Map<string, string>();
  const zoneModelIds = new Map<string, string>();
  for (const locality of LOCALITIES) {
    if (zoneIds.has(locality.zoneSlug)) continue;
    const cityId = cityModelIds.get(locality.city);
    if (!cityId) throw new Error(`City missing for ${locality.slug}`);
    const zoneRow = await prisma.zone.create({
      data: { cityId, name: locality.zone, slug: locality.zoneSlug, isSample: true },
    });
    zoneModelIds.set(locality.zoneSlug, zoneRow.id);
    const row = await prisma.territory.create({
      data: {
        city: locality.city,
        zone: locality.zone,
        locality: "",
        slug: `zone-${locality.zoneSlug}`,
        parentId: cityIds.get(locality.city),
        zoneId: zoneRow.id,
        isSample: true,
      },
    });
    zoneIds.set(locality.zoneSlug, row.id);
  }

  const territoryBySlug = new Map<string, { id: string; primaryBrokerId: string; luxuryBrokerId: string | null; backupIds: string[] }>();
  for (const locality of LOCALITIES) {
    const assigned = brokerByKey.get(BROKERS.find((broker) => broker.primary.includes(locality.slug))?.key ?? "");
    const primary = assigned ?? desk;
    const luxuryKey = LUXURY_BROKER[locality.slug];
    const luxury = luxuryKey ? brokerByKey.get(luxuryKey) : undefined;
    const backupKeys = BACKUPS[locality.slug] ?? ["vikram", "dev"];
    const backupIds = backupKeys.map((key) => {
      const broker = brokerByKey.get(key);
      if (!broker) throw new Error(`Missing backup ${key}`);
      return broker.id;
    });
    const row = await prisma.territory.create({
      data: {
        city: locality.city,
        zone: locality.zone,
        locality: locality.locality,
        slug: locality.slug,
        parentId: zoneIds.get(locality.zoneSlug),
        zoneId: zoneModelIds.get(locality.zoneSlug),
        primaryBrokerId: primary.id,
        luxuryBrokerId: luxury?.id,
        lat: locality.lat,
        lng: locality.lng,
        highlights: localityHighlights(
          locality.locality,
          locality.city,
          locality.landmarks.find((place) => place.category === "METRO")?.name ?? `${locality.locality} Metro`,
          locality.landmarks.find((place) => place.category === "HOSPITAL")?.name ?? `${locality.locality} hospital`,
          locality.landmarks.find((place) => place.category === "SCHOOL")?.name ?? `${locality.locality} school`,
          locality.landmarks.find((place) => place.category === "MALL")?.name ?? `${locality.locality} market`,
        ),
        isSample: true,
      },
    });
    await prisma.territoryBackup.createMany({
      data: backupIds.map((brokerId, order) => ({
        territoryId: row.id,
        brokerId,
        sortOrder: order + 1,
        isSample: true,
      })),
    });
    territoryBySlug.set(locality.slug, {
      id: row.id,
      primaryBrokerId: primary.id,
      luxuryBrokerId: luxury?.id ?? null,
      backupIds,
    });
  }

  const developerBySlug = new Map<string, { id: string; name: string }>();
  for (const developer of DEVELOPERS) {
    const logoUrl = await writePublicFile(
      `media/developers/${developer.slug}.svg`,
      monogramSvg(initials(developer.name), developer.color),
    );
    const row = await prisma.developer.create({
      data: {
        name: developer.name,
        slug: developer.slug,
        logoUrl,
        about: developer.about,
        establishedYear: developer.year,
        projectsDelivered: developer.delivered,
        ongoingProjects: PROJECTS.filter((item) => item.developer === developer.slug && item.status !== "READY_TO_MOVE").length,
        citiesPresent: [...new Set(PROJECTS.filter((item) => item.developer === developer.slug).map((item) => LOCALITIES.find((locality) => locality.slug === item.locality)?.city).filter((city): city is string => Boolean(city)))],
        website: `https://example.com/${developer.slug}`,
        isSample: true,
      },
    });
    developerBySlug.set(developer.slug, { id: row.id, name: row.name });
  }

  const amenityRows: Amenity[] = [];
  for (const amenity of AMENITIES) {
    amenityRows.push(
      await prisma.amenity.create({
        data: { name: amenity.name, icon: amenity.icon, group: amenity.group, isSample: true },
      }),
    );
  }

  console.log("Writing projects…");
  const built: {
    id: string;
    slug: string;
    name: string;
    priceMin: number;
    collection: ProjectSeed["collection"];
    locality: string;
    city: string;
    carpet: number;
  }[] = [];

  for (const [index, project] of PROJECTS.entries()) {
    const locality = LOCALITIES.find((item) => item.slug === project.locality);
    const developer = developerBySlug.get(project.developer);
    const territory = territoryBySlug.get(project.locality);
    if (!locality || !developer || !territory) throw new Error(`Missing link for ${project.name}`);
    const slug = slugify(project.name);
    const prices = project.units.map((unit) => rupees(project.psf, unit[3]));
    const priceMin = Math.min(...prices);
    const priceMax = Math.max(...prices);
    const luxury = project.collection === "LUXURY";
    if (luxury && priceMin < 3_00_00_000) throw new Error(`${project.name} is luxury but starts at ${priceMin}`);
    if (!luxury && priceMin >= 3_00_00_000) throw new Error(`${project.name} starts at ${priceMin}, above the luxury line`);
    const start = hashString(slug) % amenityRows.length;
    const amenityCount = luxury ? 26 : 18;
    const chosenAmenities = Array.from({ length: amenityCount }, (_, offset) => amenityRows[(start + offset) % amenityRows.length]).filter(
      (item): item is (typeof amenityRows)[number] => Boolean(item),
    );
    const highlights = highlightList(project);
    const rera = reraFor(locality.city, index);
    const photoStart = hashString(slug) % 20;
    const configs = [];
    for (const unit of project.units) {
      const [bhk, carpet, builtUp, superArea] = unit;
      const floorUrl = await writePublicFile(`media/floorplans/${slug}-${bhk}.svg`, floorPlanSvg(bhk, carpet));
      configs.push({ bhk, carpet, builtUp, superArea, floorUrl, basePrice: rupees(project.psf, superArea) });
    }
    const created = await prisma.project.create({
      data: {
        name: project.name,
        slug,
        developerId: developer.id,
        territoryId: territory.id,
        status: project.status,
        address: `${locality.locality}, ${locality.city}`,
        lat: locality.lat + ((hashString(slug) % 80) - 40) / 20000,
        lng: locality.lng + ((hashString(slug + "x") % 80) - 40) / 20000,
        landAreaAcres: project.land,
        towers: project.towers,
        floors: project.floors,
        totalUnits: project.totalUnits,
        unitsPerFloor: project.unitsPerFloor,
        launchDate: addMonths(-project.launchMonthsAgo),
        possessionDate: addMonths(project.possessionMonths),
        priceMin,
        priceMax,
        avgPricePerSqft: project.psf,
        launchPricePerSqft: Math.round(project.psf / project.launchBump),
        tagline: taglineFor(project.name, locality.locality, project.notes, project.signature),
        type: "Residential apartments",
        possessionLabel: possessionLabelFor(project.status, addMonths(project.possessionMonths)),
        lastUpdatedAt: addDays(-7),
        description: descriptionParagraphs({
          name: project.name,
          developer: developer.name,
          locality: locality.locality,
          city: locality.city,
          status: project.status,
          possessionLabel: possessionLabelFor(project.status, addMonths(project.possessionMonths)),
          notes: project.notes,
          towers: project.towers,
          totalUnits: project.totalUnits,
        }),
        highlights,
        signatureFeature: project.signature,
        ocReceived: project.oc,
        constructionPercent: project.construction,
        paymentPlan: project.paymentPlan,
        furnishing: project.furnishing,
        facing: project.facing,
        viewType: project.viewType,
        floorBand: project.floorBand,
        featured: project.featured,
        publishState: "PUBLISHED",
        isSample: true,
        collections: { create: [{ collection: project.collection, isSample: true }] },
        rera: {
          create: {
            state: rera.state,
            reraNumber: rera.number,
            validTill: addMonths(Math.max(project.possessionMonths + 12, 18)),
            promoterName: developer.name,
            portalUrl: rera.portal,
            lastCheckedAt: addDays(-4),
            isSample: true,
          },
        },
        configurations: {
          create: configs.map((config) => ({
            bhk: config.bhk,
            label: `${config.bhk} BHK`,
            carpetArea: config.carpet,
            builtUpArea: config.builtUp,
            superArea: config.superArea,
            basePrice: config.basePrice,
            floorPlanUrl: config.floorUrl,
            isSample: true,
            priceComponents: {
              create: priceRows(project, locality.city),
            },
          })),
        },
        amenities: { create: chosenAmenities.map((amenity) => ({ amenityId: amenity.id, isSample: true })) },
        media: {
          create: [
            ...Array.from({ length: 14 }, (_, photo) => ({
              type: "PHOTO" as const,
              category: photo < 4 ? ("EXTERIOR" as const) : photo < 10 ? ("INTERIOR" as const) : ("AMENITY" as const),
              url: photoUrl(photoStart + photo),
              caption:
                photo === 0
                  ? `${project.name} exterior`
                  : photo < 4
                    ? `${project.name} exterior ${photo + 1}`
                    : photo < 10
                      ? `${project.name} interior ${photo - 3}`
                      : `${project.name} amenity ${photo - 9}`,
              order: photo,
              isCover: photo === 0,
              isSample: true,
            })),
            {
              type: "VIDEO" as const,
              category: "VIDEO" as const,
              url: HERO_VIDEO,
              caption: `${project.name} walkthrough`,
              order: 14,
              isSample: true,
            },
            {
              type: "TOUR_360" as const,
              category: "TOUR_360" as const,
              url: photoUrl(photoStart + 2),
              caption: `${project.name} 360° lobby`,
              order: 15,
              isSample: true,
            },
            ...Array.from({ length: 3 }, (_, shot) => ({
              type: "PROGRESS" as const,
              category: "PROGRESS" as const,
              url: photoUrl(photoStart + 10 + shot),
              caption: project.status === "READY_TO_MOVE" ? `Handover photo ${shot + 1}` : `Site progress ${shot + 1}`,
              order: 16 + shot,
              takenAt: addMonths(-6 + shot * 2),
              isSample: true,
            })),
          ],
        },
        nearbyPlaces: {
          create: locality.landmarks.map((place, placeIndex) => ({
            category: place.category,
            name: place.name,
            distanceKm: place.distanceKm,
            travelMinutes: place.travelMinutes,
            lat: locality.lat + Math.cos(placeIndex) * place.distanceKm * 0.008,
            lng: locality.lng + Math.sin(placeIndex) * place.distanceKm * 0.008,
            isSample: true,
          })),
        },
        faqs: { create: [...faqsFor(project, developer.name, rera.number), ...extraFaqs(project.name, locality.locality).map((faq) => ({ ...faq, isSample: true }))] },
        constructionUpdates:
          project.status === "READY_TO_MOVE"
            ? undefined
            : {
                create: Array.from({ length: 4 }, (_, step) => ({
                  tower: `Tower ${String.fromCharCode(65 + (step % project.towers))}`,
                  percent: Math.max(5, Math.round((project.construction * (step + 1)) / 4)),
                  note: step === 3 ? "Latest site note from the engineer." : "Structure and services moving with the programme.",
                  photoUrl: photoUrl(photoStart + step),
                  date: addMonths(-8 + step * 2),
                  isSample: true,
                })),
              },
      },
    });
    built.push({
      id: created.id,
      slug,
      name: project.name,
      priceMin,
      collection: project.collection,
      locality: project.locality,
      city: locality.city,
      carpet: Math.min(...project.units.map((unit) => unit[1])),
    });
  }

  const bankRows: Bank[] = [];
  for (const bank of BANKS) {
    const logoUrl = await writePublicFile(`media/banks/${bank.slug}.svg`, wordmarkSvg(bank.name, bank.color));
    const row = await prisma.bank.create({
      data: {
        name: bank.name,
        slug: bank.slug,
        logoUrl,
        processingFeePercent: bank.fee,
        processingFeeLabel: bank.feeLabel,
        maxTenureYears: bank.tenure,
        maxLtvPercent: bank.ltv,
        gapBenefit: bank.benefit,
        isSample: true,
        rates: {
          create: { rateFrom: bank.from, rateTo: bank.to, effectiveFrom: addMonths(-1), isSample: true },
        },
      },
    });
    bankRows.push(row);
  }
  for (const project of built) {
    const count = 3 + (hashString(project.slug) % 4);
    const start = hashString(project.slug) % bankRows.length;
    const chosen = Array.from({ length: count }, (_, offset) => bankRows[(start + offset) % bankRows.length]).filter(
      (item): item is (typeof bankRows)[number] => Boolean(item),
    );
    await prisma.bankProjectApproval.createMany({
      data: chosen.map((bank) => ({ bankId: bank.id, projectId: project.id, isSample: true })),
    });
  }

  const giftRows: GiftProduct[] = [];
  for (const [index, gift] of GIFTS.entries()) {
    const imageUrl = await writePublicFile(
      `media/gifts/samsung-${index}.svg`,
      wordmarkSvg(gift.model.slice(0, 22), "#14213D"),
    );
    giftRows.push(
      await prisma.giftProduct.create({
        data: { brand: "Samsung", model: gift.model, category: gift.category, imageUrl, mrp: gift.mrp, isSample: true },
      }),
    );
  }
  const giftIndexes = new Set([...Array.from({ length: 19 }, (_, index) => index), built.findIndex((item) => item.slug === "indusline-ip-extension")]);
  for (const index of giftIndexes) {
    const project = built[index];
    if (!project) continue;
    const luxury = project.collection === "LUXURY";
    const picks = project.slug === "indusline-ip-extension" ? [3, 6, 8, 11, 19, 23, 24] : luxury ? [0, 5, 8, 12, 19, 23] : [2, 10, 14, 21];
    const bundle = await prisma.giftBundle.create({
      data: {
        projectId: project.id,
        title: luxury ? "Gifts up to ₹20 Lakhs" : project.slug === "indusline-ip-extension" ? "Gifts up to ₹8 Lakh from Truzo" : "A Samsung set for the new home",
        eligibility: project.slug === "indusline-ip-extension" ? "On booking a 3 BHK before 31 Mar 2027" : `On booking a ${luxury ? "4" : "2 or 3"} BHK before 31 Mar 2027`,
        validTill: addMonths(15),
        isSample: true,
      },
    });
    await prisma.giftBundleItem.createMany({
      data: picks.map((pick) => ({
        bundleId: bundle.id,
        productId: giftRows[pick]?.id ?? giftRows[0]!.id,
        qty: 1,
        isSample: true,
      })),
    });
  }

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

  console.log("Writing deals and leads…");
  const buyerBroker = new Map<string, string>();
  const dealPlans: {
    slug: string;
    type: DealTypeName;
    title: string;
    subtitle: string;
    savings: number;
    waived: number;
    gift: number;
    claims: number;
    units: number | null;
    end: Date;
    dotd?: boolean;
  }[] = [
    { slug: "vihaan-pitampura-one", type: "PRICE_DROP", title: "Deal of the Day", subtitle: "A Pitampura price that resets at midnight", savings: 8_50_000, waived: 0, gift: 0, claims: 6, units: 8, end: endOfTodayIst(now), dotd: true },
    { slug: "prakriti-greens", type: "LIGHTNING", title: "Lightning deal", subtitle: "Noida Extension, ending in hours", savings: 4_00_000, waived: 0, gift: 0, claims: 7, units: 10, end: new Date(now.getTime() + 2 * 3600_000) },
    { slug: "yamuna-heights-skyline-79", type: "LIGHTNING", title: "Lightning deal", subtitle: "Sector 79, a short window", savings: 6_00_000, waived: 0, gift: 0, claims: 5, units: 10, end: new Date(now.getTime() + 5 * 3600_000) },
    { slug: "shaurya-heights-150", type: "LIGHTNING", title: "Lightning deal", subtitle: "Sector 150 inventory, held for a day", savings: 7_00_000, waived: 0, gift: 0, claims: 4, units: 8, end: new Date(now.getTime() + 20 * 3600_000) },
    { slug: "navyug-aangan", type: "LIGHTNING", title: "Lightning deal", subtitle: "Dwarka Expressway, three days", savings: 9_00_000, waived: 0, gift: 0, claims: 3, units: 12, end: addDays(3) },
    { slug: "kalyani-siddharth", type: "EARLY_BIRD", title: "Early bird booking", subtitle: "Launch price, before the first revision", savings: 2_50_000, waived: 0, gift: 0, claims: 4, units: null, end: addDays(6) },
    { slug: "veda-lakegrove", type: "CHARGES_WAIVED", title: "Club charges waived", subtitle: "The club membership comes off the sheet", savings: 0, waived: 2_00_000, gift: 0, claims: 3, units: null, end: addDays(8) },
    { slug: "navyug-indirapuram", type: "STAMP_DUTY_COVERED", title: "Stamp duty support", subtitle: "A fixed waiver against stamp duty", savings: 0, waived: 3_50_000, gift: 0, claims: 2, units: null, end: addDays(10) },
    { slug: "vihaan-enclave", type: "GIFT_BUNDLE", title: "Samsung bundle", subtitle: "Gifts stacked on the booking", savings: 0, waived: 0, gift: 1_50_000, claims: 3, units: null, end: addDays(12) },
    { slug: "navyug-sector-76", type: "BANK_OFFER", title: "HDFC via Truzo", subtitle: "Extra 0.10% off via Truzo", savings: 0, waived: 0, gift: 0, claims: 2, units: null, end: addDays(14) },
    { slug: "aravali-crest-dwarka-19", type: "FESTIVE", title: "Year-end muhurat", subtitle: "A December window, not a Navratri leftover", savings: 5_00_000, waived: 0, gift: 0, claims: 4, units: null, end: addDays(9) },
    { slug: "vihaan-shalimar", type: "PRICE_DROP", title: "Ready home, lower ask", subtitle: "Shalimar Bagh, OC already in", savings: 6_00_000, waived: 0, gift: 0, claims: 3, units: null, end: addDays(4) },
    { slug: "sterling-arc-courtyard", type: "EARLY_BIRD", title: "Courtyard early bird", subtitle: "Sector 137 launch allocation", savings: 3_00_000, waived: 0, gift: 0, claims: 2, units: 20, end: addDays(11) },
    { slug: "yamuna-heights-rohini-24", type: "PRICE_DROP", title: "Rohini revision", subtitle: "Sector 24, this week's cut", savings: 4_00_000, waived: 0, gift: 0, claims: 2, units: null, end: addDays(7) },
    { slug: "indusline-techzone", type: "CHARGES_WAIVED", title: "Floor rise waived", subtitle: "Mid-floor rise taken off", savings: 0, waived: 1_50_000, gift: 0, claims: 2, units: null, end: addDays(5) },
    { slug: "veda-vaishali", type: "PRICE_DROP", title: "Ended: Vaishali cut", subtitle: "This one closed", savings: 3_00_000, waived: 0, gift: 0, claims: 5, units: null, end: addDays(-2) },
    { slug: "kalyani-orchard", type: "LIGHTNING", title: "Ended lightning deal", subtitle: "The timer ran out", savings: 4_50_000, waived: 0, gift: 0, claims: 8, units: 10, end: addDays(-4) },
    { slug: "indusline-ip-extension", type: "FESTIVE", title: "Ended festive offer", subtitle: "Kept here so the rail looks honest", savings: 2_00_000, waived: 0, gift: 0, claims: 3, units: null, end: addDays(-6) },
  ];

  let claimCursor = 0;
  for (const [dealIndex, plan] of dealPlans.entries()) {
    const project = built.find((item) => item.slug === plan.slug);
    if (!project) throw new Error(`Deal project missing: ${plan.slug}`);
    const referencePrice = project.priceMin;
    const dealPrice = referencePrice - plan.savings;
    const startsAt = addDays(-12);
    const status = nextDealStatus(
      { status: "LIVE", startsAt, endsAt: plan.end },
      now,
    );
    const deal = await prisma.deal.create({
      data: {
        projectId: project.id,
        type: plan.type,
        title: plan.title,
        subtitle: plan.subtitle,
        bannerUrl: photoUrl(dealIndex, 2000),
        referencePrice,
        dealPrice,
        waivedCharges: plan.waived,
        giftValue: plan.gift,
        unitsOffered: plan.units,
        unitsClaimed: plan.claims,
        startsAt,
        endsAt: plan.end,
        isDealOfDay: Boolean(plan.dotd),
        terms: "Test offer. The price is an illustration and is not a booking.",
        status,
        isSample: true,
      },
    });
    for (let claim = 0; claim < plan.claims; claim += 1) {
      const claimBuyers = buyers.filter((_, buyerIndex) => !(buyerIndex % 3 === 2 && buyerIndex >= 35));
      const buyer = dealIndex === 0 && claim === 0 ? buyers[0] : claimBuyers[claimCursor % claimBuyers.length];
      claimCursor += 1;
      if (!buyer) continue;
      const brokerId = assignBroker(buyer.id, project, territoryBySlug, brokerByKey, desk.id, buyerBroker);
      const signals = { ...emptySignals(), claimedDeal: true, budgetMatches: true, chatted: true };
      const scored = scoreLead(signals);
      const createdAt = addDays(-randBetween(2, 20));
      const lead = await prisma.lead.create({
        data: {
          buyerId: buyer.id,
          projectId: project.id,
          brokerId,
          source: "DEAL_CLAIM",
          score: scored.score,
          temperature: scored.temperature,
          stage: "CONTACTED",
          budget: buyer.budgetMax,
          assignedAt: createdAt,
          acceptedAt: addDays(0, new Date(createdAt.getTime() + 20 * 60_000)),
          nextFollowUpAt: plan.end,
          isSample: true,
          createdAt,
        },
      });
      await prisma.dealClaim.create({
        data: {
          dealId: deal.id,
          buyerId: buyer.id,
          leadId: lead.id,
          code: `TRZ-${String(dealIndex + 1).padStart(2, "0")}${String(claim + 1).padStart(2, "0")}`,
          expiresAt: plan.end,
          isSample: true,
        },
      });
      await writeActivity(lead.id, buyer.id, brokerId, signals, createdAt);
    }
  }

  console.log("Writing heatmap deals…");
  const { seedHeatmapCatalogue } = await import("./seed-heatmap");
  await seedHeatmapCatalogue(prisma, { now, buyers, deskId: desk.id, built });

  const stages: LeadStage[] = [
    ...Array<LeadStage>(2).fill("NEW"),
    ...Array<LeadStage>(2).fill("CONTACTED"),
    ...Array<LeadStage>(20).fill("VISIT_SCHEDULED"),
    ...Array<LeadStage>(16).fill("VISIT_DONE"),
    ...Array<LeadStage>(8).fill("NEGOTIATION"),
    ...Array<LeadStage>(4).fill("BOOKED"),
  ];
  const loanStatuses = ["SUBMITTED", "SUBMITTED", "UNDER_REVIEW", "UNDER_REVIEW", "UNDER_REVIEW", "SANCTIONED", "SANCTIONED", "DISBURSED", "DISBURSED", "REJECTED", "REJECTED", "DRAFT"] as const;
  let loansMade = 0;
  let luxuryCursor = 0;
  const luxuryHomes = built.filter((item) => item.collection === "LUXURY");
  const visitLeadIds: { id: string; stage: LeadStage; createdAt: Date }[] = [];

  for (let index = 0; index < stages.length; index += 1) {
    const stage = stages[index] ?? "NEW";
    const buyer = buyers[(index * 3 + 5) % buyers.length];
    if (!buyer) continue;
    const project = buyerBroker.has(buyer.id)
      ? built[(index * 5 + 3) % built.length]
      : luxuryHomes[luxuryCursor++ % Math.max(luxuryHomes.length, 1)];
    if (!project) continue;
    const signals = signalsFor(stage);
    const makeLoan = loansMade < 12 && (stage === "NEGOTIATION" || stage === "BOOKED");
    if (makeLoan) signals.startedLoan = true;
    const scored = scoreLead(signals);
    const createdAt = addDays(-Math.floor(rand() * 58) - 1);
    const brokerId = assignBroker(buyer.id, project, territoryBySlug, brokerByKey, desk.id, buyerBroker);
    const accepted = stage !== "NEW" || rand() > 0.45;
    const lead = await prisma.lead.create({
      data: {
        buyerId: buyer.id,
        projectId: project.id,
        brokerId,
        source: stage === "VISIT_SCHEDULED" || stage === "VISIT_DONE" ? "VISIT" : signals.chatted ? "CHAT" : "ENQUIRY",
        score: scored.score,
        temperature: scored.temperature,
        stage,
        lostReason: stage === "LOST" ? LOST_REASONS[index % LOST_REASONS.length] : null,
        budget: buyer.budgetMax,
        assignedAt: createdAt,
        acceptedAt: accepted ? new Date(createdAt.getTime() + 15 * 60_000) : null,
        nextFollowUpAt: stage === "BOOKED" || stage === "LOST" ? null : addDays(randBetween(1, 5)),
        isSample: true,
        createdAt,
      },
    });
    await writeActivity(lead.id, buyer.id, brokerId, signals, createdAt);
    if (signals.bookedVisit) visitLeadIds.push({ id: lead.id, stage, createdAt });
    if (makeLoan) {
      const status = loanStatuses[loansMade] ?? "SUBMITTED";
      loansMade += 1;
      const application = await prisma.loanApplication.create({
        data: {
          buyerId: buyer.id,
          projectId: project.id,
          loanAmount: Math.round(project.priceMin * 0.75),
          tenureYears: 20,
          income: 2_50_000 + (index % 5) * 50_000,
          employmentType: index % 4 === 0 ? "SELF_EMPLOYED" : "SALARIED",
          details: { age: 29 + (index % 12), existingEmi: index % 3 === 0 ? 15000 : 0 },
          documents:
            status === "DRAFT"
              ? { pan: "pending", aadhaar: "pending" }
              : { pan: "on file", aadhaar: "on file", income: "on file", bankStatement: "on file" },
          consentAt: status === "DRAFT" ? null : createdAt,
          status,
          statusHistory: [{ status, at: createdAt.toISOString(), note: "Seeded for the demo tracker" }],
          isSample: true,
        },
      });
      const linked = bankRows.slice(0, 3);
      await prisma.loanApplicationBank.createMany({
        data: linked.map((bank) => ({ loanApplicationId: application.id, bankId: bank.id, isSample: true })),
      });
    }
  }

  for (const [index, visit] of visitLeadIds.slice(0, 40).entries()) {
    const future = visit.stage === "VISIT_SCHEDULED";
    const slotStart = future ? addDays(randBetween(1, 12)) : addDays(-randBetween(3, 40), visit.createdAt);
    await prisma.siteVisit.create({
      data: {
        leadId: visit.id,
        slotStart,
        slotEnd: new Date(slotStart.getTime() + 60 * 60_000),
        mode: index % 5 === 0 ? "VIDEO" : "IN_PERSON",
        pickup: index % 7 === 0,
        status: future ? "CONFIRMED" : "COMPLETED",
        buyerRating: future ? null : 4 + (index % 2),
        buyerReview: future ? null : "The broker was on time and knew the price sheet.",
        brokerNotes: future ? "Confirm the tower entrance the evening before." : "Buyer compared two plans and asked for the loan desk.",
        isSample: true,
      },
    });
  }

  const demo = buyers[0];
  if (!demo) throw new Error("Demo buyer missing");
  const shortlistSlugs = ["vihaan-pitampura-one", "aravali-crest-the-grandeur", "prakriti-greens", "vihaan-shalimar"];
  for (const slug of shortlistSlugs) {
    const project = built.find((item) => item.slug === slug);
    if (project) {
      await prisma.shortlist.create({ data: { userId: demo.id, projectId: project.id, isSample: true } });
    }
  }
  for (let index = 1; index < 40; index += 1) {
    const user = buyers[index % buyers.length];
    const project = built[(index * 2) % built.length];
    if (!user || !project || user.id === demo.id) continue;
    await prisma.shortlist.create({ data: { userId: user.id, projectId: project.id, isSample: true } }).catch(() => undefined);
  }
  for (const slug of shortlistSlugs) {
    const project = built.find((item) => item.slug === slug);
    if (!project) continue;
    await prisma.recentlyViewed.create({
      data: { userId: demo.id, projectId: project.id, viewedAt: addDays(-randBetween(0, 6)), isSample: true },
    });
  }
  await prisma.savedSearch.create({
    data: {
      userId: demo.id,
      name: "3 BHK in Pitampura under ₹2.5 Cr",
      filters: { city: "Delhi", locality: "Pitampura", bhk: 3, budgetMax: 2_50_00_000 },
      alert: true,
      isSample: true,
    },
  });
  for (let index = 1; index < 12; index += 1) {
    const user = buyers[index];
    if (!user) continue;
    await prisma.savedSearch.create({
      data: {
        userId: user.id,
        name: `${user.city} shortlist`,
        filters: { city: user.city, budgetMin: user.budgetMin, budgetMax: user.budgetMax },
        alert: index % 2 === 0,
        isSample: true,
      },
    });
  }

  const quotes = [
    "Rohit did not rush the Pitampura visit. The price sheet matched what he had said on the phone.",
    "We were comparing three Golf Course Road homes. Ananya kept it to one conversation.",
    "The Noida Extension 2 BHK was the one that fit. No one called me from a second office.",
    "OC was the only question that mattered. It was in the file, not a promise.",
    "The deal timer was real. When it ended, the price on the card changed.",
    "Site visit at 11 was 11. That is rarer than it should be.",
    "I asked for the all-inclusive number, not the base price. I got the all-inclusive number.",
    "Our broker spoke Hindi and English and did not hand us to someone else.",
    "The gift list was specific. Models, not a vague 'up to'.",
    "Dwarka Expressway is a long market. Truzo made it one locality and one person.",
    "We booked after the second visit. The notes from the first visit were still there.",
    "I closed the enquiry myself when we picked another house. The calls stopped.",
  ];
  for (let index = 0; index < quotes.length; index += 1) {
    const buyer = buyers[index + 1];
    const project = built[index % built.length];
    if (!buyer || !project) continue;
    await prisma.testimonial.create({
      data: {
        name: buyer.name,
        city: buyer.city ?? "Delhi",
        quote: quotes[index] ?? "",
        rating: index % 5 === 0 ? 4 : 5,
        role: "Buyer",
        avatarUrl: buyer.avatarUrl,
        projectId: project.id,
        isSample: true,
        audience: "BUYER",
      },
    });
  }

  await prisma.testimonial.createMany({
    data: [
      {
        name: "Meera Khanna",
        city: "Gurugram",
        quote: "The commission is on the listing before I pitch. My buyers stay mine, and the payout landed in six days.",
        rating: 5,
        role: "Channel partner",
        agency: "Khanna Homes",
        audience: "PARTNER",
        isSample: true,
      },
      {
        name: "Arjun Desai",
        city: "Pune",
        quote: "I pick only Kharadi leads. The CRM and the price sheet are enough for a first visit.",
        rating: 5,
        role: "Broker",
        agency: "Desai Realty",
        audience: "PARTNER",
        isSample: true,
      },
    ],
  });

  const bannerCopy = [
    ["Year-end muhurat", "A December window on selected towers", "/"],
    ["Biggest price drop this month", "Homes where the ask actually moved", "/"],
    ["Ready, with the OC", "Keys, not a possession slide", "/ready-to-move"],
    ["Above ₹3 Cr", "The luxury desk, by private viewing", "/luxury"],
    ["Growing, with a date", "Construction you can see, and a possession year", "/growing"],
  ];
  for (const [order, banner] of bannerCopy.entries()) {
    await prisma.banner.create({
      data: {
        title: banner[0] ?? "",
        subtitle: banner[1] ?? "",
        imageUrl: photoUrl(order + 4, 2000),
        href: banner[2] ?? "/",
        placement: order === 0 ? "DEALS" : "HOME",
        sortOrder: order,
        active: true,
        endsAt: order === 0 ? addDays(12) : null,
        isSample: true,
      },
    });
  }

  const rohit = brokerByKey.get("rohit");
  if (rohit) {
    await prisma.notification.createMany({
      data: [
        { userId: rohit.userId, title: "New lead in Pitampura", body: "A buyer asked about Vihaan Pitampura One.", href: "/broker", isSample: true },
        { userId: rohit.userId, title: "Deal claimed", body: "A Deal of the Day claim is on your desk.", href: "/broker", isSample: true },
      ],
    });
  }
  await prisma.auditLog.createMany({
    data: [
      { actorId: admin.id, action: "SEED", entityType: "Project", entityId: "catalogue", payload: { count: built.length }, isSample: true },
      { actorId: admin.id, action: "PUBLISH", entityType: "Project", entityId: built[0]?.id ?? "none", payload: { publishState: "PUBLISHED" }, isSample: true },
    ],
  });

  await seedStories(built);

  await prisma.setting.createMany({
    data: [
      { key: "footer.disclaimer", value: "Images are artist's impressions. Prices subject to change.", isSample: true },
      { key: "trust.rating", value: 4.8, isSample: true },
      { key: "trust.families", value: 2400, isSample: true },
      { key: "trust.projects", value: 180, isSample: true },
      { key: "trust.experts", value: 60, isSample: true },
      { key: "trust.soldCr", value: 1200, isSample: true },
      { key: "footer.reraSample", value: "DLRERA2026A0001", isSample: true },
      { key: "routing.timeoutMinutes", value: 10, isSample: true },
      { key: "routing.workStartHour", value: 9, isSample: true },
      { key: "routing.workEndHour", value: 21, isSample: true },
      { key: "luxury.thresholdInr", value: { Delhi: 3_00_00_000, Gurugram: 3_00_00_000, Noida: 3_00_00_000, Ghaziabad: 3_00_00_000 }, isSample: true },
      { key: "hero.videoUrl", value: HERO_VIDEO, isSample: true },
      { key: "hero.posterUrl", value: HERO_POSTER, isSample: true },
      { key: "desk.brokerId", value: desk.id, isSample: true },
    ],
  });

  await seedUrgency(prisma);
  await seedBlog(prisma);
  await seedAssist(prisma);

  const [projects, deals, leads, visits, loans, brokers, buyersCount, gifts, testimonials, banners] = await Promise.all([
    prisma.project.count(),
    prisma.deal.count(),
    prisma.lead.count(),
    prisma.siteVisit.count(),
    prisma.loanApplication.count(),
    prisma.broker.count({ where: { isDesk: false } }),
    prisma.user.count({ where: { role: "BUYER" } }),
    prisma.giftProduct.count(),
    prisma.testimonial.count(),
    prisma.banner.count(),
  ]);
  const expect = (label: string, actual: number, expected: number) => {
    if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
  };
  if (projects < 36) throw new Error(`projects: expected at least 36, got ${projects}`);
  if (deals < 18) throw new Error(`deals: expected at least 18, got ${deals}`);
  if (leads < 120) throw new Error(`leads: expected at least 120, got ${leads}`);
  expect("visits", visits, 40);
  expect("loans", loans, 12);
  expect("brokers", brokers, 15);
  expect("buyers", buyersCount, 60);
  expect("gifts", gifts, 25);
  expect("testimonials", testimonials, 14);
  expect("banners", banners, 5);

  const thin = await prisma.project.findMany({
    include: {
      _count: { select: { configurations: true, media: true, faqs: true, nearbyPlaces: true, amenities: true } },
      rera: true,
    },
  });
  for (const project of thin) {
    const heatmapOnly = !PROJECTS.some((item) => slugify(item.name) === project.slug);
    if (heatmapOnly) continue;
    if (project._count.configurations < 2) throw new Error(`${project.name} is short on plans`);
    if (project._count.media < 14) throw new Error(`${project.name} is short on media`);
    if (project._count.faqs < 6) throw new Error(`${project.name} is short on FAQs`);
    if (project._count.nearbyPlaces < 10) throw new Error(`${project.name} is short on places`);
    if (project._count.amenities < 15) throw new Error(`${project.name} is short on amenities`);
    if (!project.rera) throw new Error(`${project.name} has no RERA row`);
  }

  console.log(`
Seeded Truzo
  Projects ${projects} · Deals ${deals} · Enquiries ${leads}
  Visits ${visits} · Loans ${loans} · Experts ${brokers} · Buyers ${buyersCount}

Demo login · OTP 123456
  Buyer    +91 90000 01234
`);
}

function highlightList(project: ProjectSeed): string[] {
  const start = hashString(project.name) % HIGHLIGHT_POOL.length;
  const extra: string[] = [];
  for (let offset = 0; extra.length < 4; offset += 1) {
    const line = HIGHLIGHT_POOL[(start + offset) % HIGHLIGHT_POOL.length];
    if (line && !project.notes.includes(line)) extra.push(line);
  }
  return [...project.notes, ...extra].slice(0, 6);
}

function reraFor(city: string, index: number) {
  if (city === "Delhi") {
    return { state: "Delhi", number: `DLRERA2026P${String(index + 12).padStart(4, "0")}`, portal: "https://www.rera.delhi.gov.in/" };
  }
  if (city === "Gurugram") {
    return { state: "Haryana", number: `RC/REP/HARERA/GGM/912/644/2026/${index + 12}`, portal: "https://haryanarera.gov.in/" };
  }
  return { state: "Uttar Pradesh", number: `UPRERAPRJ${472900 + index}`, portal: "https://www.up-rera.in/" };
}

function priceRows(project: ProjectSeed, city: string): Prisma.PriceComponentCreateWithoutConfigurationInput[] {
  const luxury = project.collection === "LUXURY";
  return [
    { label: "Preferential location", amount: luxury ? 350 : 180, kind: "PER_SQFT", isSample: true },
    { label: "Floor rise, mid floor", amount: luxury ? 2_50_000 : 1_50_000, kind: "FIXED", isSample: true },
    { label: "Parking", amount: luxury ? 9_00_000 : project.psf >= 10000 ? 5_00_000 : 3_00_000, kind: "FIXED", isSample: true },
    { label: "Club membership", amount: luxury ? 6_00_000 : 1_50_000, kind: "FIXED", isSample: true },
    { label: "GST", amount: project.oc ? 0 : 5, kind: "PERCENT", isSample: true },
    { label: "Stamp duty estimate", amount: city === "Delhi" ? 6 : 7, kind: "PERCENT", isSample: true },
    { label: "Registration estimate", amount: 1, kind: "PERCENT", isSample: true },
  ];
}

function faqsFor(project: ProjectSeed, developer: string, rera: string) {
  const possession = project.possessionMonths < 0 ? "The project is ready to move." : `Possession is planned for ${addMonths(project.possessionMonths).getFullYear()}.`;
  return [
    { question: "What is the RERA number?", answer: `${rera}. It is a test number in the real format. Check the state portal before you rely on it.`, order: 1 },
    { question: "When is possession?", answer: possession, order: 2 },
    { question: "Is GST included in the base price?", answer: project.oc ? "GST is not added on this ready home." : "GST is 5% on the agreement value and is listed separately.", order: 3 },
    { question: "What is the payment plan?", answer: project.paymentPlan ?? "A construction-linked plan. The price sheet has the stages.", order: 4 },
    { question: "Who is the Truzo expert?", answer: `One expert holds ${project.locality.replaceAll("-", " ")}. You will not be passed around the office.`, order: 5 },
    { question: "Who is the developer?", answer: `${developer}. The years and delivered count on the developer page are part of this demo set.`, order: 6 },
  ].map((faq) => ({ ...faq, isSample: true }));
}

function signalsFor(stage: LeadStage): LeadSignals {
  const signals = emptySignals();
  if (stage === "BOOKED") signals.closed = "BOOKED";
  if (stage === "LOST") signals.closed = rand() > 0.5 ? "LOST" : "NOT_INTERESTED";
  const visited = stage === "VISIT_SCHEDULED" || stage === "VISIT_DONE" || stage === "NEGOTIATION" || stage === "BOOKED";
  if (visited) {
    signals.bookedVisit = true;
    signals.chatted = true;
    signals.budgetMatches = rand() > 0.2;
  }
  if (stage === "NEGOTIATION" || stage === "BOOKED") {
    signals.downloadedPriceSheet = true;
    signals.budgetMatches = true;
  }
  if (stage === "CONTACTED") {
    signals.chatted = rand() > 0.25;
    signals.budgetMatches = rand() > 0.45;
    signals.noReplyOver7Days = !signals.chatted;
  }
  if (stage === "NEW") {
    signals.noReplyOver7Days = rand() > 0.6;
    signals.budgetMismatch = rand() > 0.75;
  }
  if (stage === "VISIT_DONE" && rand() > 0.6) signals.repeatedSiteVisits = true;
  if (rand() > 0.8) signals.shortlistedTwoInTerritory = true;
  if (stage === "LOST" || stage === "NEW") signals.inactiveWeeks = Math.floor(rand() * 3);
  return signals;
}

async function seedStories(built: { id: string; name: string; city: string }[]) {
  const reels = [
    { name: "Navyug Aangan", headline: "INVEST BEFORE", highlight: "DWARKA EXPRESSWAY BOOMS" },
    { name: "Kalyani The Palms", headline: "THE LAUNCH", highlight: "YOU DON'T WANT TO MISS" },
    { name: "Aravali Crest The Grandeur", headline: "LUXURY ON", highlight: "GOLF COURSE ROAD" },
    { name: "Prakriti Greens", headline: "2 BHK FROM", highlight: "₹65 L IN NOIDA EXTENSION" },
    { name: "Vihaan Pitampura One", headline: "PITAMPURA", highlight: "BEFORE THE FINISHING" },
    { name: "Shaurya Heights 150", headline: "SECTOR 150", highlight: "STILL IN THE BAND" },
    { name: "Veda Vaishali", headline: "KEYS IN HAND", highlight: "OC ALREADY IN" },
    { name: "Sterling Arc The Reserve", headline: "A PRIVATE", highlight: "POOL DECK" },
    { name: "Yamuna Heights Skyline 79", headline: "SECTOR 79", highlight: "CLUB ON THE PODIUM" },
    { name: "Vihaan Enclave", headline: "RAJ NAGAR", highlight: "AT LAUNCH PRICE" },
  ];
  await prisma.projectReel.createMany({
    data: reels.map((reel, index) => {
      const project = built.find((item) => item.name === reel.name);
      if (!project) throw new Error(`Reel project missing: ${reel.name}`);
      return {
        projectId: project.id,
        headline: reel.headline,
        highlight: reel.highlight,
        posterUrl: photoUrl(index + 3, 1000),
        videoUrl: HERO_VIDEO,
        city: project.city,
        sortOrder: index,
        isSample: true,
      };
    }),
  });

  const markets = [
    { city: "Delhi", yoy: 4.8, psf: [16800, 17240, 17680, 18120], listings: 2140, median: 17600, tx: 12480, gross: 18640, rate: 16850 },
    { city: "Gurugram", yoy: 6.2, psf: [12840, 13310, 13780, 14200], listings: 1284, median: 14200, tx: 8412, gross: 9860, rate: 12400 },
    { city: "Noida", yoy: 5.4, psf: [8600, 8900, 9300, 9700], listings: 1660, median: 9200, tx: 6320, gross: 5480, rate: 9100 },
    { city: "Ghaziabad", yoy: 3.9, psf: [6400, 6600, 6850, 7100], listings: 980, median: 6900, tx: 4105, gross: 2860, rate: 6800 },
    { city: "Greater Noida", yoy: 7.1, psf: [5600, 5900, 6300, 6700], listings: 1420, median: 6400, tx: 5288, gross: 3120, rate: 6200 },
  ];
  const quarters = ["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026"];
  const rows: Prisma.MarketInsightCreateManyInput[] = [];
  for (const [index, market] of markets.entries()) {
    const places = LOCALITIES.filter((item) => {
      if (market.city === "Greater Noida") return item.zone === "Noida Extension";
      if (market.city === "Noida") return item.city === "Noida" && item.zone !== "Noida Extension";
      return item.city === market.city;
    }).slice(0, 4);
    rows.push(
      {
        city: market.city,
        kind: "HEATMAP",
        title: "Price heatmap",
        callout: `${places[0]?.locality ?? market.city} is the tightest asking band this quarter.`,
        payload: {
          image: photoUrl(11 + index, 900),
          places: places.map((place, placeIndex) => ({
            name: place.locality,
            top: 16 + (placeIndex % 2) * 32,
            left: 10 + placeIndex * 18,
          })),
        },
        sortOrder: 0,
        isSample: true,
      },
      {
        city: market.city,
        kind: "TREND",
        title: "Price trend",
        callout: `${market.city}'s average price is up ${market.yoy}% year-on-year.`,
        payload: { points: market.psf.map((psf, point) => ({ label: quarters[point] ?? "", psf })) },
        sortOrder: 1,
        isSample: true,
      },
      {
        city: market.city,
        kind: "DISTRIBUTION",
        title: "Asking price distribution",
        callout: `${formatStoryCount(market.listings)} listings, median ₹${(market.median / 1000).toFixed(1)}K/sq.ft.`,
        payload: {
          listings: market.listings,
          median: market.median,
          bars: [0.55, 0.8, 1, 1.25, 0.7, 0.35].map((weight, band) => ({
            band: `${Math.round((market.median * (0.62 + band * 0.12)) / 1000)}K`,
            count: Math.round(market.listings * weight * 0.18),
            highlight: band === 2,
          })),
        },
        sortOrder: 2,
        isSample: true,
      },
      {
        city: market.city,
        kind: "REGISTRATIONS",
        title: "Registrations",
        callout: "Sample figures for the city register, not a single project.",
        payload: {
          transactions: market.tx,
          grossCr: market.gross,
          rate: market.rate,
          note: "Sample data · Jan–Dec 2026",
        },
        sortOrder: 3,
        isSample: true,
      },
    );
  }
  await prisma.marketInsight.createMany({ data: rows });
}

function formatStoryCount(value: number): string {
  return value.toLocaleString("en-IN");
}

function assignBroker(
  buyerId: string,
  project: { collection: ProjectSeed["collection"]; locality: string },
  territories: Map<string, { primaryBrokerId: string; luxuryBrokerId: string | null; backupIds: string[] }>,
  brokers: Map<string, { id: string; userId: string }>,
  deskId: string,
  memory: Map<string, string>,
): string {
  const territory = territories.get(project.locality);
  if (!territory) throw new Error(`Territory missing for ${project.locality}`);
  void brokers;
  const decision = chooseBroker({
    isLuxury: project.collection === "LUXURY",
    primaryBrokerId: territory.primaryBrokerId,
    backupBrokerIds: territory.backupIds,
    luxuryBrokerId: territory.luxuryBrokerId,
    previousBrokerId: memory.get(buyerId) ?? null,
    skippedBrokerIds: [],
    deskBrokerId: deskId,
  });
  memory.set(buyerId, decision.brokerId);
  return decision.brokerId;
}

async function writeActivity(leadId: string, buyerId: string, brokerId: string, signals: LeadSignals, createdAt: Date) {
  const broker = await prisma.broker.findUnique({ where: { id: brokerId } });
  const events: Prisma.LeadEventCreateManyInput[] = [
    { leadId, type: "CREATED", payload: { at: createdAt.toISOString() }, actorId: buyerId, isSample: true, createdAt },
    { leadId, type: "ASSIGNED", payload: { brokerId }, actorId: null, isSample: true, createdAt },
  ];
  if (signals.claimedDeal) events.push({ leadId, type: "DEAL_CLAIMED", payload: { hot: true }, actorId: buyerId, isSample: true, createdAt });
  if (signals.bookedVisit) events.push({ leadId, type: "VISIT_BOOKED", payload: {}, actorId: buyerId, isSample: true, createdAt: addDays(1, createdAt) });
  if (signals.downloadedPriceSheet) events.push({ leadId, type: "PRICE_SHEET", payload: {}, actorId: buyerId, isSample: true, createdAt: addDays(1, createdAt) });
  await prisma.leadEvent.createMany({ data: events });
  if (!signals.chatted || !broker) return;
  const conversation = await prisma.conversation.create({ data: { leadId, isSample: true, createdAt } });
  const lines = [0, 1, 2, 3].map((offset) => CHAT_LINES[(hashString(leadId) + offset) % CHAT_LINES.length] ?? "Ji, main call karta hoon.");
  await prisma.message.createMany({
    data: lines.map((body, offset) => ({
      conversationId: conversation.id,
      senderId: offset % 2 === 0 ? buyerId : broker.userId,
      body: body ?? "",
      readAt: offset === lines.length - 1 ? null : addDays(offset, createdAt),
      isSample: true,
      createdAt: addDays(offset, createdAt),
    })),
  });
}

function randBetween(min: number, max: number): number {
  return min + Math.floor(rand() * (max - min + 1));
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

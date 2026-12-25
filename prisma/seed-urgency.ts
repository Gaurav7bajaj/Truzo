import { PrismaClient, type DealType, type Prisma } from "@prisma/client";
import { endOfTodayIst, istLocalToUtc } from "../lib/routing";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const GIFT_CAP = 5_00_000;
const DEMO_PHONE = "+919000001234";
const SAMPLE_VISITOR = "sample-urgency-visitor";

const REGIONS: { name: string; cities: string[] }[] = [
  { name: "Delhi NCR", cities: ["Delhi", "Gurugram", "Noida", "Ghaziabad", "Greater Noida"] },
  { name: "Mumbai", cities: ["Mumbai"] },
  { name: "Pune", cities: ["Pune"] },
  { name: "Bengaluru", cities: ["Bengaluru"] },
  { name: "Hyderabad", cities: ["Hyderabad"] },
  { name: "Chennai", cities: ["Chennai"] },
];

const HISTORY = [
  { name: "Prakriti Greens", count: 7 },
  { name: "Vihaan Pitampura One", count: 5 },
  { name: "Shaurya Heights 150", count: 4 },
  { name: "Navyug Aangan", count: 3 },
] as const;

const HERO_NAME = "Vihaan Pitampura One";
const HERO_REFERENCE = 2_80_00_000;
const HERO_SAVING = 70_00_000;
const LAUNCH_DISCOUNT = 3_00_000;

// value is rupees, except LOAN_RATE which is basis points.
const PRIZES = [
  { id: "sample-wheel-50k", label: "₹50,000 off", type: "DISCOUNT", value: 50_000, weight: 25, stockPerDay: 50 },
  { id: "sample-wheel-tv", label: "Free Samsung TV", type: "GIFT", value: 52_990, weight: 10, stockPerDay: 12 },
  { id: "sample-wheel-stamp", label: "Stamp duty covered", type: "WAIVER", value: 3_50_000, weight: 3, stockPerDay: 3 },
  { id: "sample-wheel-loan", label: "0.25% off loan", type: "LOAN_RATE", value: 25, weight: 20, stockPerDay: 50 },
  { id: "sample-wheel-kitchen", label: "Free modular kitchen", type: "GIFT", value: 2_00_000, weight: 5, stockPerDay: 5 },
  { id: "sample-wheel-1l", label: "₹1 lakh off", type: "DISCOUNT", value: 1_00_000, weight: 10, stockPerDay: 10 },
  { id: "sample-wheel-buds", label: "Free Galaxy Buds", type: "GIFT", value: 19_999, weight: 22, stockPerDay: 40 },
  { id: "sample-wheel-parking", label: "Free parking", type: "WAIVER", value: 3_00_000, weight: 5, stockPerDay: 5 },
] as const;

const GIFT_SETS = [
  ["The Frame 65\"", "Bespoke French door 637 L", "Bespoke AI front load 9 kg", "WindFree AC 1.5 ton", "Galaxy Buds3 Pro"],
  ["OLED 65\" S95F", "Bespoke AI washer-dryer 11 kg", "Galaxy Watch7"],
  ["Galaxy S25 Ultra 256 GB", "Galaxy S25 Ultra 512 GB", "Galaxy Z Flip7", "Galaxy Tab S10+", "Galaxy Watch7"],
  ["Crystal 4K 55\"", "Galaxy Buds3 Pro", "Bespoke Jet cordless vacuum"],
];

const BANK_OFFERS = [
  { lender: "HDFC Bank", rate: "0.10% off the home loan rate" },
  { lender: "SBI", rate: "0.05% off the home loan rate" },
  { lender: "Axis Bank", rate: "0.10% off the home loan rate" },
  { lender: "ICICI Bank", rate: "0.15% off the home loan rate" },
] as const;

type Tx = Prisma.TransactionClient;

function regionOf(city: string) {
  return REGIONS.find((region) => region.cities.includes(city))?.name ?? null;
}

function cappedPrice(reference: number, percent: number) {
  const saving = Math.floor((reference * percent) / 100);
  return reference - saving;
}

async function loadOffers(tx: Tx) {
  return tx.deal.findMany({
    where: {
      isSample: true,
      status: { in: ["LIVE", "SCHEDULED"] },
      project: { isSample: true, publishState: "PUBLISHED" },
    },
    orderBy: [{ project: { slug: "asc" } }, { id: "asc" }],
    include: {
      project: {
        include: {
          territory: { select: { city: true, locality: true, primaryBrokerId: true } },
          collections: true,
          giftBundles: { include: { items: { include: { product: true } } }, orderBy: { createdAt: "asc" } },
        },
      },
    },
  });
}

type Offer = Awaited<ReturnType<typeof loadOffers>>[number];

function byRegion(offers: Offer[], region: string) {
  return offers.filter((offer) => regionOf(offer.project.territory.city) === region);
}

function take<T>(items: T[], count: number) {
  return items.slice(0, count);
}

async function seedPromotions(tx: Tx, now: number) {
  for (const [position, prize] of PRIZES.entries()) {
    const occupied = await tx.wheelPrize.findUnique({ where: { position } });
    if (occupied) continue;
    const sameId = await tx.wheelPrize.findUnique({ where: { id: prize.id } });
    if (sameId) continue;
    await tx.wheelPrize.create({
      data: { ...prize, position, active: true },
    });
  }

  const year = new Date(now + 330 * MINUTE).getUTCFullYear();
  const closesAt = new Date(istLocalToUtc(year + 1, 1, 1, 0, 0).getTime() - 1).toISOString();
  const value = { label: "Year-end offers", closesAt };
  const existing = await tx.setting.findUnique({ where: { key: "promo.yearEnd" } });
  if (!existing) {
    await tx.setting.create({ data: { key: "promo.yearEnd", value, isSample: true } });
  } else if (existing.isSample) {
    await tx.setting.update({ where: { id: existing.id }, data: { value } });
  }
}

async function ensureLive(tx: Tx, offer: Offer, now: number) {
  const data: Prisma.DealUpdateInput = {};
  if (offer.startsAt.getTime() > now) data.startsAt = new Date(now - DAY);
  if (offer.status !== "LIVE") data.status = "LIVE";
  if (offer.endsAt.getTime() <= now) data.endsAt = new Date(now + 3 * DAY);
  if (Object.keys(data).length) {
    await tx.deal.updateMany({ where: { id: offer.id, isSample: true }, data });
    Object.assign(offer, data);
  }
}

async function seedGifts(tx: Tx, offers: Offer[], now: number) {
  const products = await tx.giftProduct.findMany({
    where: { isSample: true, brand: "Samsung", mrp: { gt: 0, lte: GIFT_CAP } },
    orderBy: [{ mrp: "desc" }, { model: "asc" }],
  });
  if (!products.length) throw new Error("No Samsung sample gift products found.");
  const productByModel = new Map(products.map((product) => [product.model, product]));
  const sets = GIFT_SETS.map((models) =>
    models.flatMap((model) => {
      const product = productByModel.get(model);
      return product ? [product] : [];
    }),
  ).filter((set) => set.length > 0);
  const fallback = products.filter((product) => product.mrp <= GIFT_CAP).slice(-3);
  const validTill = new Date(now + 45 * DAY);
  const inactiveBundles = await tx.giftBundle.findMany({
    where: {
      isSample: true,
      validTill: { gt: new Date(now) },
      project: { isSample: true },
    },
    include: { items: { include: { product: true } } },
  });
  for (const bundle of inactiveBundles) {
    const value = bundle.items.reduce((sum, item) => sum + item.qty * item.product.mrp, 0);
    const live = offers.some((offer) => offer.projectId === bundle.projectId);
    if (!live || value > GIFT_CAP) {
      if (!bundle.items.every((item) => item.isSample)) continue;
      await tx.giftBundle.updateMany({
        where: { id: bundle.id, isSample: true },
        data: { validTill: new Date(now - DAY) },
      });
      for (const offer of offers) {
        if (offer.projectId === bundle.projectId) {
          offer.project.giftBundles = offer.project.giftBundles.filter((item) => item.id !== bundle.id);
        }
      }
    }
  }

  const chosen: Offer[] = [];
  const chosenProjects = new Set<string>();
  const quotas = [8, 3, 3, 3, 3, 3];

  for (const [regionIndex, region] of REGIONS.entries()) {
    const local = byRegion(offers, region.name).filter((offer) => !chosenProjects.has(offer.projectId));
    const ranked = [...local].sort((a, b) => {
      const aHas = a.project.giftBundles.some((bundle) => bundle.isSample) ? 0 : 1;
      const bHas = b.project.giftBundles.some((bundle) => bundle.isSample) ? 0 : 1;
      return aHas - bHas || a.project.slug.localeCompare(b.project.slug);
    });
    let picked = 0;
    for (const offer of ranked) {
      if (picked >= quotas[regionIndex]) break;
      if (chosenProjects.has(offer.projectId)) continue;
      if (offer.project.giftBundles.some((bundle) => !bundle.isSample)) continue;
      chosen.push(offer);
      chosenProjects.add(offer.projectId);
      picked += 1;
    }
  }

  const giftValues = new Map<string, number>();
  for (const [index, offer] of chosen.entries()) {
    const set = sets[index % sets.length] ?? fallback;
    const bundle = offer.project.giftBundles.find((item) => item.isSample);
    let value = 0;
    if (bundle) {
      const items = bundle.items;
      const allSample = items.every((item) => item.isSample);
      const current = items.reduce((sum, item) => sum + item.qty * item.product.mrp, 0);
      const samsungOnly = items.length > 0 && items.every((item) => item.product.brand === "Samsung");
      if (allSample && samsungOnly && current > 0 && current <= GIFT_CAP) {
        value = current;
        await tx.giftBundle.updateMany({
          where: { id: bundle.id, isSample: true },
          data: { validTill },
        });
      } else if (allSample) {
        const replacement = set;
        value = replacement.reduce((sum, product) => sum + product.mrp, 0);
        for (const [itemIndex, item] of items.entries()) {
          const product = replacement[itemIndex];
          if (!product) {
            await tx.giftBundleItem.updateMany({
              where: { id: item.id, isSample: true },
              data: { qty: 0 },
            });
            continue;
          }
          await tx.giftBundleItem.updateMany({
            where: { id: item.id, isSample: true },
            data: { productId: product.id, qty: 1 },
          });
        }
        for (const product of replacement.slice(items.length)) {
          await tx.giftBundleItem.create({
            data: {
              id: `sample-bundle-item-${bundle.id}-${product.id}`,
              bundleId: bundle.id,
              productId: product.id,
              qty: 1,
              isSample: true,
            },
          });
        }
        await tx.giftBundle.updateMany({
          where: { id: bundle.id, isSample: true },
          data: {
            title: "Samsung move-in bundle",
            validTill,
            eligibility: "On booking a participating home during the offer period",
          },
        });
      } else {
        continue;
      }
    } else {
      value = set.reduce((sum, product) => sum + product.mrp, 0);
      await tx.giftBundle.create({
        data: {
          id: `sample-bundle-${offer.projectId}`,
          projectId: offer.projectId,
          title: "Samsung move-in bundle",
          eligibility: "On booking a participating home during the offer period",
          validTill,
          isSample: true,
          items: {
            create: set.map((product) => ({
              id: `sample-bundle-item-${offer.projectId}-${product.id}`,
              productId: product.id,
              qty: 1,
              isSample: true,
            })),
          },
        },
      });
    }
    giftValues.set(offer.id, value);
    await tx.deal.updateMany({
      where: { id: offer.id, isSample: true },
      data: { giftValue: value },
    });
    offer.giftValue = value;
  }
  return giftValues;
}

async function seedLaunches(tx: Tx, offers: Offer[], now: number) {
  const launches = await tx.project.findMany({
    where: { isSample: true, publishState: "PUBLISHED", status: "NEW_LAUNCH" },
    orderBy: [{ launchDate: "desc" }, { slug: "asc" }],
    select: { id: true, slug: true, launchDate: true },
  });
  const liveLaunchIds = new Set(offers.filter((offer) => launches.some((project) => project.id === offer.projectId)).map((offer) => offer.projectId));
  const newestDate = launches[0]?.launchDate.getTime() ?? now - 30 * DAY;

  if (liveLaunchIds.size < 4) {
    for (const region of REGIONS.slice(1)) {
      if (liveLaunchIds.size >= 4) break;
      const candidate = byRegion(offers, region.name).find(
        (offer) =>
          !liveLaunchIds.has(offer.projectId) &&
          offer.project.status !== "NEW_LAUNCH" &&
          offer.type !== "LIGHTNING" &&
          offer.project.name !== HERO_NAME &&
          !HISTORY.some((item) => item.name === offer.project.name),
      );
      if (!candidate) continue;
      await tx.project.updateMany({
        where: { id: candidate.projectId, isSample: true },
        data: { status: "NEW_LAUNCH", launchDate: new Date(Math.min(newestDate - DAY, now - 20 * DAY)) },
      });
      candidate.project.status = "NEW_LAUNCH";
      liveLaunchIds.add(candidate.projectId);
    }
  }

  const newest = await tx.project.findMany({
    where: { isSample: true, publishState: "PUBLISHED", status: "NEW_LAUNCH" },
    orderBy: [{ launchDate: "desc" }, { slug: "asc" }],
    select: { id: true, launchDate: true },
  });
  const newestId = newest[0]?.id;

  for (const [index, project] of newest.entries()) {
    await tx.project.updateMany({
      where: { id: project.id, isSample: true, launchSlotsTotal: null },
      data: {
        launchSlotsTotal: 50,
        launchSlotsBooked: index === 0 ? 31 : 18 + ((index * 5) % 20),
      },
    });
  }
  return newestId ?? null;
}

async function seedOffers(tx: Tx, offers: Offer[], now: number) {
  const tonight = endOfTodayIst(new Date(now)).getTime() - 1;
  const lightningEnd = Math.max(now + MINUTE, Math.min(now + 40 * MINUTE, tonight - 5 * MINUTE));
  const giftValues = await seedGifts(tx, offers, now);
  const newestLaunchId = await seedLaunches(tx, offers, now);

  const banks = new Map<string, (typeof BANK_OFFERS)[number]>();
  const existingBanks = offers.filter((offer) => offer.type === "BANK_OFFER");
  const bankCandidates = [
    ...existingBanks,
    ...offers.filter(
      (offer) =>
        offer.type !== "BANK_OFFER" &&
        offer.type !== "LIGHTNING" &&
        offer.project.name !== HERO_NAME &&
        offer.projectId !== newestLaunchId &&
        !giftValues.has(offer.id),
    ),
  ];
  for (const [index, offer] of bankCandidates.slice(0, 4).entries()) {
    banks.set(offer.id, BANK_OFFERS[index]);
  }

  const lightning = new Map<string, number>();
  let lightningIndex = 0;
  for (const region of REGIONS) {
    const local = byRegion(offers, region.name).filter((offer) => !banks.has(offer.id));
    const existing = local.filter((offer) => offer.type === "LIGHTNING");
    const fallback = local.filter((offer) => offer.type !== "LIGHTNING" && offer.project.name !== HERO_NAME);
    const picked = [...existing, ...fallback].slice(0, 2);
    for (const offer of picked) {
      lightning.set(offer.id, lightningIndex);
      lightningIndex += 1;
    }
  }

  const luxury = new Set<string>();
  const drops = new Set<string>();
  const unseen = new Set<string>();
  const demo = await tx.user.findFirst({
    where: { phone: DEMO_PHONE, role: "BUYER", isSample: true },
    select: { id: true },
  });
  const realSeen = new Set<string>();
  if (demo) {
    const realViews = await tx.dealView.findMany({
      where: { buyerId: demo.id, isSample: false },
      select: { dealId: true },
    });
    for (const view of realViews) realSeen.add(view.dealId);
  }

  for (const region of REGIONS) {
    const local = byRegion(offers, region.name).filter((offer) => !banks.has(offer.id) && !lightning.has(offer.id));
    const luxuryRanked = [...local].sort((a, b) => {
      const aLux = a.project.collections.some((item) => item.collection === "LUXURY") ? 0 : 1;
      const bLux = b.project.collections.some((item) => item.collection === "LUXURY") ? 0 : 1;
      return aLux - bLux || b.project.priceMin - a.project.priceMin || a.project.slug.localeCompare(b.project.slug);
    });
    for (const offer of take(luxuryRanked, 8)) luxury.add(offer.id);

    const dropRanked = [...local].sort((a, b) => {
      const aHero = a.project.name === HERO_NAME ? 0 : 1;
      const bHero = b.project.name === HERO_NAME ? 0 : 1;
      const aType = a.type === "PRICE_DROP" ? 0 : 1;
      const bType = b.type === "PRICE_DROP" ? 0 : 1;
      return aHero - bHero || aType - bType || b.referencePrice - a.referencePrice || a.project.slug.localeCompare(b.project.slug);
    });
    for (const offer of take(dropRanked.filter((offer) => offer.projectId !== newestLaunchId), 8)) drops.add(offer.id);

    const unseenRanked = [...byRegion(offers, region.name)]
      .filter((offer) => !realSeen.has(offer.id) && !HISTORY.some((item) => item.name === offer.project.name))
      .sort((a, b) => a.project.slug.localeCompare(b.project.slug));
    for (const offer of take(unseenRanked, 8)) unseen.add(offer.id);
  }

  const hero = offers.find((offer) => offer.project.name === HERO_NAME);
  if (hero) drops.add(hero.id);

  let unseenIndex = 0;
  for (const offer of offers) {
    const data: Prisma.DealUpdateInput = {};
    const bank = banks.get(offer.id);
    const lightningRank = lightning.get(offer.id);

    if (offer.referencePrice > 0 && (offer.referencePrice - offer.dealPrice) / offer.referencePrice > 0.25) {
      data.dealPrice = cappedPrice(offer.referencePrice, 25);
    }

    if (bank) {
      data.type = "BANK_OFFER" satisfies DealType;
      data.title = bank.lender;
      data.subtitle = bank.rate;
    }

    if (lightningRank !== undefined) {
      data.type = "LIGHTNING";
      const span = Math.max(MINUTE, lightningEnd - now);
      data.endsAt = new Date(now + Math.max(MINUTE, span - (lightningRank % 6) * Math.floor(span / 8)));
      const left = 1 + (lightningRank % 3);
      data.unitsOffered = offer.unitsClaimed + left;
    } else if (luxury.has(offer.id)) {
      data.endsAt = new Date(tonight);
    } else if (offer.endsAt.getTime() < lightningEnd + 10 * MINUTE) {
      data.endsAt = new Date(Math.max(tonight, now + 2 * HOUR));
    }

    if (drops.has(offer.id)) {
      const heroDeal = offer.project.name === HERO_NAME;
      const reference = heroDeal ? HERO_REFERENCE : offer.referencePrice;
      const price = heroDeal ? HERO_REFERENCE - HERO_SAVING : cappedPrice(reference, 25);
      data.type = "PRICE_DROP";
      data.referencePrice = reference;
      data.dealPrice = price;
      data.waivedCharges = 0;
      if (heroDeal) data.isDealOfDay = true;
      const eventId = `sample-drop-${offer.id}`;
      const event = {
        previousPrice: reference,
        price,
        createdAt: new Date(now - (4 + (drops.size % 7) * 3) * MINUTE),
      };
      const existingDrop = await tx.dealPriceDrop.findUnique({ where: { id: eventId } });
      if (!existingDrop) {
        await tx.dealPriceDrop.create({ data: { id: eventId, dealId: offer.id, isSample: true, ...event } });
      } else if (existingDrop.isSample) {
        await tx.dealPriceDrop.updateMany({ where: { id: eventId, isSample: true }, data: event });
      }
    } else if (offer.projectId === newestLaunchId) {
      data.dealPrice = offer.referencePrice - LAUNCH_DISCOUNT;
    }

    if (unseen.has(offer.id)) {
      data.createdAt = new Date(now - (20 + unseenIndex * 7) * MINUTE);
      data.startsAt = new Date(now - (40 + unseenIndex * 7) * MINUTE);
      unseenIndex += 1;
    } else if (offer.createdAt.getTime() > now - 8 * HOUR) {
      data.createdAt = new Date(now - 2 * DAY);
      if (offer.startsAt.getTime() > now - 2 * DAY) data.startsAt = new Date(now - 2 * DAY);
    }

    if (Object.keys(data).length) {
      await tx.deal.updateMany({ where: { id: offer.id, isSample: true }, data });
    }

    if (luxury.has(offer.id)) {
      await tx.projectCollection.upsert({
        where: { projectId_collection: { projectId: offer.projectId, collection: "LUXURY" } },
        create: { projectId: offer.projectId, collection: "LUXURY", isSample: true },
        update: {},
      });
    }
  }

  return { unseen, drops };
}

async function seedClaims(tx: Tx, offers: Offer[], now: number) {
  const buyers = await tx.user.findMany({
    where: { isSample: true, role: "BUYER", phone: { not: DEMO_PHONE } },
    orderBy: { phone: "asc" },
    select: { id: true },
    take: 12,
  });
  const desk = await tx.broker.findFirst({ where: { isDesk: true, isSample: true }, select: { id: true } });
  const fallbackBroker = desk ?? (await tx.broker.findFirst({ where: { isSample: true }, select: { id: true } }));
  if (!buyers.length || !fallbackBroker) return;

  const picked: Offer[] = [];
  for (const region of REGIONS) {
    picked.push(...byRegion(offers, region.name).slice(0, 2));
  }

  for (const [index, offer] of picked.entries()) {
    const createdAt = new Date(now - (3 + index * 6) * MINUTE);
    const claim = await tx.dealClaim.findFirst({
      where: { dealId: offer.id, isSample: true, buyer: { isSample: true }, lead: { isSample: true } },
      orderBy: { code: "asc" },
      select: { id: true },
    });
    if (claim) {
      await tx.dealClaim.updateMany({ where: { id: claim.id, isSample: true }, data: { createdAt } });
      continue;
    }
    const buyer = buyers[index % buyers.length];
    if (!buyer) continue;
    const code = `TRZ-U${String(index + 1).padStart(3, "0")}`;
    const existingCode = await tx.dealClaim.findUnique({ where: { code } });
    if (existingCode) continue;
    const lead = await tx.lead.create({
      data: {
        buyerId: buyer.id,
        projectId: offer.projectId,
        brokerId: offer.project.territory.primaryBrokerId ?? fallbackBroker.id,
        source: "DEAL_CLAIM",
        score: 48,
        temperature: "WARM",
        stage: "NEW",
        assignedAt: createdAt,
        isSample: true,
        createdAt,
      },
    });
    await tx.dealClaim.create({
      data: {
        dealId: offer.id,
        buyerId: buyer.id,
        leadId: lead.id,
        code,
        expiresAt: offer.endsAt,
        isSample: true,
        createdAt,
      },
    });
    await tx.deal.updateMany({
      where: { id: offer.id, isSample: true },
      data: { unitsClaimed: { increment: 1 } },
    });
  }
}

async function seedHistory(tx: Tx, offers: Offer[], unseen: Set<string>, now: number) {
  const buyer = await tx.user.findFirst({
    where: { phone: DEMO_PHONE, role: "BUYER", isSample: true },
    select: { id: true },
  });
  if (!buyer) return;
  const since = new Date(now - 14 * DAY);
  const keep = new Set<string>();

  for (const [rank, item] of HISTORY.entries()) {
    const offer = offers.find((row) => row.project.name === item.name);
    if (!offer) throw new Error(`Demo history project missing a live sample deal: ${item.name}`);
    const real = await tx.dealView.count({
      where: { buyerId: buyer.id, isSample: false, viewedAt: { gte: since }, deal: { projectId: offer.projectId } },
    });
    const price = await tx.deal.findUnique({ where: { id: offer.id }, select: { dealPrice: true, referencePrice: true } });
    const priceAtView = price?.referencePrice ?? offer.referencePrice;
    for (let index = 0; index < Math.max(0, item.count - real); index += 1) {
      const id = `sample-view-${offer.id}-${index}`;
      const viewedAt = new Date(now - (2 * HOUR + index * 18 * HOUR + rank * 11 * MINUTE));
      const existing = await tx.dealView.findUnique({ where: { id } });
      if (existing && (!existing.isSample || existing.buyerId !== buyer.id)) continue;
      keep.add(id);
      await tx.dealView.upsert({
        where: { id },
        create: { id, dealId: offer.id, buyerId: buyer.id, anonymousId: null, priceAtView, viewedAt, isSample: true },
        update: { dealId: offer.id, priceAtView, viewedAt },
      });
    }
  }

  const otherSample = await tx.dealView.findMany({
    where: { buyerId: buyer.id, isSample: true, id: { notIn: [...keep] } },
    orderBy: { id: "asc" },
    select: { id: true, dealId: true, viewedAt: true, priceAtView: true, deal: { select: { dealPrice: true, projectId: true } } },
  });

  const retainedProjects = new Set<string>();
  const detach: string[] = [];
  for (const view of otherSample) {
    if (unseen.has(view.dealId)) {
      detach.push(view.id);
      continue;
    }
    if (retainedProjects.has(view.deal.projectId) || retainedProjects.size >= 6) {
      detach.push(view.id);
      continue;
    }
    retainedProjects.add(view.deal.projectId);
    await tx.dealView.updateMany({
      where: { id: view.id, isSample: true, buyerId: buyer.id },
      data: {
        viewedAt: new Date(now - 16 * DAY),
        priceAtView: view.priceAtView ?? view.deal.dealPrice,
      },
    });
  }

  if (detach.length) {
    await tx.dealView.updateMany({
      where: { id: { in: detach }, isSample: true, buyerId: buyer.id },
      data: { buyerId: null, anonymousId: SAMPLE_VISITOR },
    });
  }

  const anonymous = await tx.dealView.findMany({
    where: { isSample: true, priceAtView: null },
    select: { id: true, buyerId: true, anonymousId: true, deal: { select: { dealPrice: true } } },
  });
  for (const view of anonymous) {
    await tx.dealView.updateMany({
      where: { id: view.id, isSample: true },
      data: {
        priceAtView: view.deal.dealPrice,
        anonymousId: view.buyerId ? view.anonymousId : (view.anonymousId ?? SAMPLE_VISITOR),
      },
    });
  }
}

async function seedCatalogueOffers(tx: Tx, now: number) {
  const offers = await loadOffers(tx);
  if (!offers.length) throw new Error("Seed the sample catalogue before adding urgency offers.");

  for (const offer of offers) await ensureLive(tx, offer, now);

  for (const item of HISTORY) {
    const live = offers.some((offer) => offer.project.name === item.name);
    if (live) continue;
    const project = await tx.project.findFirst({
      where: { name: item.name, isSample: true, publishState: "PUBLISHED" },
      include: { deals: { where: { isSample: true }, orderBy: { createdAt: "asc" } } },
    });
    if (!project) throw new Error(`Sample project missing: ${item.name}`);
    const deal = project.deals[0];
    if (!deal) throw new Error(`Sample deal missing for ${item.name}`);
    await tx.deal.updateMany({
      where: { id: deal.id, isSample: true },
      data: { status: "LIVE", startsAt: new Date(now - 12 * DAY), endsAt: new Date(now + 3 * DAY) },
    });
  }

  const refreshed = await loadOffers(tx);
  const { unseen } = await seedOffers(tx, refreshed, now);
  await seedClaims(tx, refreshed, now);
  await seedHistory(tx, refreshed, unseen, now);
}

export async function seedUrgency(prisma: PrismaClient) {
  const now = Date.now();
  await prisma.$transaction(
    async (tx) => {
      await seedPromotions(tx, now);
      await seedCatalogueOffers(tx, now);
    },
    { timeout: 120_000 },
  );
}

// Existing database: npx tsx --env-file=.env prisma/seed-urgency.ts
if (require.main === module) {
  const prisma = new PrismaClient();
  seedUrgency(prisma)
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

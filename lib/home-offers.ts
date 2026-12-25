import { cookies } from "next/headers";
import { citySlug } from "@/lib/cities";
import { prisma } from "@/lib/db";
import { formatDealPrice, formatDealSavings } from "@/lib/format";
import { DAY, discountPercent, matchesSearch, returningDeals, startOfIndiaDay } from "@/lib/offer-rules";

export type HomeQuery = { city?: string; zone?: string; locality?: string; category?: string; q?: string; under?: string };

const NCR = ["Delhi", "Gurugram", "Noida", "Greater Noida", "Ghaziabad"];

async function buyerViews(userId: string | null, now: number) {
  const anonymousId = (await cookies()).get("truzo-visitor")?.value ?? null;
  if (userId && anonymousId) {
    await prisma.dealView.updateMany({ where: { anonymousId, buyerId: null }, data: { buyerId: userId, anonymousId: null } });
  }
  const summary = new Map<string, { count: number; latest: number; price: number | null }>();
  if (!userId && !anonymousId) return summary;
  const views = await prisma.dealView.findMany({
    where: userId ? { buyerId: userId } : { anonymousId, buyerId: null },
    orderBy: { viewedAt: "desc" },
    select: { dealId: true, priceAtView: true, viewedAt: true, deal: { select: { projectId: true } } },
  });
  for (const view of views) {
    const date = view.viewedAt.getTime();
    const entry = summary.get(view.deal.projectId) ?? { count: 0, latest: date, price: view.priceAtView };
    if (date >= now - 14 * DAY) entry.count++;
    summary.set(view.deal.projectId, entry);
  }
  return summary;
}

async function inventory(userId: string | null, now: number) {
  const date = new Date(now);
  const [rows, history, saved] = await Promise.all([
    prisma.deal.findMany({
      where: { status: "LIVE", startsAt: { lte: date }, endsAt: { gt: date }, project: { publishState: "PUBLISHED" } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, projectId: true, type: true, title: true, subtitle: true, bannerUrl: true,
        dealPrice: true, referencePrice: true, giftValue: true, waivedCharges: true, endsAt: true, createdAt: true, startsAt: true,
        unitsOffered: true, unitsClaimed: true,
        _count: { select: {
          claims: { where: { createdAt: { gte: new Date(startOfIndiaDay(now)) } } },
          views: { where: { viewedAt: { gte: new Date(now - 14 * DAY) } } },
        } },
        priceDrops: { orderBy: { createdAt: "desc" }, select: { previousPrice: true, price: true, createdAt: true } },
        project: { select: {
          name: true, slug: true, launchDate: true, launchSlotsBooked: true, launchSlotsTotal: true, status: true,
          collections: { select: { collection: true } },
          configurations: { select: { bhk: true } },
          territory: { select: { city: true, zone: true, zoneRef: { select: { slug: true } }, locality: true } },
          media: { where: { type: "PHOTO" }, orderBy: [{ isCover: "desc" }, { order: "asc" }], take: 1, select: { url: true } },
          giftBundles: {
            where: { validTill: { gt: date }, items: { some: { product: { brand: "Samsung" } } } },
            select: { items: { where: { product: { brand: "Samsung" } }, select: {
              qty: true, product: { select: { model: true, mrp: true } },
            } } },
          },
        } },
      },
    }),
    buyerViews(userId, now),
    userId ? prisma.favourite.findMany({ where: { userId }, select: { projectId: true, savedPrice: true, dealId: true } }) : [],
  ]);
  const favourites = new Map(saved.map((row) => [row.projectId, row]));
  return rows.map((row) => {
    const p = row.project;
    const t = p.territory;
    const fav = favourites.get(row.projectId);
    const view = history.get(row.projectId);
    const drop = row.priceDrops[0];
    const gift = p.giftBundles.map(({ items }) => ({
      items: items.map((item) => item.product.model),
      value: items.reduce((sum, item) => sum + item.product.mrp * item.qty, 0),
    })).sort((a, b) => b.value - a.value)[0];
    const reduction = Math.max(0, row.referencePrice - row.dealPrice);
    return {
      id: row.id, projectId: row.projectId, slug: p.slug, name: p.name, city: t.city, locality: t.locality,
      zone: t.zone, zoneSlug: t.zoneRef?.slug ?? citySlug(t.zone),
      image: p.media[0]?.url ?? row.bannerUrl ?? "/media/fallback-home.svg",
      type: row.type, price: row.dealPrice, reference: row.referencePrice,
      percent: discountPercent(row.referencePrice, row.dealPrice), reduction,
      saving: reduction + row.waivedCharges + row.giftValue,
      end: row.endsAt.getTime(), created: Math.max(row.createdAt.getTime(), row.startsAt.getTime()),
      lowest: row.priceDrops.length > 0 && row.priceDrops.every((item) => row.dealPrice <= item.price),
      left: row.unitsOffered === null ? null : Math.max(0, row.unitsOffered - row.unitsClaimed),
      claims: row._count.claims, popularity: row._count.views,
      views: view?.count ?? 0, lastViewed: view?.latest ?? 0,
      viewedDrop: Math.max(0, (view?.price ?? row.dealPrice) - row.dealPrice),
      savedPrice: fav && (!fav.dealId || fav.dealId === row.id) ? fav.savedPrice : null,
      dropAt: drop?.createdAt.getTime() ?? 0, drop: drop ? drop.previousPrice - drop.price : 0,
      launch: p.launchDate.getTime(), slots: p.launchSlotsTotal, booked: p.launchSlotsBooked,
      launchExtra: Math.max(0, row.referencePrice - row.dealPrice),
      gifts: gift?.items ?? [], giftValue: gift?.value ?? 0,
      bank: row.type === "BANK_OFFER" ? { name: row.title, note: row.subtitle } : null,
      ready: p.status === "READY_TO_MOVE", luxury: p.collections.some((c) => c.collection === "LUXURY"),
      bhk: p.configurations.map((c) => c.bhk),
    };
  });
}

export type Offer = Awaited<ReturnType<typeof inventory>>[number];

function distinctProjects(offers: Offer[]) {
  const ids = new Set<string>();
  return offers.filter((offer) => !ids.has(offer.projectId) && ids.add(offer.projectId));
}

export async function loadShop(
  userId: string | null,
  query: HomeQuery,
  now: number,
  brief: { budgetMax?: number; cities?: string[] } = {},
) {
  const [all, promo, claims, wins] = await Promise.all([
    inventory(userId, now),
    prisma.setting.findUnique({ where: { key: "promo.yearEnd" } }),
    prisma.dealClaim.findMany({
      where: { createdAt: { gte: new Date(now - DAY) } },
      orderBy: { createdAt: "desc" }, take: 8, select: { dealId: true, createdAt: true },
    }),
    prisma.wheelWin.findMany({
      where: { createdAt: { gte: new Date(now - DAY) } },
      orderBy: { createdAt: "desc" }, take: 3, select: { prize: { select: { label: true } }, createdAt: true },
    }),
  ]);
  const today = startOfIndiaDay(now);
  const region = query.city || (brief.cities?.[0] ? citySlug(brief.cities[0]) : "all");
  const location = all.filter((item) => {
    if (item.left === 0) return false;
    if (region === "delhi-ncr") return NCR.includes(item.city);
    if (region !== "all" && citySlug(item.city) !== region) return false;
    if (query.zone && item.zoneSlug !== query.zone) return false;
    return !query.locality || citySlug(item.locality) === query.locality;
  });
  const local = location[0];
  const projects = distinctProjects(location);
  const ranked = [...location].sort((a, b) => b.percent - a.percent || b.saving - a.saving);
  const discount = distinctProjects(ranked.filter((item) => item.percent > 0));
  const unseen = projects.filter((item) => !item.lastViewed).sort((a, b) => b.created - a.created);
  const gifts = distinctProjects(location.filter((item) => item.giftValue > 0).sort((a, b) => b.giftValue - a.giftValue));
  const slotted = distinctProjects(location.filter((item) => item.slots && item.booked < item.slots).sort((a, b) => b.launch - a.launch));
  const launches = slotted.length >= 4 ? slotted : distinctProjects([...slotted, ...[...location].sort((a, b) => b.launch - a.launch)]);
  const ending = [...location].sort((a, b) => a.end - b.end);
  const latestDrop = location.filter((item) => item.drop > 0).sort((a, b) => b.dropAt - a.dropAt)[0];
  const mostClaimed = location.filter((item) => item.claims > 0).sort((a, b) => b.claims - a.claims)[0];
  const personal = distinctProjects(returningDeals(location, now));
  const trending = distinctProjects([...location].sort((a, b) => b.popularity - a.popularity || b.claims - a.claims));
  const flash = distinctProjects(ending.filter((item) => item.luxury && item.end < today + DAY));
  const legacy: Record<string, string> = {
    LIGHTNING: "lightning", PRICE_DROP: "drops", BANK_OFFER: "bank", GIFT_BUNDLE: "gifts",
  };
  const requested = query.category && legacy[query.category] ? legacy[query.category] : query.category;
  const groups = {
    all: location, lightning: ending.filter((item) => item.type === "LIGHTNING"),
    discount: discount.filter((item) => item.percent >= 25), launches, gifts,
    bank: location.filter((item) => item.bank), ready: location.filter((item) => item.ready),
    luxury: location.filter((item) => item.luxury), unseen, drops: discount, flash, personal, trending,
  };
  const category = requested && Object.hasOwn(groups, requested) ? requested as keyof typeof groups : "all";
  const results = category !== "all" || query.q || query.under || query.locality
    ? groups[category].filter((item) => (!query.q || matchesSearch(query.q, item)) && (!query.under || item.price <= Number(query.under))).slice(0, 48)
    : null;
  const promoWindow = promo?.value as { label?: string; closesAt?: string } | null;
  const cities = [...new Set(all.map((item) => item.city))].sort();
  const activity = claims.flatMap((claim) => {
    const deal = all.find((item) => item.id === claim.dealId);
    if (!deal) return [];
    const savings = deal.saving > 0 ? formatDealSavings(deal.saving) : "an offer";
    return [{ text: `A buyer in ${deal.locality} claimed ${savings} on ${deal.name}`, at: claim.createdAt.getTime() }];
  });
  const latest = all.filter((d) => d.drop > 0 && d.dropAt > now - DAY).sort((a, b) => b.dropAt - a.dropAt)[0];
  const launch = launches[0];
  if (latest) activity.splice(1, 0, { text: `Price dropped ${formatDealPrice(latest.drop)} at ${latest.name}`, at: latest.dropAt });
  if (launch) activity.splice(2, 0, { text: `${launch.name} · ${launch.booked} of ${launch.slots} launch slots booked`, at: 0 });
  activity.splice(3, 0, ...wins.map((win) => ({ text: `A buyer won ${win.prize.label}`, at: win.createdAt.getTime() })));
  for (const item of ending.filter((item) => item.left !== null && item.left > 0 && item.left <= 3).slice(0, 3)) {
    activity.push({ text: `${item.name} · Only ${item.left} ${item.left === 1 ? "unit" : "units"} left at this price`, at: 0 });
  }
  return {
    activity, promo: promoWindow?.closesAt && Date.parse(promoWindow.closesAt) > now ? promoWindow : null,
    region, cities,
    category, results, total: location.length, zoneName: local?.zone, localityName: local?.locality,
    personal: personal.length > 0, picks: (personal.length ? personal : trending).slice(0, 4),
    best: ranked[0], launch: slotted[0], gift: gifts[0], giftCount: gifts.length,
    giftNames: [...new Set(gifts.flatMap((item) => item.gifts))].slice(0, 3),
    earliest: ending[0], latestDrop, mostClaimed, newest: unseen[0],
    panels: { lightning: groups.lightning.slice(0, 4), launches: launches.slice(0, 4), gifts: gifts.slice(0, 4), bank: groups.bank.slice(0, 4) },
    rails: {
      unseen: unseen.slice(0, 12),
      drops: discount.slice(0, 12),
      gifts: gifts.slice(0, 12),
      flash: flash.slice(0, 12),
      budget: brief.budgetMax ? distinctProjects(ranked.filter((item) => item.price <= brief.budgetMax!)).slice(0, 12) : [],
    },
    budgetMax: brief.budgetMax ?? null,
    nextChange: Math.min(today + DAY, ...all.map((item) => item.end)),
  };
}

export type Shop = Awaited<ReturnType<typeof loadShop>>;

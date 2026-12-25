import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { calculateEmi, roundRupee } from "@/lib/emi";
import { formatINR } from "@/lib/format";
import { audit, proposeAction } from "@/lib/assist/pending";
import { allInFor, expertOf, findProject, loadProjects, liveDeal, matchesPlace, toMatch, type LoadedProject } from "@/lib/assist/inventory";
import type { AssistBrief, AssistCard, ExpertCard, MatchCard } from "@/lib/assist/types";
import type { AssistOwner } from "@/lib/assist/identity";

export type ToolContext = {
  conversationId: string;
  owner: AssistOwner;
  brief: AssistBrief;
  onStep: (text: string) => void;
  onCard: (card: AssistCard) => void;
};

const cache = new Map<string, { at: number; value: unknown }>();

async function cached<T>(ctx: ToolContext, key: string, run: () => Promise<T>): Promise<T> {
  const id = `${ctx.conversationId}:${key}`;
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < 60_000) return hit.value as T;
  const value = await run();
  cache.set(id, { at: Date.now(), value });
  return value;
}

async function logged<T>(ctx: ToolContext, tool: string, input: unknown, run: () => Promise<T>): Promise<T> {
  const value = await run();
  await audit(ctx.conversationId, ctx.owner, "tool", tool, { input: input as Prisma.InputJsonValue });
  return value;
}

export type SearchFilters = {
  status?: string;
  priceMax?: number;
  priceMin?: number;
  bhk?: number[];
  cities?: string[];
  localities?: string[];
  dealType?: string;
  possessionBy?: string;
  amenities?: string[];
  metroKm?: number;
  schoolKm?: number;
  endingToday?: boolean;
  gift?: string;
  limit?: number;
};

function endOfIndiaDay(now: Date) {
  const ist = new Date(now.getTime() + 5.5 * 3600_000);
  const end = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + 1) - 5.5 * 3600_000;
  return new Date(end);
}

function filterProjects(projects: LoadedProject[], filters: SearchFilters, dealsOnly: boolean) {
  const now = new Date();
  return projects.filter((project) => {
    const deal = liveDeal(project, now);
    if (dealsOnly && !deal) return false;
    if (filters.status && project.status !== filters.status) return false;
    const places = [...(filters.cities ?? []), ...(filters.localities ?? [])];
    if (!matchesPlace(project, places)) return false;
    if (filters.bhk?.length && !project.configurations.some((config) => filters.bhk?.includes(config.bhk))) return false;
    const priced = allInFor(project, filters.bhk);
    const priceMax = rupees(filters.priceMax);
    const priceMin = rupees(filters.priceMin);
    if (priceMax && priced.allIn > priceMax) return false;
    if (priceMin && priced.allIn < priceMin) return false;
    if (filters.dealType && deal?.type !== filters.dealType) return false;
    if (filters.possessionBy) {
      const by = Date.parse(filters.possessionBy);
      if (Number.isFinite(by) && project.possessionDate.getTime() > by) return false;
    }
    if (filters.amenities?.length) {
      const names = project.amenities.map((item) => item.amenity.name.toLowerCase()).join(" ");
      if (!filters.amenities.every((amenity) => names.includes(amenity.toLowerCase()))) return false;
    }
    if (filters.metroKm != null) {
      const metro = project.nearbyPlaces.filter((place) => place.category === "METRO").sort((a, b) => a.distanceKm - b.distanceKm)[0];
      if (!metro || metro.distanceKm > filters.metroKm) return false;
    }
    if (filters.schoolKm != null) {
      const school = project.nearbyPlaces.filter((place) => place.category === "SCHOOL").sort((a, b) => a.distanceKm - b.distanceKm)[0];
      if (!school || school.distanceKm > filters.schoolKm) return false;
    }
    if (filters.endingToday && (!deal || deal.endsAt > endOfIndiaDay(now))) return false;
    if (filters.gift) {
      const gifts = project.giftBundles.flatMap((bundle) => bundle.items.map((item) => `${item.product.brand} ${item.product.model}`)).join(" ").toLowerCase();
      if (!gifts.includes(filters.gift.toLowerCase()) && !(deal && deal.giftValue > 0 && filters.gift.toLowerCase() === "gift")) return false;
    }
    return true;
  });
}

function filtersFromBrief(brief: AssistBrief, extra: SearchFilters = {}): SearchFilters {
  const must = (brief.mustHaves ?? []).join(" ").toLowerCase();
  return {
    priceMax: brief.budgetMax,
    bhk: brief.bhk,
    cities: brief.cities,
    localities: brief.localities,
    possessionBy: brief.possessionBy,
    metroKm: must.includes("metro") ? 2 : undefined,
    schoolKm: must.includes("school") ? 3 : undefined,
    amenities: (brief.mustHaves ?? []).filter((item) => !/metro|school/i.test(item)),
    ...extra,
  };
}

function rupees(value: number | undefined) {
  if (value == null || value <= 0) return value;
  if (value < 100) return Math.round(value * 10_000_000);
  if (value < 1000) return Math.round(value * 100_000);
  return value;
}

export async function getUserContext(ctx: ToolContext) {
  ctx.onStep("Checking your saved preferences…");
  return logged(ctx, "getUserContext", {}, async () => {
    if (!ctx.owner.userId) return { signedIn: false, note: "The buyer is not signed in." };
    const user = await prisma.user.findUnique({
      where: { id: ctx.owner.userId },
      select: {
        name: true,
        city: true,
        budgetMin: true,
        budgetMax: true,
        favourites: { include: { project: { select: { id: true, name: true, slug: true } } }, take: 8 },
        recentlyViewed: { orderBy: { viewedAt: "desc" }, take: 5, include: { project: { select: { id: true, name: true } } } },
        dealClaims: { orderBy: { createdAt: "desc" }, take: 5, include: { deal: { select: { id: true, title: true } } } },
        loanApplications: { orderBy: { createdAt: "desc" }, take: 3, select: { id: true, loanAmount: true, status: true } },
      },
    });
    if (!user) return { signedIn: false };
    return {
      signedIn: true,
      firstName: user.name.split(" ")[0],
      city: user.city,
      budgetMin: user.budgetMin,
      budgetMax: user.budgetMax,
      favourites: user.favourites.map((item) => ({ projectId: item.project.id, name: item.project.name })),
      recentViews: user.recentlyViewed.map((item) => ({ projectId: item.project.id, name: item.project.name })),
      claimedDeals: user.dealClaims.map((item) => ({ dealId: item.deal.id, title: item.deal.title })),
      loanApplications: user.loanApplications,
    };
  });
}

export async function updateBrief(ctx: ToolContext, fields: AssistBrief) {
  ctx.onStep("Updating your brief…");
  return logged(ctx, "updateBrief", fields, async () => {
    const next: AssistBrief = { ...ctx.brief };
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined && value !== null) (next as Record<string, unknown>)[key] = value;
    }
    if (typeof next.budgetMax === "number" && next.budgetMax > 0 && next.budgetMax < 100) next.budgetMax = Math.round(next.budgetMax * 10_000_000);
    else if (typeof next.budgetMax === "number" && next.budgetMax >= 100 && next.budgetMax < 1000) next.budgetMax = Math.round(next.budgetMax * 100_000);
    ctx.brief = next;
    await prisma.assistConversation.update({
      where: { id: ctx.conversationId },
      data: { brief: next as Prisma.InputJsonValue },
    });
    if (ctx.owner.userId) {
      await prisma.user.update({
        where: { id: ctx.owner.userId },
        data: {
          ...(next.budgetMax ? { budgetMax: Math.round(next.budgetMax) } : {}),
          ...(next.cities?.[0] ? { city: next.cities[0] } : {}),
        },
      });
    }
    ctx.onCard({ kind: "brief", brief: next });
    return { brief: next };
  });
}

export async function search(ctx: ToolContext, filters: SearchFilters, dealsOnly: boolean) {
  const merged = filtersFromBrief(ctx.brief, filters);
  const projects = await cached(ctx, "projects", () => loadProjects());
  const matched = filterProjects(projects, merged, dealsOnly);
  const homes = matched
    .map((project) => toMatch(project, ctx.brief))
    .sort((a, b) => b.score - a.score || a.allInPrice - b.allInPrice)
    .slice(0, filters.limit ?? 6);
  return { count: matched.length, homes };
}

export async function searchDeals(ctx: ToolContext, filters: SearchFilters) {
  ctx.onStep("Searching live deals…");
  return logged(ctx, "searchDeals", filters, async () => {
    let result = await search(ctx, filters, true);
    let title = "Live deals that fit";
    if (!result.homes.length) {
      result = await search(ctx, filters, false);
      title = "Homes that fit";
    }
    ctx.onStep(`Searched ${result.count} live deals`);
    if (result.homes.length) ctx.onCard({ kind: "matches", homes: result.homes.slice(0, 3), title });
    await rememberShortlist(ctx, result.homes.slice(0, 3));
    return result;
  });
}

export async function searchProjects(ctx: ToolContext, filters: SearchFilters) {
  ctx.onStep("Searching live projects…");
  return logged(ctx, "searchProjects", filters, async () => {
    const result = await search(ctx, filters, false);
    ctx.onStep(`Searched ${result.count} live projects`);
    if (result.homes.length) ctx.onCard({ kind: "matches", homes: result.homes.slice(0, 3), title: "Homes that fit" });
    await rememberShortlist(ctx, result.homes.slice(0, 3));
    return result;
  });
}

async function rememberShortlist(ctx: ToolContext, homes: MatchCard[]) {
  if (!homes.length) return;
  await prisma.assistConversation.update({
    where: { id: ctx.conversationId },
    data: { shortlist: homes as unknown as Prisma.InputJsonValue },
  });
  if (!ctx.owner.userId) return;
  for (const home of homes) {
    await prisma.favourite.upsert({
      where: { userId_projectId: { userId: ctx.owner.userId, projectId: home.projectId } },
      create: { userId: ctx.owner.userId, projectId: home.projectId, dealId: home.dealId, savedPrice: home.allInPrice },
      update: {},
    });
  }
}

export async function rankMatches(ctx: ToolContext, input: { brief?: AssistBrief; projectIds?: string[] }) {
  ctx.onStep("Ranking matches…");
  return logged(ctx, "rankMatches", input, async () => {
    const brief = { ...ctx.brief, ...(input.brief ?? {}) };
    const projects = await loadProjects(input.projectIds?.length ? { OR: [{ id: { in: input.projectIds } }, { slug: { in: input.projectIds } }] } : {});
    const homes = (input.projectIds?.length ? projects : filterProjects(projects, filtersFromBrief(brief, {}), false))
      .map((project) => toMatch(project, brief))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    ctx.onCard({ kind: "matches", homes, title: "Ranked matches" });
    await rememberShortlist(ctx, homes.slice(0, 3));
    return { homes };
  });
}

export async function getProjectDetails(ctx: ToolContext, id: string) {
  ctx.onStep("Opening the project details…");
  return logged(ctx, "getProjectDetails", { id }, async () => {
    const project = await findProject(id);
    if (!project) return { missing: true as const };
    const home = toMatch(project, ctx.brief);
    const details = [
      { label: "Developer", value: project.developer.name },
      { label: "RERA", value: project.rera ? `${project.rera.reraNumber} (${project.rera.state})` : "RERA number is not on file" },
      ...project.configurations.map((config) => ({
        label: config.label,
        value: `${formatINR(allInFor({ ...project, configurations: [config], deals: project.deals.filter((deal) => !deal.configurationId || deal.configurationId === config.id) }, [config.bhk]).allIn)} all-in · ${config.carpetArea} sq ft carpet`,
      })),
      { label: "Amenities", value: project.amenities.map((item) => item.amenity.name).slice(0, 8).join(", ") || "Not listed" },
      {
        label: "Nearby",
        value: project.nearbyPlaces
          .slice()
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 6)
          .map((place) => `${place.name} ${place.distanceKm} km`)
          .join(", ") || "No nearby places on file",
      },
      {
        label: "Gifts",
        value: project.giftBundles.flatMap((bundle) => bundle.items.map((item) => `${item.product.brand} ${item.product.model}`)).join(", ") || "No gift bundle on file",
      },
    ];
    ctx.onCard({ kind: "project", home, details });
    ctx.onCard({ kind: "map", title: `Around ${project.name}`, homes: [home] });
    return {
      projectId: project.id,
      name: project.name,
      locality: project.territory.locality,
      city: project.territory.city,
      allInPrice: home.allInPrice,
      rera: project.rera?.reraNumber ?? null,
      possession: home.possession,
      configurations: project.configurations.map((config) => ({
        bhk: config.bhk,
        carpetArea: config.carpetArea,
        allIn: allInFor({ ...project, configurations: [config] }, [config.bhk]).allIn,
      })),
      amenities: project.amenities.map((item) => item.amenity.name),
      nearby: project.nearbyPlaces.map((place) => ({ category: place.category, name: place.name, distanceKm: place.distanceKm })),
      gifts: project.giftBundles.map((bundle) => bundle.title),
      deal: home.dealId ? { dealId: home.dealId, allIn: home.allInPrice, endsAt: home.endsAt, unitsLeft: home.unitsLeft } : null,
    };
  });
}

async function bankRates() {
  const banks = await prisma.bank.findMany({ include: { rates: { orderBy: { effectiveFrom: "desc" }, take: 1 } } });
  return banks
    .filter((bank) => bank.rates[0])
    .map((bank) => ({
      id: bank.id,
      name: bank.name,
      rate: bank.rates[0].rateFrom,
      maxLtv: bank.maxLtvPercent,
      maxTenure: bank.maxTenureYears,
    }))
    .sort((a, b) => a.rate - b.rate);
}

export async function calcEmi(ctx: ToolContext, input: { price: number; downPct: number; rate?: number; years?: number }) {
  const banks = await bankRates();
  const rate = input.rate ?? banks[0]?.rate ?? 0;
  const years = input.years ?? 20;
  ctx.onStep(`Estimating EMI on ${formatINR(input.price)}…`);
  return logged(ctx, "calcEmi", input, async () => {
    if (!rate) return { missing: true as const, note: "No bank rates are on file." };
    const loanAmount = Math.max(0, Math.round(input.price * (1 - input.downPct / 100)));
    const emi = loanAmount > 0 ? roundRupee(calculateEmi(loanAmount, rate, years).emi) : 0;
    const totalInterest = loanAmount > 0 ? roundRupee(calculateEmi(loanAmount, rate, years).totalInterest) : 0;
    const card = {
      kind: "emi" as const,
      price: input.price,
      downPct: input.downPct,
      rate,
      years,
      loanAmount,
      emi,
      totalInterest,
      banks: banks.slice(0, 4).map((bank) => ({
        name: bank.name,
        rate: bank.rate,
        emi: loanAmount > 0 ? roundRupee(calculateEmi(loanAmount, bank.rate, Math.min(years, bank.maxTenure || years)).emi) : 0,
      })),
      note: "EMI is an estimate. The bank confirms the final rate and EMI.",
    };
    ctx.onCard(card);
    ctx.onStep(`Estimated EMIs from ${banks.length} banks`);
    return card;
  });
}

export async function compareBankOffers(ctx: ToolContext, loanAmount: number) {
  ctx.onStep(`Comparing bank offers for ${formatINR(loanAmount)}…`);
  return logged(ctx, "compareBankOffers", { loanAmount }, async () => {
    const banks = await bankRates();
    const offers = banks.map((bank) => ({
      bankId: bank.id,
      name: bank.name,
      rate: bank.rate,
      emi: loanAmount > 0 ? roundRupee(calculateEmi(loanAmount, bank.rate, Math.min(20, bank.maxTenure || 20)).emi) : 0,
    }));
    if (offers.length) {
      ctx.onCard({
        kind: "emi",
        price: loanAmount,
        downPct: 0,
        rate: offers[0].rate,
        years: 20,
        loanAmount,
        emi: offers[0].emi,
        totalInterest: loanAmount > 0 ? roundRupee(calculateEmi(loanAmount, offers[0].rate, 20).totalInterest) : 0,
        banks: offers,
        note: "Indicative EMIs from live bank rates. The bank confirms the final figure.",
      });
    }
    ctx.onStep(`Compared ${offers.length} bank offers`);
    return { offers, note: "Estimates confirmed by the bank." };
  });
}

export async function compareProjects(ctx: ToolContext, ids: string[]) {
  ctx.onStep("Comparing homes side by side…");
  return logged(ctx, "compareProjects", { ids }, async () => {
    const projects = (await Promise.all(ids.slice(0, 4).map((id) => findProject(id)))).filter((item): item is LoadedProject => Boolean(item));
    if (projects.length < 2) return { missing: true as const, note: "I need at least two listed homes to compare." };
    const banks = await bankRates();
    const rate = banks[0]?.rate ?? 0;
    const down = ctx.brief.downPaymentPct ?? 20;
    const homes = projects.map((project) => toMatch(project, ctx.brief));
    const rows = [
      { label: "All-in price", values: homes.map((home) => formatINR(home.allInPrice)), winner: indexOfMin(homes.map((home) => home.allInPrice)) },
      {
        label: "Carpet area",
        values: projects.map((project) => {
          const config = project.configurations.find((item) => !ctx.brief.bhk?.length || ctx.brief.bhk.includes(item.bhk)) ?? project.configurations[0];
          return config ? `${config.carpetArea} sq ft` : "Not on file";
        }),
        winner: indexOfMax(projects.map((project) => (project.configurations.find((item) => !ctx.brief.bhk?.length || ctx.brief.bhk.includes(item.bhk)) ?? project.configurations[0])?.carpetArea ?? 0)),
      },
      { label: "Metro", values: homes.map((home) => (home.metroKm == null ? "Not on file" : `${home.metroKm} km`)), winner: indexOfMin(homes.map((home) => home.metroKm ?? 99)) },
      { label: "School", values: homes.map((home) => (home.schoolKm == null ? "Not on file" : `${home.schoolKm} km`)), winner: indexOfMin(homes.map((home) => home.schoolKm ?? 99)) },
      {
        label: "Possession",
        values: homes.map((home) => home.possession),
        winner: indexOfMin(projects.map((project) => project.possessionDate.getTime())),
      },
      { label: "Deal", values: homes.map((home) => (home.dealId ? `Save ${formatINR(home.savings)}` : "No live deal")), winner: indexOfMax(homes.map((home) => home.savings)) },
      {
        label: "Loan",
        values: projects.map((project) => `${project.bankApprovals.length} approved banks`),
        winner: indexOfMax(projects.map((project) => project.bankApprovals.length)),
      },
      {
        label: `EMI (${down}% down)`,
        values: homes.map((home) => {
          if (!rate) return "Not on file";
          const loan = home.allInPrice * (1 - down / 100);
          return formatINR(roundRupee(calculateEmi(loan, rate, 20).emi));
        }),
        winner: rate ? indexOfMin(homes.map((home) => home.allInPrice)) : null,
      },
    ];
    const best = [...homes].sort((a, b) => b.score - a.score)[0];
    const take = `My take: ${best.name} scores highest against your brief at ${best.score}% match. ${best.reasons.join(". ") || "It is the closest fit in this set."} The trade-off is personal — compare the all-in price and commute before deciding.`;
    const card = {
      kind: "comparison" as const,
      homes: homes.map((home) => ({ name: home.name, slug: home.slug })),
      rows,
      take,
      footnote: rate ? `EMI estimate at ${rate}% over 20 years with ${down}% down. The bank confirms the final EMI.` : "Bank rates are not on file.",
    };
    ctx.onCard(card);
    ctx.onCard({ kind: "map", title: "Where these homes sit", homes });
    return card;
  });
}

function indexOfMin(values: number[]) {
  if (!values.length) return null;
  let best = 0;
  values.forEach((value, index) => {
    if (value < values[best]) best = index;
  });
  return best;
}

function indexOfMax(values: number[]) {
  if (!values.length) return null;
  let best = 0;
  values.forEach((value, index) => {
    if (value > values[best]) best = index;
  });
  return best;
}

export async function estimateEligibility(ctx: ToolContext, input: { income: number; existingEmi: number; age: number; employment: string }) {
  ctx.onStep(`Checking loan eligibility for ${formatINR(input.income)} monthly income…`);
  return logged(ctx, "estimateEligibility", input, async () => {
    const foir = input.employment.toUpperCase().includes("SELF") ? 0.5 : 0.55;
    const room = Math.max(0, input.income * foir - input.existingEmi);
    const years = Math.max(5, Math.min(30, 65 - input.age));
    const banks = await bankRates();
    const rate = banks[0]?.rate ?? 0;
    let maxLoan = 0;
    if (rate > 0 && room > 0) {
      const monthly = rate / 12 / 100;
      const months = years * 12;
      maxLoan = roundRupee(room * ((1 + monthly) ** months - 1) / (monthly * (1 + monthly) ** months));
    }
    const card = {
      kind: "eligibility" as const,
      income: input.income,
      existingEmi: input.existingEmi,
      age: input.age,
      employment: input.employment,
      maxLoan: maxLoan,
      note: rate
        ? `Estimate only, using ${Math.round(foir * 100)}% of income for EMIs over ${years} years at ${rate}%. The bank confirms eligibility.`
        : "Bank rates are not on file, so I cannot estimate a loan.",
    };
    ctx.onCard(card);
    return card;
  });
}

export async function getLocalityInsights(ctx: ToolContext, locality: string) {
  ctx.onStep(`Looking up ${locality}…`);
  return logged(ctx, "getLocalityInsights", { locality }, async () => {
    const projects = await loadProjects();
    const inArea = projects.filter((project) => matchesPlace(project, [locality]));
    if (!inArea.length) return { missing: true as const, note: `No listed homes found for ${locality}.` };
    const territory = inArea[0].territory;
    const avg = territory.avgPricePerSqft ?? Math.round(inArea.reduce((sum, project) => sum + project.avgPricePerSqft, 0) / inArea.length);
    const insight = await prisma.marketInsight.findFirst({
      where: { OR: [{ locality: territory.locality }, { city: territory.city }] },
      orderBy: { sortOrder: "asc" },
    });
    const schools = [...new Set(inArea.flatMap((project) => project.nearbyPlaces.filter((place) => place.category === "SCHOOL").map((place) => place.name)))].slice(0, 3);
    const metros = [...new Set(inArea.flatMap((project) => project.nearbyPlaces.filter((place) => place.category === "METRO").map((place) => place.name)))].slice(0, 3);
    const deals = inArea.filter((project) => liveDeal(project)).length;
    const card = {
      kind: "locality" as const,
      locality: territory.locality,
      city: territory.city,
      avgPsf: avg,
      trend: insight?.callout || "No trend note is on file for this locality.",
      deals,
      schools,
      metros,
    };
    ctx.onCard(card);
    return card;
  });
}

export async function getExpert(ctx: ToolContext, locality: string) {
  ctx.onStep(`Finding the ${locality} expert…`);
  return logged(ctx, "getExpert", { locality }, async () => {
    const projects = await loadProjects();
    const project = projects.find((item) => matchesPlace(item, [locality]));
    const expert = project ? expertOf(project) : null;
    if (!expert) return { missing: true as const, note: "No locality expert is on file." };
    ctx.onCard({ kind: "expert", expert });
    return expert;
  });
}

export async function saveFavourite(ctx: ToolContext, id: string) {
  ctx.onStep("Saving this home to favourites…");
  return logged(ctx, "saveFavourite", { id }, async () => {
    const project = await findProject(id);
    if (!project) return { missing: true as const };
    if (!ctx.owner.userId) return { needsLogin: true as const, note: "Sign in to save favourites." };
    const home = toMatch(project, ctx.brief);
    await prisma.favourite.upsert({
      where: { userId_projectId: { userId: ctx.owner.userId, projectId: project.id } },
      create: { userId: ctx.owner.userId, projectId: project.id, dealId: home.dealId, savedPrice: home.allInPrice },
      update: {},
    });
    const card = { kind: "favourite" as const, projectId: project.id, name: project.name, saved: true };
    ctx.onCard(card);
    return card;
  });
}

function nextSaturday(): Date {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 3600_000);
  const day = ist.getUTCDay();
  const add = (6 - day + 7) % 7 || 7;
  const saturday = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + add, 11, 0, 0) - 5.5 * 3600_000);
  return saturday;
}

export function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export async function bookSiteVisit(
  ctx: ToolContext,
  input: { projectId: string; slots?: string[]; mode?: string; pickup?: boolean; projectIds?: string[] },
) {
  ctx.onStep("Preparing a site-visit proposal…");
  return logged(ctx, "bookSiteVisit", input, async () => {
    const ids = input.projectIds?.length ? input.projectIds : [input.projectId];
    const projects = (await Promise.all(ids.slice(0, 3).map((id) => findProject(id)))).filter((item): item is LoadedProject => Boolean(item));
    if (!projects.length) return { missing: true as const };
    const slots = (input.slots ?? []).filter((slot) => Number.isFinite(Date.parse(slot)));
    const when = slots.length ? slots : [nextSaturday().toISOString()];
    const mode = input.mode === "VIDEO" ? "VIDEO" : "IN_PERSON";
    const expert = expertOf(projects[0]);
    const visits = projects.map((project, index) => ({
      projectId: project.id,
      name: project.name,
      slotStart: when[Math.min(index, when.length - 1)],
      mode,
      pickup: Boolean(input.pickup),
    }));
    const label = visits.length > 1 ? `Yes, book ${visits.length === 2 ? "both" : "these"}` : "Yes, book it";
    const card = await proposeAction(
      ctx.conversationId,
      "bookSiteVisit",
      { visits },
      {
        title: visits.length > 1 ? "Shall I book these site visits?" : `Shall I book a site visit at ${visits[0].name}?`,
        detail: visits.map((visit) => `${visit.name} · ${formatWhen(visit.slotStart)} · ${visit.mode === "VIDEO" ? "Video call" : "In person"}${visit.pickup ? " · pickup requested" : ""}`).join("; ") + (expert ? `. ${expert.name} will host.` : ""),
        confirmLabel: label,
        declineLabel: "Other times",
        expert,
      },
    );
    ctx.onCard(card);
    return { pendingAction: card, note: "Nothing is booked until the buyer confirms." };
  });
}

async function proposeDeal(ctx: ToolContext, dealId: string, kind: "claimDeal" | "lockPrice") {
  const deal = await prisma.deal.findFirst({
    where: { id: dealId, status: "LIVE" },
    include: { project: { include: { territory: { include: { primaryBroker: { include: { user: true } } } } } } },
  });
  if (!deal) return { missing: true as const };
  const project = await findProject(deal.projectId);
  const expert = project ? expertOf(project) : null;
  const card = await proposeAction(
    ctx.conversationId,
    kind,
    { dealId: deal.id, projectId: deal.projectId },
    {
      title: kind === "lockPrice" ? `Shall I lock the price at ${deal.project.name} for 48 hours?` : `Shall I claim this deal at ${deal.project.name}?`,
      detail: `${deal.title}. All-in offer ${formatINR(deal.dealPrice)}. This shares your contact with the locality expert.`,
      confirmLabel: kind === "lockPrice" ? "Yes, lock it" : "Yes, claim it",
      declineLabel: "Not now",
      expert,
    },
  );
  ctx.onCard(card);
  return { pendingAction: card, note: "Nothing is claimed until the buyer confirms." };
}

export async function claimDeal(ctx: ToolContext, dealId: string) {
  ctx.onStep("Preparing a deal claim…");
  return logged(ctx, "claimDeal", { dealId }, () => proposeDeal(ctx, dealId, "claimDeal"));
}

export async function lockPrice(ctx: ToolContext, dealId: string) {
  ctx.onStep("Preparing a 48-hour price lock…");
  return logged(ctx, "lockPrice", { dealId }, () => proposeDeal(ctx, dealId, "lockPrice"));
}

export async function createEnquiry(ctx: ToolContext, input: { projectId: string; message: string }) {
  ctx.onStep("Preparing an enquiry…");
  return logged(ctx, "createEnquiry", input, async () => {
    const project = await findProject(input.projectId);
    if (!project) return { missing: true as const };
    const expert = expertOf(project);
    const card = await proposeAction(
      ctx.conversationId,
      "createEnquiry",
      { projectId: project.id, message: input.message.slice(0, 500) },
      {
        title: `Shall I send this enquiry to ${expert?.name ?? "your expert"}?`,
        detail: `About ${project.name}: ${input.message.slice(0, 240)}. Your phone number will be shared with the expert.`,
        confirmLabel: "Yes, send it",
        declineLabel: "Not now",
        expert,
      },
    );
    ctx.onCard(card);
    return { pendingAction: card, note: "Nothing is sent until the buyer confirms." };
  });
}

export async function requestCallback(ctx: ToolContext, input: { time: string; projectId?: string }) {
  ctx.onStep("Preparing a callback request…");
  return logged(ctx, "requestCallback", input, async () => {
    const project = input.projectId ? await findProject(input.projectId) : null;
    const expert: ExpertCard | null = project ? expertOf(project) : null;
    const card = await proposeAction(
      ctx.conversationId,
      "requestCallback",
      { time: input.time, projectId: project?.id ?? null },
      {
        title: "Shall I ask your expert to call you back?",
        detail: `Callback around ${input.time}. Your phone number will be shared with ${expert?.name ?? "the locality expert"}.`,
        confirmLabel: "Yes, call me",
        declineLabel: "Not now",
        expert,
      },
    );
    ctx.onCard(card);
    return { pendingAction: card, note: "Nothing is sent until the buyer confirms." };
  });
}

export async function startLoanApplication(ctx: ToolContext, input: { projectId: string; bankIds?: string[] }) {
  ctx.onStep("Preparing a loan application…");
  return logged(ctx, "startLoanApplication", input, async () => {
    const project = await findProject(input.projectId);
    if (!project) return { missing: true as const };
    const expert = expertOf(project);
    const card = await proposeAction(
      ctx.conversationId,
      "startLoanApplication",
      { projectId: project.id, bankIds: input.bankIds ?? [] },
      {
        title: `Shall I open a loan application for ${project.name}?`,
        detail: "I'll open a pre-filled draft. You review and submit it yourself.",
        confirmLabel: "Yes, open it",
        declineLabel: "Not now",
        expert,
      },
    );
    ctx.onCard(card);
    return { pendingAction: card, note: "Nothing is opened until the buyer confirms." };
  });
}

export async function suggestChips(ctx: ToolContext, options: string[]) {
  ctx.onCard({ kind: "chips", options: options.slice(0, 4) });
  return { offered: options.slice(0, 4) };
}


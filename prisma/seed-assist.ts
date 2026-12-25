import { PrismaClient, type Prisma } from "@prisma/client";
import { allInFor, toMatch } from "../lib/assist/inventory";
import { projectInclude } from "../lib/assist/inventory";
import type { AssistBrief, AssistCard, MatchCard } from "../lib/assist/types";
import { formatINR } from "../lib/format";
import { calculateEmi, roundRupee } from "../lib/emi";

export async function seedAssist(prisma: PrismaClient) {
  const buyer = await prisma.user.findUnique({ where: { phone: "+919000001234" } });
  if (!buyer) return;
  const projects = await prisma.project.findMany({
    where: { publishState: "PUBLISHED" },
    include: projectInclude,
  });
  const targets = projects.filter((project) => /dwarka expressway|gurugram/i.test(`${project.territory.city} ${project.territory.zone} ${project.territory.locality}`));
  for (const project of targets) {
    const metro = project.nearbyPlaces.find((place) => place.category === "METRO");
    const school = project.nearbyPlaces.find((place) => place.category === "SCHOOL");
    if (!metro) {
      await prisma.nearbyPlace.create({
        data: {
          projectId: project.id,
          category: "METRO",
          name: `${project.territory.locality} Metro`,
          distanceKm: 0.8,
          travelMinutes: 6,
          lat: project.lat,
          lng: project.lng,
          isSample: true,
        },
      });
    }
    if (!school) {
      await prisma.nearbyPlace.create({
        data: {
          projectId: project.id,
          category: "SCHOOL",
          name: `${project.territory.locality} School`,
          distanceKm: 1.2,
          travelMinutes: 8,
          lat: project.lat,
          lng: project.lng,
          isSample: true,
        },
      });
    }
  }

  await prisma.assistConversation.deleteMany({ where: { isSample: true } });
  await prisma.assistConversation.deleteMany({ where: { title: "3 BHK near metro, Dwarka Expressway, ≤ ₹2 Cr" } });

  const brief: AssistBrief = {
    bhk: [3],
    cities: ["Gurugram"],
    localities: ["Dwarka Expressway"],
    budgetMax: 2_00_00_000,
    mustHaves: ["metro"],
    downPaymentPct: 20,
    purpose: "self-use",
  };
  const refreshed = await prisma.project.findMany({ where: { publishState: "PUBLISHED" }, include: projectInclude });
  const homes: MatchCard[] = refreshed
    .filter((project) => /dwarka expressway/i.test(`${project.territory.zone} ${project.territory.locality}`) && project.configurations.some((config) => config.bhk === 3) && allInFor(project, [3]).allIn <= 2_00_00_000)
    .map((project) => toMatch(project, brief))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  const banks = await prisma.bank.findMany({ include: { rates: { orderBy: { effectiveFrom: "desc" }, take: 1 } } });
  const rate = banks.map((bank) => bank.rates[0]?.rateFrom).filter((rate): rate is number => typeof rate === "number").sort((a, b) => a - b)[0] ?? 8.5;
  const top = homes[0];
  const emi = top ? roundRupee(calculateEmi(top.allInPrice * 0.8, rate, 20).emi) : 0;
  const cards: AssistCard[] = [
    { kind: "brief", brief },
    { kind: "matches", homes, title: "Live matches" },
  ];
  if (top) {
    cards.push({
      kind: "emi",
      price: top.allInPrice,
      downPct: 20,
      rate,
      years: 20,
      loanAmount: Math.round(top.allInPrice * 0.8),
      emi,
      totalInterest: roundRupee(calculateEmi(top.allInPrice * 0.8, rate, 20).totalInterest),
      banks: banks.slice(0, 3).flatMap((bank) => bank.rates[0] ? [{ name: bank.name, rate: bank.rates[0].rateFrom, emi: roundRupee(calculateEmi(top.allInPrice * 0.8, bank.rates[0].rateFrom, 20).emi) }] : []),
      note: "EMI is an estimate. The bank confirms the final rate and EMI.",
    });
  }
  const conversation = await prisma.assistConversation.create({
    data: {
      userId: buyer.id,
      title: "3 BHK near metro, Dwarka Expressway, ≤ ₹2 Cr",
      brief: brief as Prisma.InputJsonValue,
      shortlist: homes as unknown as Prisma.InputJsonValue,
      steps: [
        { text: `Searched ${homes.length} live homes`, status: "done" },
        { text: `Estimated EMIs from ${banks.length} banks`, status: "done" },
      ],
      context: {},
      isSample: true,
      messages: {
        create: [
          { role: "user", content: "Looking for a 3 BHK near metro on Dwarka Expressway, Gurugram, under ₹2 Cr. 20% down.", toolCalls: { cards: [] } },
          {
            role: "assistant",
            content: homes.length
              ? `I've noted a 3 BHK near the metro on Dwarka Expressway, all-in up to ₹2 Cr, with 20% down. My take: ${homes[0].name} is the closest fit. Prices are all-in from live Truzo data.`
              : "I've noted a 3 BHK near the metro on Dwarka Expressway, all-in up to ₹2 Cr, with 20% down.",
            toolCalls: { cards } as unknown as Prisma.InputJsonValue,
          },
        ],
      },
    },
  });
  for (const home of homes) {
    await prisma.favourite.upsert({
      where: { userId_projectId: { userId: buyer.id, projectId: home.projectId } },
      create: { userId: buyer.id, projectId: home.projectId, dealId: home.dealId, savedPrice: home.allInPrice },
      update: {},
    });
  }
  await prisma.user.update({ where: { id: buyer.id }, data: { budgetMax: 2_00_00_000, city: "Gurugram" } });
  return conversation.id;
}

if (process.argv[1]?.includes("seed-assist")) {
  const prisma = new PrismaClient();
  seedAssist(prisma)
    .then(() => prisma.$disconnect())
    .catch(async (error) => {
      console.error(error);
      await prisma.$disconnect();
      process.exit(1);
    });
}

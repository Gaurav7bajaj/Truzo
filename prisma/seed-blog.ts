import { PrismaClient } from "@prisma/client";

const views: [string, number][] = [
  ["stamp-duty-delhi-noida-gurugram", 42],
  ["fixed-or-floating-home-loan-emi", 36],
  ["check-project-rera-registration", 31],
  ["dwarka-expressway-2027", 27],
  ["under-construction-vs-ready-to-move", 22],
  ["carpet-built-up-super-area", 18],
  ["price-drop-and-charges-waived", 15],
  ["first-time-buyer-checklist", 12],
  ["buying-in-india-from-abroad", 10],
  ["vastu-north-facing-apartment", 8],
  ["noida-vs-gurugram", 7],
  ["sector-150-noida", 6],
];

export async function seedBlog(prisma: PrismaClient) {
  const existing = await prisma.postView.count({ where: { isSample: true } });
  if (existing > 0) return;
  const now = Date.now();
  const rows = views.flatMap(([slug, count]) =>
    Array.from({ length: count }, (_, index) => ({
      slug,
      isSample: true,
      viewedAt: new Date(now - (index % 6) * 18 * 3600_000 - index * 60_000),
    })),
  );
  await prisma.postView.createMany({ data: rows });
}

if (process.argv[1]?.includes("seed-blog")) {
  const prisma = new PrismaClient();
  seedBlog(prisma)
    .then(() => console.log("Blog views seeded"))
    .finally(() => prisma.$disconnect());
}

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
const proj = await prisma.project.findUnique({
  where: { slug: "indusline-ip-extension" },
  include: {
    developer: true,
    territory: { include: { primaryBroker: { include: { user: true } } } },
    configurations: { include: { priceComponents: true } },
    media: true,
    amenities: true,
    nearbyPlaces: true,
    faqs: true,
    rera: true,
    giftBundles: { include: { items: true } },
    deals: true,
    collections: true,
  },
});

if (!proj) {
  console.log("missing");
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      name: proj.name,
      status: proj.status,
      priceMin: proj.priceMin,
      towers: proj.towers,
      units: proj.totalUnits,
      desc: proj.description,
      media: proj.media.length,
      mediaTypes: [...new Set(proj.media.map((item) => item.type))],
      amenities: proj.amenities.length,
      nearby: proj.nearbyPlaces.length,
      faqs: proj.faqs.length,
      gifts: proj.giftBundles.length,
      deals: proj.deals.map((deal) => ({ status: deal.status, endsAt: deal.endsAt, title: deal.title })),
      rera: proj.rera?.reraNumber,
      configs: proj.configurations.map((config) => ({
        bhk: config.bhk,
        carpet: config.carpetArea,
        super: config.superArea,
        base: config.basePrice,
        parts: config.priceComponents.length,
      })),
      expert: proj.territory.primaryBroker?.user.name,
      rating: proj.territory.primaryBroker?.rating,
      photo: proj.territory.primaryBroker?.photoUrl,
      phone: proj.territory.primaryBroker?.user.phone,
      languages: proj.territory.primaryBroker?.languages,
      locality: proj.territory.locality,
      city: proj.territory.city,
      developer: proj.developer.name,
    },
    null,
    2,
  ),
);

const ordered = await prisma.project.findMany({ orderBy: { createdAt: "asc" }, select: { slug: true } });
console.log("index", ordered.findIndex((item) => item.slug === "indusline-ip-extension"));
console.log("gift projects", await prisma.giftBundle.count());
await prisma.$disconnect();
}

void main();

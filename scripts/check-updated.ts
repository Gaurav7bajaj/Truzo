import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const project = await prisma.project.findUnique({
    where: { slug: "indusline-ip-extension" },
    select: { tagline: true, type: true, possessionLabel: true, lastUpdatedAt: true, description: true },
  });
  console.log(project);
  const media = await prisma.media.count({ where: { project: { slug: "indusline-ip-extension" } } });
  const gifts = await prisma.giftBundle.count({ where: { project: { slug: "indusline-ip-extension" } } });
  console.log({ media, gifts });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  });

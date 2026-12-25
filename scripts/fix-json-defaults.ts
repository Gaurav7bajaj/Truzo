import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(`UPDATE Developer SET citiesPresent = '[]' WHERE citiesPresent IS NULL OR citiesPresent = ''`);
  await prisma.$executeRawUnsafe(`UPDATE Territory SET highlights = '[]' WHERE highlights IS NULL OR highlights = ''`);
  console.log("Fixed empty JSON columns");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

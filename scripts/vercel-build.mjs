import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";

const configured = process.env.DATABASE_URL?.trim() ?? "";
if (!configured || configured.startsWith("file:")) {
  const file = path.join(process.cwd(), "prisma", "dev.db").replaceAll("\\", "/");
  process.env.DATABASE_URL = `file:${file}`;
}

const steps = [
  ["npx", "prisma", "db", "push"],
  ["npx", "tsx", "prisma/seed.ts"],
  ["npx", "tsx", "prisma/seed-partner-portal.ts"],
  ["npx", "next", "build"],
];

for (const [command, ...args] of steps) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
  if (args.includes("prisma/seed.ts")) {
    const file = path.join(process.cwd(), "prisma", "dev.db");
    console.log(`Seeded database bytes: ${statSync(file).size}`);
  }
}

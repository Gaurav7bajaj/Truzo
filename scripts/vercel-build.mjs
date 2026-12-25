import { spawnSync } from "node:child_process";

if (!process.env.DATABASE_URL?.trim()) {
  process.env.DATABASE_URL = "file:./dev.db";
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
}

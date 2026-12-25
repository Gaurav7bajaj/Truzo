import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

function prepareSqliteForVercel() {
  if (!process.env.VERCEL) return;
  const current = process.env.DATABASE_URL ?? "";
  if (current && !current.startsWith("file:")) return;

  const target = "/tmp/truzo.db";
  if (!existsSync(target)) {
    const source = path.join(process.cwd(), "prisma", "dev.db");
    if (!existsSync(source)) {
      throw new Error("The demo database is missing from this deployment.");
    }
    copyFileSync(source, target);
  }
  process.env.DATABASE_URL = "file:/tmp/truzo.db";
}

prepareSqliteForVercel();

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

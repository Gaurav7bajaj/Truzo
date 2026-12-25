export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (!process.env.VERCEL) return;

  const current = process.env.DATABASE_URL ?? "";
  if (current && !current.startsWith("file:")) return;

  const { copyFileSync, existsSync } = await import("node:fs");
  const path = await import("node:path");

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

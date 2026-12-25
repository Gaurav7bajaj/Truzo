import { z } from "zod";
import { postBySlug } from "@/lib/blog";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { prisma } from "@/lib/db";

const body = z.object({ slug: z.string().trim().min(1).max(160) });

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

async function buyer(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  const userId = await buyerIdFromSession();
  if (!userId) return Response.json({ error: "Sign in as a buyer." }, { status: 401 });
  return userId;
}

export async function GET(request: Request) {
  const userId = await buyer(request);
  if (userId instanceof Response) return userId;
  const rows = await prisma.savedArticle.findMany({ where: { userId }, select: { slug: true }, orderBy: { createdAt: "desc" } });
  return Response.json({ slugs: rows.map((row) => row.slug) });
}

export async function POST(request: Request) {
  const userId = await buyer(request);
  if (userId instanceof Response) return userId;
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !postBySlug(parsed.data.slug)) return Response.json({ error: "Unknown article." }, { status: 400 });
  await prisma.savedArticle.upsert({
    where: { userId_slug: { userId, slug: parsed.data.slug } },
    create: { userId, slug: parsed.data.slug },
    update: {},
  });
  return Response.json({ saved: true });
}

export async function DELETE(request: Request) {
  const userId = await buyer(request);
  if (userId instanceof Response) return userId;
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Unknown article." }, { status: 400 });
  await prisma.savedArticle.deleteMany({ where: { userId, slug: parsed.data.slug } });
  return Response.json({ saved: false });
}

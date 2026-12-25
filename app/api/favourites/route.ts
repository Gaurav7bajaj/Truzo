import { z } from "zod";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { prisma } from "@/lib/db";

const id = z.string().trim().min(1).max(128);
const project = z.object({ projectId: id });
const save = project.extend({ dealId: id.nullish(), action: z.literal("status").optional() });

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

async function readBody(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return null;
  return request.json().catch(() => null);
}

async function buyer(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  const userId = await buyerIdFromSession();
  if (!userId) return Response.json({ error: "Sign in as a buyer." }, { status: 401 });
  return userId;
}

export async function POST(request: Request) {
  const userId = await buyer(request);
  if (userId instanceof Response) return userId;
  const parsed = save.safeParse(await readBody(request));
  if (!parsed.success) return Response.json({ error: "Invalid favourite." }, { status: 400 });
  const { projectId, dealId, action } = parsed.data;
  const where = { userId_projectId: { userId, projectId } };

  // Project detail quick views can open outside the homepage's BuyerProvider.
  if (action === "status") {
    const saved = await prisma.favourite.findUnique({ where, select: { id: true } });
    return Response.json({ saved: Boolean(saved) });
  }

  const now = new Date();
  const listing = await prisma.project.findFirst({
    where: { id: projectId, publishState: "PUBLISHED" },
    select: { priceMin: true },
  });
  if (!listing) return Response.json({ error: "This listing is no longer available." }, { status: 404 });

  let savedPrice = listing.priceMin;
  let savedDealId: string | null = null;
  if (dealId) {
    const deal = await prisma.deal.findFirst({
      where: { id: dealId, projectId, status: "LIVE", startsAt: { lte: now }, endsAt: { gt: now } },
      select: { id: true, dealPrice: true },
    });
    if (!deal) return Response.json({ error: "This listing is no longer available." }, { status: 404 });
    savedPrice = deal.dealPrice;
    savedDealId = deal.id;
  }

  await prisma.favourite.upsert({
    where,
    create: { userId, projectId, dealId: savedDealId, savedPrice },
    update: { projectId }, // A retry must preserve the original price snapshot.
  });
  return Response.json({ saved: true });
}

export async function DELETE(request: Request) {
  const userId = await buyer(request);
  if (userId instanceof Response) return userId;
  const parsed = project.safeParse(await readBody(request));
  if (!parsed.success) return Response.json({ error: "Invalid project." }, { status: 400 });
  await prisma.favourite.deleteMany({ where: { userId, projectId: parsed.data.projectId } });
  return Response.json({ saved: false });
}

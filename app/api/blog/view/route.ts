import { z } from "zod";
import { postBySlug } from "@/lib/blog";
import { prisma } from "@/lib/db";

const body = z.object({ slug: z.string().trim().min(1).max(160) });

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !postBySlug(parsed.data.slug)) return Response.json({ error: "Unknown article." }, { status: 400 });
  await prisma.postView.create({ data: { slug: parsed.data.slug } });
  return Response.json({ ok: true });
}

import { z } from "zod";
import { postBySlug } from "@/lib/blog";
import { prisma } from "@/lib/db";

const body = z.object({
  slug: z.string().trim().min(1).max(160),
  helpful: z.boolean(),
});

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
      }
    } catch {
      return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
    }
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !postBySlug(parsed.data.slug)) return Response.json({ error: "Unknown article." }, { status: 400 });
  const row = await prisma.articleFeedback.upsert({
    where: { slug: parsed.data.slug },
    create: { slug: parsed.data.slug, helpful: parsed.data.helpful ? 1 : 0, unhelpful: parsed.data.helpful ? 0 : 1 },
    update: parsed.data.helpful ? { helpful: { increment: 1 } } : { unhelpful: { increment: 1 } },
  });
  return Response.json({ helpful: row.helpful, unhelpful: row.unhelpful });
}

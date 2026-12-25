import { prisma } from "@/lib/db";
import { allPosts, type BlogPost } from "@/lib/blog";

export async function mostReadThisWeek(limit = 5): Promise<BlogPost[]> {
  const since = new Date(Date.now() - 7 * 24 * 3600_000);
  const rows = await prisma.postView.groupBy({
    by: ["slug"],
    where: { viewedAt: { gte: since } },
    _count: { _all: true },
    orderBy: { _count: { slug: "desc" } },
    take: 12,
  });
  const posts = allPosts();
  const ranked = rows
    .map((row) => posts.find((post) => post.slug === row.slug))
    .filter((post): post is BlogPost => Boolean(post));
  for (const post of posts) {
    if (ranked.length >= limit) break;
    if (!ranked.some((item) => item.slug === post.slug)) ranked.push(post);
  }
  return ranked.slice(0, limit);
}

export async function savedSlugs(userId: string | null) {
  if (!userId) return [];
  const rows = await prisma.savedArticle.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: { slug: true },
  });
  return rows.map((row) => row.slug);
}

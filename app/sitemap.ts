import type { MetadataRoute } from "next";
import { blogCategories } from "@/content/categories";
import { allPosts } from "@/lib/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.AUTH_URL ?? "http://localhost:3000";
  return [
    { url: `${base}/blog`, changeFrequency: "daily", priority: 0.8 },
    ...blogCategories.map((category) => ({
      url: `${base}/blog/category/${category.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...allPosts().map((post) => ({
      url: `${base}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/collections`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/homes`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/growing`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/ready-to-move`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/luxury`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/home-loans`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/price-insights`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/design`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/login`, changeFrequency: "yearly", priority: 0.2 },
  ];
}

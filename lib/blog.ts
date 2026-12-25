import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { authorById, type Author } from "@/content/authors";
import { blogCategories, categoryBySlug, type BlogCategory } from "@/content/categories";

import type { DealFilter } from "@/lib/blog-filter";
export type { DealFilter };
export { railKey } from "@/lib/blog-filter";

export type Heading = { id: string; text: string; level: 2 | 3 };

export type BlogPost = {
  title: string;
  slug: string;
  dek: string;
  category: string;
  categoryName: string;
  tags: string[];
  author: Author;
  publishedAt: string;
  updatedAt: string;
  readMinutes: number;
  coverImage: string;
  coverAlt: string;
  featured: boolean;
  relatedCities: string[];
  relatedLocalities: string[];
  relatedDealFilter: DealFilter | null;
  body: string;
  headings: Heading[];
};

export type BlogCard = Omit<BlogPost, "body" | "headings"> & { dealCount: number | null };

const dir = path.join(process.cwd(), "content", "blog");

export function headingId(text: string) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

function plain(text: string) {
  return text.replace(/<[^>]+>/g, " ").replace(/[*_`]/g, "").trim();
}

function parseFilter(value: unknown): DealFilter | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const filter: DealFilter = {};
  if (typeof raw.type === "string" && raw.type) filter.type = raw.type;
  if (typeof raw.locality === "string" && raw.locality) filter.locality = raw.locality;
  if (typeof raw.city === "string" && raw.city) filter.city = raw.city;
  return filter.type || filter.locality || filter.city ? filter : null;
}

function dateString(value: unknown) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "");
}

function readPost(file: string): BlogPost {
  const raw = fs.readFileSync(path.join(dir, file), "utf8");
  const { data, content } = matter(raw);
  const category = categoryBySlug(String(data.category));
  if (!category) throw new Error(`Unknown category in ${file}`);
  const words = plain(content).split(/\s+/).filter(Boolean).length;
  const headings: Heading[] = [];
  const used = new Map<string, number>();
  for (const line of content.split("\n")) {
    const match = /^(#{2,3})\s+(.+)$/.exec(line.trim());
    if (!match) continue;
    const text = plain(match[2]);
    const base = headingId(text);
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    headings.push({ id: seen ? `${base}-${seen + 1}` : base, text, level: match[1].length === 2 ? 2 : 3 });
  }
  return {
    title: String(data.title),
    slug: String(data.slug),
    dek: String(data.dek),
    category: category.slug,
    categoryName: category.name,
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    author: authorById(String(data.author)),
    publishedAt: dateString(data.publishedAt),
    updatedAt: dateString(data.updatedAt ?? data.publishedAt),
    readMinutes: Math.max(1, Math.round(words / 200)),
    coverImage: String(data.coverImage),
    coverAlt: String(data.coverAlt),
    featured: Boolean(data.featured),
    relatedCities: Array.isArray(data.relatedCities) ? data.relatedCities.map(String) : [],
    relatedLocalities: Array.isArray(data.relatedLocalities) ? data.relatedLocalities.map(String) : [],
    relatedDealFilter: parseFilter(data.relatedDealFilter),
    body: content.trim(),
    headings,
  };
}

let cache: BlogPost[] | null = null;

export function allPosts(): BlogPost[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  const posts = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".mdx"))
    .map(readPost)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.title.localeCompare(b.title));
  cache = posts;
  return posts;
}

export function postBySlug(slug: string) {
  return allPosts().find((post) => post.slug === slug) ?? null;
}

export function postsInCategory(slug: string) {
  return allPosts().filter((post) => post.category === slug);
}

export function featuredPost() {
  return allPosts().find((post) => post.featured) ?? allPosts()[0];
}

export function relatedPosts(post: BlogPost, limit = 3) {
  return allPosts()
    .filter((item) => item.slug !== post.slug)
    .map((item) => {
      const shared = item.tags.filter((tag) => post.tags.includes(tag)).length;
      const score = (item.category === post.category ? 3 : 0) + shared;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score || b.item.publishedAt.localeCompare(a.item.publishedAt))
    .slice(0, limit)
    .map((entry) => entry.item);
}

export function toCard(post: BlogPost, dealCount: number | null): BlogCard {
  const { body: _body, headings: _headings, ...rest } = post;
  void _body;
  void _headings;
  return { ...rest, dealCount };
}

export function formatBlogDate(iso: string) {
  const date = new Date(`${iso}T00:00:00+05:30`);
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(date);
}

export function siteOrigin() {
  return (process.env.AUTH_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function categoryOf(post: BlogPost): BlogCategory {
  return categoryBySlug(post.category) ?? blogCategories[0];
}

export function filterKey(filter: DealFilter | null) {
  if (!filter) return "";
  return JSON.stringify(filter);
}

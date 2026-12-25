import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Cover } from "@/components/home/cover";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { formatBlogDate, postBySlug } from "@/lib/blog";
import { savedSlugs } from "@/lib/blog-live";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reading list" };

export default async function ReadingListPage() {
  const userId = await buyerIdFromSession();
  if (!userId) redirect("/login?callbackUrl=/account/reading-list");
  const slugs = await savedSlugs(userId);
  const posts = slugs.map(postBySlug).filter((post) => post !== null);

  return (
    <section>
      <h1 className="font-display text-[2rem] font-semibold text-ink">Reading list</h1>
      <p className="mt-1 text-sm text-muted">Articles you saved from The Truzo Journal.</p>
      {posts.length ? (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {posts.map((post) => (
            <li key={post.slug} className="overflow-hidden rounded-2xl border border-deal-border bg-white">
              <Link href={`/blog/${post.slug}`} className="block">
                <span className="relative block aspect-[16/10] bg-[#d9cdb2]">
                  <Cover src={post.coverImage} alt={post.coverAlt} sizes="(min-width: 768px) 40vw, 100vw" />
                </span>
                <span className="block p-4">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-gold-label">{post.categoryName}</span>
                  <span className="mt-2 block font-display text-[25px] font-semibold leading-tight text-ink">{post.title}</span>
                  <span className="mt-2 block text-sm text-muted">
                    {post.author.name} · <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time> · {post.readMinutes} min read
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-muted">
          No saved articles yet.{" "}
          <Link href="/blog" className="font-bold text-gold-label underline">
            Browse The Truzo Journal
          </Link>
          .
        </p>
      )}
    </section>
  );
}

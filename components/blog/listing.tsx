import Link from "next/link";
import { preload } from "react-dom";
import { BookmarkButton } from "@/components/blog/bookmark-button";
import { DealOfDayCard } from "@/components/blog/deal-bits";
import { ListingMast, LoadMore } from "@/components/blog/listing-controls";
import { Cover } from "@/components/home/cover";
import { blogCategories } from "@/content/categories";
import { formatBlogDate, type BlogCard } from "@/lib/blog";
import type { BlogDeal } from "@/lib/blog-deals";
import styles from "@/components/blog/blog.module.css";

export type GuideCard = {
  slug: string;
  name: string;
  city: string;
  readMinutes: number;
  coverImage: string;
  coverAlt: string;
  deals: number;
};

function splitTitle(title: string) {
  const index = title.lastIndexOf(": ");
  if (index > 0) return { lead: title.slice(0, index + 1), accent: title.slice(index + 2) };
  const words = title.split(" ");
  if (words.length < 4) return { lead: title, accent: "" };
  const cut = Math.ceil(words.length * 0.55);
  return { lead: words.slice(0, cut).join(" "), accent: words.slice(cut).join(" ") };
}

export function BlogListing({
  posts,
  featured,
  mostRead,
  dealOfDay,
  guides,
  initialCategory,
}: {
  posts: BlogCard[];
  featured: BlogCard;
  mostRead: BlogCard[];
  dealOfDay: BlogDeal | null;
  guides: GuideCard[];
  initialCategory: string | null;
}) {
  const active = blogCategories.find((item) => item.slug === initialCategory) ?? null;
  const filtered = active ? posts.filter((post) => post.category === active.slug) : posts;
  const featuredTitle = splitTitle(featured.title);
  preload(featured.slug === "stamp-duty-delhi-noida-gurugram" ? "/media/blog/featured-lcp.webp" : featured.coverImage, { as: "image", fetchPriority: "high" });
  const docs = posts.map((post) => ({ slug: post.slug, title: post.title, dek: post.dek, tags: post.tags, category: post.category }));

  return (
    <>
      <section className={styles.wrap}>
        <ListingMast docs={docs} initialCategory={initialCategory} />
      </section>

      <section className={styles.wrap}>
        <div className={styles.featuredRow}>
          <Link href={`/blog/${featured.slug}`} className={styles.featured}>
            <span className={styles.featuredCover}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featured.slug === "stamp-duty-delhi-noida-gurugram" ? "/media/blog/featured-lcp.webp" : featured.coverImage}
                alt={featured.coverAlt}
                width={800}
                height={400}
                fetchPriority="high"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <span className={styles.featuredPill}>FEATURED · {featured.categoryName.toUpperCase()}</span>
            </span>
            <span className={styles.featuredBody}>
              <span className={styles.featuredTitle} role="heading" aria-level={2}>
                {featuredTitle.lead}
                {featuredTitle.accent ? <em> {featuredTitle.accent}</em> : null}
              </span>
              <span className={styles.featuredDek}>{featured.dek}</span>
              <span className={styles.byline}>
                <span className={styles.avatar}>
                  <Cover src={featured.author.photo} alt={featured.author.name} sizes="36px" />
                </span>
                <span>
                  <strong>{featured.author.name}</strong> · {featured.author.role}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={featured.publishedAt}>{formatBlogDate(featured.publishedAt)}</time>
                <span aria-hidden="true">·</span>
                <span>{featured.readMinutes} min read</span>
              </span>
            </span>
          </Link>

          <aside className={styles.side}>
            <div className={styles.mostRead}>
              <h2>
                Most read <em>this week</em>
              </h2>
              <ol>
                {mostRead.map((post, index) => (
                  <li key={post.slug}>
                    <span className={styles.rank}>{index + 1}</span>
                    <Link href={`/blog/${post.slug}`}>
                      <span className={styles.rankTitle}>{post.title}</span>
                      <span className={styles.rankMeta}>
                        {post.categoryName} · {post.readMinutes} min read
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
            {dealOfDay ? <DealOfDayCard deal={dealOfDay} /> : null}
          </aside>
        </div>
      </section>

      <section className={styles.wrap} id="latest">
        <div className={styles.sectionHead}>
          <h2>
            Latest <em data-blog-label>{active ? active.name : "articles"}</em>
          </h2>
          <span data-blog-count>
            {filtered.length} {filtered.length === 1 ? "article" : "articles"}
          </span>
        </div>
        <div className={styles.grid}>
          {posts.map((post, index) => {
            const inCategory = !active || post.category === active.slug;
            const categoryIndex = filtered.findIndex((item) => item.slug === post.slug);
            const hidden = !inCategory || categoryIndex >= 12;
            return (
              <article key={post.slug} className={styles.card} data-blog-card={post.slug} data-category={post.category} hidden={hidden}>
                <div className={styles.cardCover}>
                  <Link href={`/blog/${post.slug}`} className={styles.cardCoverLink} tabIndex={-1} aria-hidden="true">
                    <Cover src={post.coverImage} alt={post.coverAlt} sizes="(min-width: 1100px) 420px, (min-width: 700px) 45vw, 100vw" />
                  </Link>
                  <Link href={`/blog/category/${post.category}`} className={styles.pill}>
                    {post.categoryName}
                  </Link>
                  <BookmarkButton slug={post.slug} title={post.title} className={styles.bookmark} />
                </div>
                <div className={styles.cardBody}>
                  <h3 className={styles.cardTitle}>
                    <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                  </h3>
                  <p className={styles.cardDek}>{post.dek}</p>
                  <div className={styles.cardFoot}>
                    <span>
                      {post.author.name} · {post.readMinutes} min read
                    </span>
                    {post.dealCount !== null ? (
                      <Link href={`/blog/${post.slug}#live-deals`} className={styles.dealLink}>
                        {post.dealCount} live {post.dealCount === 1 ? "deal" : "deals"} →
                      </Link>
                    ) : null}
                  </div>
                </div>
                <span hidden data-index={index} />
              </article>
            );
          })}
        </div>
        <p className={styles.empty} data-blog-empty hidden={filtered.length !== 0}>
          No guides match that search.
        </p>
        <LoadMore />
      </section>

      <section className={styles.wrap}>
        <div className={styles.locality}>
          <div className={styles.sectionHead}>
            <h2>
              Locality <em>guides</em>
            </h2>
            <Link href="/blog/category/locality-guides">All locality guides →</Link>
          </div>
          <div className={styles.guides}>
            {guides.map((guide) => (
              <Link key={guide.slug + guide.name} href={`/blog/${guide.slug}`} className={styles.guide}>
                <Cover src={guide.coverImage} alt={guide.coverAlt} sizes="(min-width: 1100px) 250px, 45vw" />
                <span className={styles.guideShade} aria-hidden="true" />
                <span className={styles.guideCopy}>
                  <span className={styles.guideName}>{guide.name}</span>
                  <span className={styles.guideMeta}>
                    {guide.city} · {guide.readMinutes} min read
                  </span>
                  <span className={styles.guideDeals}>
                    {guide.deals} live {guide.deals === 1 ? "deal" : "deals"} →
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

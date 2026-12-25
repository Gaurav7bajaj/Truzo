import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/blog/article-body";
import { Feedback, LiveDealsBox, ReadingProgress, ShareButtons, TableOfContents, ViewBeacon, ExpertCta } from "@/components/blog/article-chrome";
import { ReadingListProvider } from "@/components/blog/bookmark";
import { BookmarkButton } from "@/components/blog/bookmark-button";
import { BlogDealHost } from "@/components/blog/deal-bits";
import { RailProvider } from "@/components/blog/mdx-blocks";
import { BlogClock as DealClock } from "@/components/blog/clock";
import { Cover } from "@/components/home/cover";
import { categoryBySlug } from "@/content/categories";
import { allPosts, formatBlogDate, postBySlug, railKey, relatedPosts, siteOrigin, type DealFilter } from "@/lib/blog";
import { compactDeal, dealsForFilter, loadBlogInventory } from "@/lib/blog-deals";
import { savedSlugs } from "@/lib/blog-live";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { requestNow } from "@/lib/request-now";
import { prisma } from "@/lib/db";
import styles from "@/components/blog/blog.module.css";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return allPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = postBySlug(slug);
  if (!post) return {};
  const url = `/blog/${post.slug}`;
  const image = post.coverImage.startsWith("http") ? post.coverImage : `${siteOrigin()}${post.coverImage}`;
  return {
    title: post.title,
    description: post.dek,
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.dek,
      url,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author.name],
      images: [{ url: image, alt: post.coverAlt }],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.dek, images: [image] },
  };
}

function embeddedFilters(source: string): DealFilter[] {
  const filters: DealFilter[] = [];
  const pattern = /<DealRail\s+filter=\{\{([^}]*)\}\}\s*\/>/g;
  for (const match of source.matchAll(pattern)) {
    const filter: DealFilter = {};
    for (const part of match[1].matchAll(/(type|locality|city)\s*:\s*"([^"]+)"/g)) {
      filter[part[1] as keyof DealFilter] = part[2];
    }
    filters.push(filter);
  }
  return filters;
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = postBySlug(slug);
  if (!post) notFound();
  const category = categoryBySlug(post.category)!;
  const buyerId = await buyerIdFromSession();
  const [inventory, saved, feedback, now] = await Promise.all([
    loadBlogInventory(),
    savedSlugs(buyerId),
    prisma.articleFeedback.findUnique({ where: { slug } }),
    requestNow(),
  ]);
  const relatedDeals = dealsForFilter(inventory, post.relatedDealFilter).slice(0, 3).map(compactDeal);
  const rails: Record<string, ReturnType<typeof compactDeal>[]> = {};
  for (const filter of embeddedFilters(post.body)) {
    rails[railKey(filter)] = dealsForFilter(inventory, filter).slice(0, 6).map(compactDeal);
  }
  const related = relatedPosts(post);
  const base = siteOrigin();
  const url = `${base}/blog/${post.slug}`;
  const city = post.relatedCities[0] ?? "Delhi NCR";
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.dek,
      image: [post.coverImage.startsWith("http") ? post.coverImage : `${base}${post.coverImage}`],
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      author: { "@type": "Person", name: post.author.name },
      publisher: { "@type": "Organization", name: "Truzo" },
      mainEntityOfPage: url,
      articleSection: category.name,
      keywords: post.tags.join(", "),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Blog", item: `${base}/blog` },
        { "@type": "ListItem", position: 2, name: category.name, item: `${base}/blog/category/${category.slug}` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];

  return (
    <div className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <DealClock serverNow={now}>
        <ReadingListProvider initial={saved}>
          <BlogDealHost>
            <ReadingProgress />
            <ViewBeacon slug={post.slug} />
            <article className={styles.article}>
              <div className={styles.wrap}>
                <nav className={styles.crumbs} aria-label="Breadcrumb">
                  <Link href="/blog">Blog</Link>
                  <span aria-hidden="true">›</span>
                  <Link href={`/blog/category/${category.slug}`}>{category.name}</Link>
                  <span aria-hidden="true">›</span>
                  <span aria-current="page">{post.title}</span>
                </nav>
                <header className={styles.articleHeader}>
                  <Link href={`/blog/category/${category.slug}`} className={styles.articlePill}>
                    {category.name}
                  </Link>
                  <h1>{post.title}</h1>
                  <p className={styles.articleDek}>{post.dek}</p>
                  <div className={styles.articleMeta}>
                    <span className={styles.avatarLarge}>
                      <Cover src={post.author.photo} alt={post.author.name} sizes="48px" />
                    </span>
                    <span>
                      <strong>{post.author.name}</strong>
                      <span>{post.author.role}</span>
                    </span>
                    <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time>
                    {post.updatedAt !== post.publishedAt ? (
                      <span>
                        Updated <time dateTime={post.updatedAt}>{formatBlogDate(post.updatedAt)}</time>
                      </span>
                    ) : null}
                    <span>{post.readMinutes} min read</span>
                  </div>
                  <ShareButtons title={post.title} url={url} slug={post.slug} />
                </header>
                <figure className={styles.articleCover}>
                  <div>
                    <Cover src={post.coverImage} alt={post.coverAlt} priority sizes="(min-width: 1360px) 1300px, 100vw" />
                  </div>
                  <figcaption>{post.coverAlt}</figcaption>
                </figure>
                <div className={styles.articleLayout}>
                  <aside className={styles.articleSide}>
                    <TableOfContents headings={post.headings} />
                    <LiveDealsBox deals={relatedDeals} slug={post.slug} />
                  </aside>
                  <div className={styles.prose} id="article-body">
                    <RailProvider deals={rails}>
                      <ArticleBody source={post.body} />
                    </RailProvider>
                  </div>
                </div>
                <aside className={styles.authorBox}>
                  <span className={styles.avatarLarge}>
                    <Cover src={post.author.photo} alt={post.author.name} sizes="64px" />
                  </span>
                  <div>
                    <p className={styles.authorName}>{post.author.name}</p>
                    <p className={styles.authorRole}>{post.author.role}</p>
                    <p>{post.author.bio}</p>
                  </div>
                </aside>
                <Feedback slug={post.slug} initial={{ helpful: feedback?.helpful ?? 0, unhelpful: feedback?.unhelpful ?? 0 }} />
                <section className={styles.related}>
                  <h2>
                    Related <em>articles</em>
                  </h2>
                  <div className={styles.grid}>
                    {related.map((item) => (
                      <article key={item.slug} className={styles.card}>
                        <div className={styles.cardCover}>
                          <Link href={`/blog/${item.slug}`} className={styles.cardCoverLink} tabIndex={-1} aria-hidden="true">
                            <Cover src={item.coverImage} alt={item.coverAlt} sizes="(min-width: 1100px) 420px, 100vw" />
                          </Link>
                          <Link href={`/blog/category/${item.category}`} className={styles.pill}>
                            {item.categoryName}
                          </Link>
                          <BookmarkButton slug={item.slug} title={item.title} className={styles.bookmark} />
                        </div>
                        <div className={styles.cardBody}>
                          <h3 className={styles.cardTitle}>
                            <Link href={`/blog/${item.slug}`}>{item.title}</Link>
                          </h3>
                          <p className={styles.cardDek}>{item.dek}</p>
                          <div className={styles.cardFoot}>
                            <span>
                              {item.author.name} · {item.readMinutes} min read
                            </span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </div>
              <ExpertCta city={city} locality={post.relatedLocalities[0]} />
            </article>
          </BlogDealHost>
        </ReadingListProvider>
      </DealClock>
    </div>
  );
}

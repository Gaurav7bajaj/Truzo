import { BlogListing, type GuideCard } from "@/components/blog/listing";
import { Newsletter } from "@/components/blog/newsletter";
import { ReadingListProvider } from "@/components/blog/bookmark";
import { BlogDealHost } from "@/components/blog/deal-bits";
import { BlogClock as DealClock } from "@/components/blog/clock";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { requestNow } from "@/lib/request-now";
import { allPosts, featuredPost, siteOrigin, toCard, type BlogPost } from "@/lib/blog";
import { compactDeal, dealsForFilter, loadBlogInventory } from "@/lib/blog-deals";
import { mostReadThisWeek, savedSlugs } from "@/lib/blog-live";
import { categoryBySlug } from "@/content/categories";
import type { DealFilter } from "@/lib/blog";
import styles from "@/components/blog/blog.module.css";

const guidePicks: { slug: string; name: string; city: string; filter: DealFilter }[] = [
  { slug: "dwarka-expressway-2027", name: "Dwarka Expressway", city: "Gurugram", filter: { locality: "dwarka-expressway" } },
  { slug: "sector-150-noida", name: "Sector 150", city: "Noida", filter: { locality: "sector-150" } },
  { slug: "stamp-duty-delhi-noida-gurugram", name: "Pitampura", city: "Delhi", filter: { locality: "pitampura" } },
  { slug: "noida-vs-gurugram", name: "Kharadi", city: "Pune", filter: { locality: "kharadi" } },
  { slug: "vastu-north-facing-apartment", name: "Thanisandra", city: "Bengaluru", filter: { locality: "thanisandra" } },
];

export async function BlogListingPage({ category }: { category: string | null }) {
  const posts = allPosts();
  const buyerId = await buyerIdFromSession();
  const [inventory, mostRead, saved, now] = await Promise.all([loadBlogInventory(), mostReadThisWeek(), savedSlugs(buyerId), requestNow()]);
  const cards = posts.map((post) =>
    toCard(post, post.relatedDealFilter ? dealsForFilter(inventory, post.relatedDealFilter).length : null),
  );
  const featuredSource = featuredPost();
  const featured = cards.find((post) => post.slug === featuredSource.slug) ?? cards[0];
  const most = mostRead.map((post) => cards.find((card) => card.slug === post.slug)).filter((post): post is (typeof cards)[number] => Boolean(post));
  const day = inventory.find((deal) => deal.dealOfDay) ?? inventory[0] ?? null;
  const guides: GuideCard[] = guidePicks.flatMap((guide) => {
    const post = posts.find((item) => item.slug === guide.slug);
    if (!post) return [];
    return [{
      slug: post.slug,
      name: guide.name,
      city: guide.city,
      readMinutes: post.readMinutes,
      coverImage: post.coverImage,
      coverAlt: `${guide.name}, ${guide.city}`,
      deals: dealsForFilter(inventory, guide.filter).length,
    }];
  });
  const base = siteOrigin();
  const current = category ? categoryBySlug(category) : null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: current ? `${current.name} · The Truzo Journal` : "The Truzo Journal",
    url: current ? `${base}/blog/category/${current.slug}` : `${base}/blog`,
    description: current?.description ?? "Plain-language guides on prices, home loans, RERA and neighbourhoods.",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: (current ? posts.filter((post: BlogPost) => post.category === current.slug) : posts).map((post, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${base}/blog/${post.slug}`,
        name: post.title,
      })),
    },
  };

  return (
    <div className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <DealClock serverNow={now}>
        <ReadingListProvider initial={saved}>
          <BlogDealHost>
            <BlogListing posts={cards} featured={featured} mostRead={most} dealOfDay={day ? compactDeal(day) : null} guides={guides} initialCategory={category} />
            <Newsletter />
          </BlogDealHost>
        </ReadingListProvider>
      </DealClock>
    </div>
  );
}

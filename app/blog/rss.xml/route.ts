import { allPosts, siteOrigin } from "@/lib/blog";

export const dynamic = "force-static";

function esc(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function GET() {
  const base = siteOrigin();
  const items = allPosts()
    .map(
      (post) => `<item>
      <title>${esc(post.title)}</title>
      <link>${base}/blog/${post.slug}</link>
      <guid>${base}/blog/${post.slug}</guid>
      <description>${esc(post.dek)}</description>
      <category>${esc(post.categoryName)}</category>
      <pubDate>${new Date(`${post.publishedAt}T00:00:00+05:30`).toUTCString()}</pubDate>
    </item>`,
    )
    .join("\n    ");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>The Truzo Journal</title>
    <link>${base}/blog</link>
    <description>Plain-language guides on prices, home loans, RERA and neighbourhoods.</description>
    <language>en-IN</language>
    ${items}
  </channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}

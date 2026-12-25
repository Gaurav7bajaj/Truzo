import type { Metadata } from "next";
import { BlogListingPage } from "@/components/blog/listing-page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Truzo Journal",
  description: "Plain-language guides on prices, home loans, RERA and neighbourhoods from The Truzo Journal.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "The Truzo Journal",
    description: "Plain-language guides on prices, home loans, RERA and neighbourhoods.",
    url: "/blog",
    type: "website",
  },
};

export default function BlogPage() {
  return <BlogListingPage category={null} />;
}

import type { Metadata } from "next";
import { CollectionFilters } from "@/components/home/collection-filters";
import { Hero } from "@/components/home/hero";
import { Collections, Deals, Featured } from "@/components/home/home-market";
import { Localities, Trust } from "@/components/home/lower";
import { Showcase } from "@/components/home/showcase";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { loadHome } from "@/lib/home-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "A home, chosen with care",
  description: "New homes across Delhi NCR, chosen with one expert beside you.",
};

export default async function CollectionsPage() {
  const userId = await buyerIdFromSession();
  const data = await loadHome(userId);
  const lightning = data.deals.find((deal) => deal.lightning)?.endsAt ?? data.nextDropAt;

  return (
    <div className="bg-page">
      <Hero hero={data.hero} suggestions={data.suggestions} projects={data.projects.filter((project) => project.featured).concat(data.projects.filter((project) => !project.featured))} />
      <CollectionFilters projects={data.projects} saved={data.savedSlugs}>
        <Collections items={data.collections} />
        <Featured projects={data.projects} saved={data.savedSlugs} />
        <Showcase showcase={data.showcase} reels={data.reels} projects={data.projects} />
        <Deals deals={data.deals} nextDropAt={lightning} />
        <Localities localities={data.localities} />
        <Trust trust={data.trust} />
      </CollectionFilters>
    </div>
  );
}

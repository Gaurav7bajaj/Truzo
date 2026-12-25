import type { Metadata } from "next";
import { CatalogueGrid } from "@/components/buyer/catalogue";
import { loadCatalogue } from "@/lib/catalogue-page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Growing Projects" };

export default async function GrowingPage() {
  const data = await loadCatalogue({ collection: "GROWING" });
  return (
    <CatalogueGrid
      eyebrow="Curated collections"
      title="Growing"
      italic="projects"
      subtitle="Homes still taking shape, with a possession year you can plan around."
      projects={data.projects}
      saved={data.saved}
    />
  );
}

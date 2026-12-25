import type { Metadata } from "next";
import { CatalogueGrid } from "@/components/buyer/catalogue";
import { loadCatalogue } from "@/lib/catalogue-page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ready to Move" };

export default async function ReadyPage() {
  const data = await loadCatalogue({ collection: "READY" });
  return (
    <CatalogueGrid
      eyebrow="Curated collections"
      title="Ready to"
      italic="move"
      subtitle="Keys in hand, with the occupancy certificate on file."
      projects={data.projects}
      saved={data.saved}
    />
  );
}

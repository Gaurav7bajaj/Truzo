import type { Metadata } from "next";
import { CatalogueGrid } from "@/components/buyer/catalogue";
import { loadCatalogue } from "@/lib/catalogue-page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Luxury" };

export default async function LuxuryPage() {
  const data = await loadCatalogue({ collection: "LUXURY" });
  return (
    <CatalogueGrid
      eyebrow="Curated collections"
      title="Luxury"
      italic="residences"
      subtitle="Homes from ₹3 Cr, shown by private viewing."
      projects={data.projects}
      saved={data.saved}
    />
  );
}

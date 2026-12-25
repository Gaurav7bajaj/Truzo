import type { Metadata } from "next";
import { CatalogueGrid } from "@/components/buyer/catalogue";
import { loadCatalogue } from "@/lib/catalogue-page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Homes" };

export default async function HomesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const value = (key: string) => (typeof params[key] === "string" ? params[key] : undefined);
  const data = await loadCatalogue({
    q: value("q"),
    city: value("city"),
    type: value("type"),
    budget: value("budget"),
    locality: value("locality"),
    developer: value("developer"),
  });

  return (
    <CatalogueGrid
      eyebrow="The catalogue"
      title="Homes across"
      italic="Delhi NCR"
      subtitle="Every published project, ready to open."
      projects={data.projects}
      saved={data.saved}
    />
  );
}

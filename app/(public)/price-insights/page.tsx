import type { Metadata } from "next";
import { Insights } from "@/components/home/insights";
import { loadHome } from "@/lib/home-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Price Insights" };

export default async function PriceInsightsPage() {
  const data = await loadHome(null);
  return (
    <div className="bg-page py-10">
      <Insights cards={data.insights} />
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeRails } from "@/components/deals/home-rails";
import { UrgencyHome } from "@/components/deals/urgency-home";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { redirect } from "next/navigation";
import { loadFavouriteAlerts } from "@/lib/favourites";
import { loadHeatmap } from "@/lib/heatmap";
import { latestAssistBrief } from "@/lib/assist/store";
import { citySlug } from "@/lib/cities";
import { loadHomeDirectory } from "@/lib/home-directory";
import { loadShop, type HomeQuery } from "@/lib/home-offers";
import { requestNow } from "@/lib/request-now";
import { loadWheel } from "@/lib/wheel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Deals",
  description: "Live home offers across Delhi NCR: price drops, lightning deals, launches, and Samsung gifts.",
};

type Params = Record<string, string | string[] | undefined>;

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function HomePage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const query: HomeQuery = {
    city: one(params.city),
    zone: one(params.zone),
    locality: one(params.locality),
    category: one(params.category) ?? one(params.type),
    q: one(params.q),
    under: one(params.under),
  };
  const slug = one(params.deal);
  const offerId = one(params.offer);
  if (slug) {
    const offer = offerId ? `?offer=${encodeURIComponent(offerId)}` : "";
    redirect(`/projects/${encodeURIComponent(slug)}${offer}`);
  }
  const buyerId = await buyerIdFromSession();
  const serverNow = await requestNow();
  const brief = await latestAssistBrief(buyerId);
  if (!query.under && !query.q && !query.locality && !query.category) {
    if (brief.budgetMax) query.under = String(brief.budgetMax);
    if (!query.city && brief.cities?.[0]) query.city = citySlug(brief.cities[0]);
  }
  const [shop, wheel, heatmap, alerts, directory] = await Promise.all([
    loadShop(buyerId, query, serverNow, brief),
    loadWheel(buyerId),
    loadHeatmap("city", null),
    buyerId ? loadFavouriteAlerts(buyerId) : [],
    loadHomeDirectory(),
  ]);

  return (
    <Suspense fallback={<div className="min-h-screen bg-deal-page px-4 py-8 text-sm text-muted">Loading deals…</div>}>
      <UrgencyHome
        shop={shop}
        wheel={wheel}
        heatmap={heatmap}
        serverNow={serverNow}
        alerts={alerts}
        directory={directory}
        rails={<HomeRails shop={shop} serverNow={serverNow} />}
      />
    </Suspense>
  );
}

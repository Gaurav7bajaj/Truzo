import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DealClock } from "@/components/deals/countdown";
import { BuyerProvider, FavouriteNotifications, FavouritesGrid } from "@/components/deals/favourites";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { loadFavouriteAlerts, loadFavouriteDetails } from "@/lib/favourites";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Favourites" };

export default async function FavouritesPage() {
  const userId = await buyerIdFromSession();
  if (!userId) redirect("/login?callbackUrl=/account/favourites");
  const [{ favourites, serverNow }, alerts] = await Promise.all([
    loadFavouriteDetails(userId),
    loadFavouriteAlerts(userId),
  ]);

  return (
    <BuyerProvider signedIn initial={favourites.map((item) => item.projectId)}>
      <DealClock serverNow={serverNow}>
        <section>
          <h1 className="font-sans text-[2rem] font-bold text-ink-900">Favourites</h1>
          <p className="mt-1 text-sm text-muted">Saved deals and projects, with the latest price and time left.</p>
          <FavouriteNotifications alerts={alerts} />
          <FavouritesGrid favourites={favourites} />
        </section>
      </DealClock>
    </BuyerProvider>
  );
}

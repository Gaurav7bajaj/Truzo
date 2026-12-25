import { auth } from "@/auth";
import { LockNudgeHost } from "@/components/deals/lock-nudge-server";
import { BuyerProvider } from "@/components/deals/favourites";
import { loadFavourites } from "@/lib/favourites";
import { BuyerChrome } from "@/components/layout/buyer-chrome";
import { BuyerFooter } from "@/components/layout/buyer-footer";
import { loadBuyerChrome } from "@/lib/buyer-chrome";
import { homeForRole } from "@/lib/roles";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [session, chrome] = await Promise.all([auth(), loadBuyerChrome()]);
  const buyerId = session?.user.role === "BUYER" ? session.user.id : null;
  const favourites = await loadFavourites(buyerId);

  return (
    <BuyerChrome
      suggestions={chrome.suggestions}
      localities={chrome.localities}
      user={
        session?.user
          ? { name: session.user.name ?? "Account", avatarUrl: null, home: homeForRole(session.user.role), role: session.user.role }
          : null
      }
      footer={<BuyerFooter />}
    >
      <BuyerProvider signedIn={!!buyerId} initial={favourites.map((item) => item.projectId)}>
        {children}
      </BuyerProvider>
      <LockNudgeHost />
    </BuyerChrome>
  );
}

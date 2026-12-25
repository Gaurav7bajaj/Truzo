import { auth } from "@/auth";
import { LockNudgeHost } from "@/components/deals/lock-nudge-server";
import { BuyerChrome } from "@/components/layout/buyer-chrome";
import { BuyerFooter } from "@/components/layout/buyer-footer";
import { loadBuyerChrome } from "@/lib/buyer-chrome";
import { homeForRole } from "@/lib/roles";

export default async function AccountGroupLayout({ children }: { children: React.ReactNode }) {
  const [session, chrome] = await Promise.all([auth(), loadBuyerChrome()]);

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
      {children}
      <LockNudgeHost />
    </BuyerChrome>
  );
}

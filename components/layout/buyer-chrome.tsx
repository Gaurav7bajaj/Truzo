"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BrowseProvider } from "@/components/home/browse";
import { EnquireChrome } from "@/components/home/enquiry";
import { AssistBar, AssistWidget } from "@/components/assist/chrome";
import { AssistProvider } from "@/components/assist/provider";
import { BuyerHeader, type HeaderUser } from "@/components/layout/buyer-header";
import type { HomePayload } from "@/lib/home-data";

export function BuyerChrome({
  user,
  suggestions,
  localities,
  footer,
  children,
}: {
  user: HeaderUser | null;
  suggestions: HomePayload["suggestions"];
  localities: string[];
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const overlay = pathname === "/collections";

  return (
    <BrowseProvider>
      <AssistProvider>
        <BuyerHeader user={user} suggestions={suggestions} />
        <div className={overlay ? "flex min-h-screen flex-col pt-[72px]" : "flex min-h-screen flex-col pt-[72px]"}>
          <AssistBar />
          <div className="flex-1">{children}</div>
          {pathname === "/assist" ? null : footer}
        </div>
        <EnquireChrome localities={localities} />
        <AssistWidget />
      </AssistProvider>
    </BrowseProvider>
  );
}

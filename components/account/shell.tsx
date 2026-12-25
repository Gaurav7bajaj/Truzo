"use client";

import {
  Bookmark,
  BookOpen,
  CalendarCheck,
  HandCoins,
  Heart,
  LayoutDashboard,
  MessageSquare,
  Ticket,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/account", label: "Overview", icon: LayoutDashboard },
  { href: "/account/favourites", label: "Favourites", icon: Heart },
  { href: "/account/shortlist", label: "Shortlist", icon: Bookmark },
  { href: "/account/reading-list", label: "Reading list", icon: BookOpen },
  { href: "/account/enquiries", label: "Enquiries", icon: MessageSquare },
  { href: "/account/visits", label: "Site visits", icon: CalendarCheck },
  { href: "/account/deals", label: "Claimed deals", icon: Ticket },
  { href: "/account/loans", label: "Loans", icon: HandCoins },
  { href: "/account/profile", label: "Profile", icon: UserRound },
];

export function AccountShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="bg-ivory-50 px-3 py-6 sm:px-4">
      <div className="mx-auto grid max-w-[1400px] gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit rounded-3xl bg-white p-3 shadow-sm">
          <p className="px-3 py-2 font-display text-2xl text-pine-900">My Truzo</p>
          <nav className="mt-2 flex gap-2 overflow-x-auto lg:flex-col">
            {links.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold",
                    active ? "bg-pine-900 text-white" : "text-ink-900 hover:bg-sand-100",
                  )}
                >
                  <link.icon className="size-4" />
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0 rounded-3xl bg-white p-5 shadow-sm md:p-8">{children}</div>
      </div>
    </div>
  );
}

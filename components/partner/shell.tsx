"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";

export type PartnerShellData = {
  name: string;
  partnerCode: string;
  areas: string;
  kycStatus: string;
  kycComplete: boolean;
  leadCount: number;
  visitCount: number;
  managerName: string;
  managerPhone: string;
  managerHours: string;
  notifications: Array<{ id: string; title: string; body: string; href: string | null; read: boolean }>;
};

const NAV: Array<{
  href: string;
  label: string;
  short: string;
  count?: "leads" | "visits";
  badge?: string;
  check?: boolean;
}> = [
  { href: "/partner/dashboard", label: "Overview", short: "Home" },
  { href: "/partner/leads", label: "Leads & clients", short: "Leads", count: "leads" },
  { href: "/partner/visits", label: "Site visits", short: "Visits", count: "visits" },
  { href: "/partner/inventory", label: "Inventory & deals", short: "Deals", badge: "NEW" },
  { href: "/partner/areas", label: "Lead areas", short: "Areas" },
  { href: "/partner/profile", label: "Profile & KYC", short: "KYC", check: true },
  { href: "/partner/earnings", label: "Earnings", short: "Pay" },
];

const TITLES: Record<string, string> = {
  "/partner/dashboard": "Overview",
  "/partner/leads": "Leads & clients",
  "/partner/visits": "Site visits",
  "/partner/inventory": "Inventory & deals",
  "/partner/areas": "Lead areas",
  "/partner/profile": "Profile & KYC",
  "/partner/earnings": "Earnings",
  "/partner/settings": "Settings",
  "/partner/onboarding": "Finish your KYC",
};

function kycLabel(status: string, complete: boolean) {
  if (complete || status === "VERIFIED") return { text: "Verified", className: "bg-[#E5F2E8] text-[#2F6B3A]" };
  if (status === "IN_REVIEW") return { text: "In review", className: "bg-[#F8EFC8] text-[#8A6A12]" };
  return { text: "Action needed", className: "bg-[#F8E4DC] text-[#9A3F1E]" };
}

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function PartnerShell({ data, children }: { data: PartnerShellData; children: React.ReactNode }) {
  const pathname = usePathname();
  const [more, setMore] = useState(false);
  const [notes, setNotes] = useState(false);
  const [menu, setMenu] = useState(false);
  const pill = kycLabel(data.kycStatus, data.kycComplete);
  const title = pathname === "/partner/dashboard" ? `${greeting()}, ${data.name.split(" ")[0]}` : (TITLES[pathname] ?? "Partner");
  const unread = data.notifications.filter((item) => !item.read).length;

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#17140E]">
      <aside className="partner-sidebar fixed inset-y-0 left-0 z-30 w-[260px] flex-col bg-[#17140E] text-[#FBFAF7]" style={{ width: 260 }}>
        <div className="px-6 py-6">
          <p className="font-display text-2xl font-semibold">Truzo</p>
          <p className="mt-1 text-[11px] font-bold tracking-[0.22em] text-[#E5C766]">PARTNER</p>
        </div>
        <nav aria-label="Partner" className="flex-1 px-3">
          {NAV.map((item) => {
            const active = pathname === item.href;
            const count = item.count === "leads" ? data.leadCount : item.count === "visits" ? data.visitCount : null;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`mb-1 flex items-center justify-between rounded-xl px-3 py-2.5 text-sm ${active ? "bg-white/10 text-white" : "text-white/80 hover:bg-white/5"}`}
              >
                <span>{item.label}</span>
                <span className="text-xs text-[#E5C766]">
                  {count !== null ? `(${count})` : null}
                  {item.badge ? item.badge : null}
                  {item.check && data.kycComplete ? " ✓" : null}
                </span>
              </Link>
            );
          })}
        </nav>
        <div className="m-4 rounded-2xl bg-white/5 p-4 text-sm">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E5C766]">Your Truzo manager</p>
          <p className="mt-2 font-semibold">{data.managerName}</p>
          <p className="mt-1 text-white/75">{data.managerPhone}</p>
          <p className="text-white/75">{data.managerHours}</p>
        </div>
      </aside>

      <div className="partner-main">
        {!data.kycComplete ? (
          <div className="bg-[#F3E2A8] px-4 py-3 text-sm text-[#17140E]">
            Complete your KYC to start receiving leads{" "}
            <Link href="/partner/onboarding" className="font-bold text-[#8A6A12] underline">
              Finish now
            </Link>
          </div>
        ) : null}
        <header className="flex items-start justify-between gap-4 border-b border-[#E8E0CC] bg-[#FBFAF7] px-4 py-4 md:px-8">
          <div>
            <h1 className="font-display text-3xl font-semibold md:text-4xl">{title}</h1>
            <p className="mt-1 text-sm text-[#5C564B]">
              {data.name} · {data.partnerCode} · Lead areas: {data.areas}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${pill.className}`}>{pill.text}</span>
            <div className="relative">
              <button
                type="button"
                className="grid size-10 place-items-center rounded-full border border-[#E8E0CC] bg-white"
                aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
                onClick={() => setNotes((value) => !value)}
              >
                ⌁
              </button>
              {notes ? (
                <div className="absolute right-0 z-20 mt-2 w-72 rounded-2xl border border-[#E8E0CC] bg-white p-3 shadow-lg">
                  {data.notifications.map((item) => (
                    <Link key={item.id} href={item.href ?? "/partner/dashboard"} className="block rounded-xl px-2 py-2 hover:bg-[#F6F3EC]">
                      <span className="block text-sm font-semibold">{item.title}</span>
                      <span className="block text-xs text-[#5C564B]">{item.body}</span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="relative">
              <button
                type="button"
                className="grid size-10 place-items-center rounded-full bg-[#17140E] text-sm font-bold text-white"
                aria-label="Account menu"
                onClick={() => setMenu((value) => !value)}
              >
                {data.name.slice(0, 1)}
              </button>
              {menu ? (
                <div className="absolute right-0 z-20 mt-2 w-44 rounded-2xl border border-[#E8E0CC] bg-white p-2 shadow-lg">
                  <Link href="/partner/profile" className="block rounded-xl px-3 py-2 text-sm hover:bg-[#F6F3EC]">
                    Profile
                  </Link>
                  <Link href="/partner/settings" className="block rounded-xl px-3 py-2 text-sm hover:bg-[#F6F3EC]">
                    Settings
                  </Link>
                  <button type="button" className="block w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-[#F6F3EC]" onClick={() => signOut({ callbackUrl: "/partner/login" })}>
                    Sign out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>
        <div className="px-4 py-6 pb-28 md:px-8 lg:pb-10">{children}</div>
      </div>

      <nav aria-label="Partner mobile" className="partner-tabbar fixed inset-x-0 bottom-0 z-30 border-t border-[#E8E0CC] bg-[#17140E] text-white">
        {NAV.slice(0, 4).map((item) => (
          <Link key={item.href} href={item.href} className={`px-1 py-3 text-center text-[11px] ${pathname === item.href ? "text-[#E5C766]" : "text-white/80"}`}>
            {item.short}
          </Link>
        ))}
        <button type="button" className="px-1 py-3 text-[11px] text-white/80" onClick={() => setMore((value) => !value)}>
          More
        </button>
      </nav>
      {more ? (
        <div className="fixed inset-x-0 bottom-14 z-30 rounded-t-2xl bg-[#17140E] p-4 text-white lg:hidden">
          {NAV.slice(4).map((item) => (
            <Link key={item.href} href={item.href} className="block py-2 text-sm" onClick={() => setMore(false)}>
              {item.label}
            </Link>
          ))}
          <Link href="/partner/settings" className="block py-2 text-sm" onClick={() => setMore(false)}>
            Settings
          </Link>
        </div>
      ) : null}
    </div>
  );
}

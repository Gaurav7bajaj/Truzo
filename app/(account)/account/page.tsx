import type { Metadata } from "next";
import { CalendarCheck, HandCoins, Heart, Ticket } from "lucide-react";
import Link from "next/link";
import { WheelPrizeCountdown } from "@/components/deals/bonus-wheel";
import { DealClock } from "@/components/deals/countdown";
import { requireRole } from "@/lib/authz";
import { prisma } from "@/lib/db";
import { formatINR, formatPhone } from "@/lib/format";
import { requestNow } from "@/lib/request-now";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Truzo" };

export default async function AccountPage() {
  const user = await requireRole("BUYER");
  const now = await requestNow();
  const [shortlist, claims, visits, loans, profile, wins] = await Promise.all([
    prisma.shortlist.count({ where: { userId: user.id } }),
    prisma.dealClaim.count({ where: { buyerId: user.id } }),
    prisma.siteVisit.count({ where: { lead: { buyerId: user.id } } }),
    prisma.loanApplication.count({ where: { buyerId: user.id } }),
    prisma.user.findUnique({ where: { id: user.id } }),
    prisma.wheelWin.findMany({
      where: { userId: user.id, expiresAt: { gt: new Date(now) } },
      orderBy: { expiresAt: "asc" },
      select: { code: true, expiresAt: true, leadId: true, claimId: true, prize: { select: { label: true } } },
    }),
  ]);

  const stats = [
    { label: "Shortlisted", value: String(shortlist), href: "/account/shortlist", icon: Heart },
    { label: "Claimed deals", value: String(claims), href: "/account/deals", icon: Ticket },
    { label: "Site visits", value: String(visits), href: "/account/visits", icon: CalendarCheck },
    { label: "Loans", value: String(loans), href: "/account/loans", icon: HandCoins },
  ];

  return (
    <section>
      <h1 className="font-sans text-[2rem] font-bold text-ink-900">{user.name}</h1>
      <p className="mt-1 text-sm text-ink-500">{profile?.phone ? formatPhone(profile.phone) : user.email}</p>
      <p className="mt-2 text-sm text-ink-500">
        Budget{" "}
        {profile?.budgetMin && profile.budgetMax
          ? `${formatINR(profile.budgetMin)} – ${formatINR(profile.budgetMax)}`
          : "not set yet"}
      </p>
      {wins.length > 0 && (
        <DealClock serverNow={now}>
          <section className="mt-6 rounded-2xl border border-gold-line bg-ivory-50 p-5">
            <h2 className="font-display text-3xl font-semibold text-night">Your home bonuses</h2>
            <ul className="divide-y divide-gold-line">
              {wins.map((win) => (
                <li key={win.code} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-bold text-ink">{win.prize.label}</p>
                    <p className="mt-1 text-xs font-semibold text-gold-label">Code: {win.code}</p>
                    <p className="mt-1 text-muted">
                      {win.claimId ? (
                        <Link href="/account/deals" className="underline">Attached to your claimed deal</Link>
                      ) : win.leadId ? (
                        <Link href="/account/enquiries" className="underline">Attached to your enquiry</Link>
                      ) : (
                        "Automatically applied to your next deal claim or enquiry."
                      )}
                    </p>
                  </div>
                  <p className="font-semibold text-savings">
                    <WheelPrizeCountdown expiresAt={win.expiresAt.toISOString()} />
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </DealClock>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="rounded-2xl bg-sand-100 p-4 transition hover:-translate-y-1 hover:shadow-md">
            <stat.icon className="size-5 text-pine-700" />
            <p className="mt-3 font-display text-4xl text-pine-900">{stat.value}</p>
            <p className="text-sm text-ink-500">{stat.label}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { CountdownChips } from "@/components/deals/countdown-chips";
import { DealClock } from "@/components/deals/countdown";
import { Cover } from "@/components/home/cover";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/lib/authz";
import { prisma } from "@/lib/db";
import { formatINR } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Claimed deals" };

export default async function ClaimedDealsPage() {
  const user = await requireRole("BUYER");
  const claims = await prisma.dealClaim.findMany({
    where: { buyerId: user.id },
    include: {
      deal: {
        include: {
          project: { include: { media: { where: { type: "PHOTO" }, take: 1 }, territory: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const now = Date.now();
  return (
    <DealClock serverNow={now}>
    <section>
      <h1 className="font-sans text-[2rem] font-bold text-ink-900">Claimed deals</h1>
      {claims.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No deal claimed"
            body="Live offers sit on the homepage. A claimed code will show here with the home it belongs to."
            action={
              <Link href="/" className="inline-flex h-11 items-center rounded-xl bg-terracotta-700 px-4 text-sm font-semibold text-white">
                See deals
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {claims.map((claim) => {
            const cover = claim.deal.project.media[0];
            return (
              <article key={claim.id} className="overflow-hidden rounded-2xl ring-1 ring-sand-100">
                <div className="relative h-36">
                  <Cover src={cover?.url ?? claim.deal.bannerUrl ?? "/media/fallback-home.svg"} alt={claim.deal.project.name} sizes="400px" />
                </div>
                <div className="p-4">
                  <h2 className="font-display text-2xl text-pine-900">{claim.deal.project.name}</h2>
                  <p className="text-sm text-ink-500">
                    {claim.deal.project.territory.locality}, {claim.deal.project.territory.city}
                  </p>
                  <p className="mt-2 text-sm text-ink-500 line-through">{formatINR(claim.deal.referencePrice)}</p>
                  <p className="font-display text-2xl text-pine-900">{formatINR(claim.deal.dealPrice)}</p>
                  <p className="mt-2 text-sm font-semibold text-pine-900">Code {claim.code}</p>
                  <p className="text-xs text-ink-500">Valid till {claim.expiresAt.toLocaleDateString("en-IN")}</p>
                  {claim.lockedUntil ? (
                    <p className="mt-1 text-xs font-semibold text-ink">
                      Price locked until {claim.lockedUntil.toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit" })}
                    </p>
                  ) : null}
                  <div className="mt-2">
                    <CountdownChips iso={(claim.lockedUntil ?? claim.deal.endsAt).toISOString()} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
    </DealClock>
  );
}

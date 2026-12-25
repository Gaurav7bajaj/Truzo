"use client";

import { Flame } from "lucide-react";
import Link from "next/link";
import { Cover } from "@/components/home/cover";
import { CountdownChips } from "@/components/deals/countdown-chips";
import { remainingMs, useNow } from "@/components/deals/countdown";
import { cardMeta, dealAriaLabel, savingsTag, typeTag } from "@/lib/deal-display";
import type { DealListing } from "@/lib/deal-board";
import { formatDealPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export function dealHref(slug: string): string {
  return `/projects/${slug}`;
}

export function DealCard({
  deal,
  href,
  claimed = false,
  highlight = false,
}: {
  deal: DealListing;
  href: string;
  claimed?: boolean;
  highlight?: boolean;
}) {
  const left = remainingMs(deal.endsAt, useNow());
  const ended = left <= 0;
  const urgent = left > 0 && left < 3_600_000;
  const meta = cardMeta(deal, "");
  const showOld = deal.referencePrice > deal.dealPrice;
  const offered = deal.unitsOffered;
  const claimedPct = offered ? Math.min(100, Math.round((deal.unitsClaimed / offered) * 100)) : 0;
  const almostGone = offered !== null && claimedPct >= 80;

  return (
    <Link
      href={href}
      prefetch={false}
      scroll={false}
      aria-label={dealAriaLabel(deal)}
      className={cn(
        "group block rounded-[12px] border border-deal-card bg-white p-2 transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgba(23,20,14,.35)]",
        urgent && "border-t-2 border-t-savings",
        ended && "opacity-60 grayscale",
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
        <Cover src={deal.imageUrl} alt="" sizes="(min-width: 1280px) 16vw, (min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw" />
        <span className="absolute left-1.5 top-1.5 rounded bg-savings px-1.5 py-0.5 text-[11px] font-extrabold leading-4 text-white">
          {savingsTag(deal)}
        </span>
        {deal.hot ? (
          <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-0.5 rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.04em] text-savings">
            <Flame className="size-3" aria-hidden />
            Hot
          </span>
        ) : (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.04em] text-[#5A4718]">
            {typeTag(deal)}
          </span>
        )}
      </div>
      <p className="mt-2 truncate text-[14px] font-bold leading-5 text-ink">{deal.projectName}</p>
      <p className="truncate text-[12px] leading-4 text-muted-2">
        {deal.locality}, {deal.city}
      </p>
      <p className="mt-1 flex items-baseline gap-1.5">
        <span className="text-[16px] font-extrabold leading-5 text-ink">{formatDealPrice(deal.dealPrice)}</span>
        {showOld ? <span className="text-[12px] leading-4 text-muted-2 line-through">{formatDealPrice(deal.referencePrice)}</span> : null}
      </p>
      {claimed && offered ? (
        <div className="mt-1.5">
          <div className="h-1.5 overflow-hidden rounded-full bg-deal-card">
            <div className="h-full bg-savings" style={{ width: `${claimedPct}%` }} />
          </div>
          <p className="mt-0.5 text-[11px] font-bold text-savings">
            {almostGone ? `Almost gone · ${deal.unitsClaimed} of ${offered}` : `${deal.unitsClaimed} of ${offered} claimed`}
          </p>
        </div>
      ) : null}
      {ended ? (
        <p className="mt-1 text-[11px] font-bold text-muted-2">Deal ended</p>
      ) : (
        <div className="mt-1">
          <CountdownChips iso={deal.endsAt} highlight={highlight} />
        </div>
      )}
      {!claimed && deal.type !== "LIGHTNING" && meta.text ? (
        <p className={cn("mt-0.5 truncate text-[11px] font-bold leading-4", meta.urgent ? "text-savings" : "text-muted-2")}>{meta.text}</p>
      ) : null}
    </Link>
  );
}

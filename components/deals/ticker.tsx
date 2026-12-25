"use client";

import { formatDealSavings } from "@/lib/format";

export type TickerItem = {
  id: string;
  locality: string;
  project: string;
  saving: number;
  createdAt: string;
};

function ago(iso: string, now: number) {
  const minutes = Math.max(1, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
}

export function UrgencyTicker({
  endingSoon,
  promoLabel,
  items,
  now,
}: {
  endingSoon: number;
  promoLabel: string;
  items: TickerItem[];
  now: number;
}) {
  const line = items
    .map((item) => `A buyer in ${item.locality} claimed ${formatDealSavings(item.saving)} on ${item.project} · ${ago(item.createdAt, now)}`)
    .join("   ·   ");

  return (
    <div className="flex h-10 items-center gap-4 bg-night px-4 text-[13px] text-[#F1E4BC] md:px-8">
      <p className="flex shrink-0 items-center gap-2 font-bold">
        <span className="size-2 rounded-full bg-savings motion-safe:animate-pulse" aria-hidden />
        <span>
          {endingSoon} deals end in the next 3 hours
        </span>
      </p>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        {line ? (
          <p className="ticker-track whitespace-nowrap">
            <span className="pr-6">{line}</span>
            <span aria-hidden className="pr-6 motion-reduce:hidden">{line}</span>
          </p>
        ) : (
          <p className="truncate text-[#F1E4BC]/70">Recent claims will appear here.</p>
        )}
      </div>
      {promoLabel && <p className="hidden shrink-0 sm:block">
        Price-lock window closes <span className="font-extrabold text-gold-on-dark">{promoLabel}</span>
      </p>}
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import { BlogCountdown as Countdown } from "@/components/blog/clock";
import { Cover } from "@/components/home/cover";
import type { BlogDeal } from "@/lib/blog-deals";
import { formatDealPrice } from "@/lib/format";
import styles from "@/components/blog/blog.module.css";

export function BlogDealHost({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function DealOfDayCard({ deal }: { deal: BlogDeal }) {
  return (
    <a
      href={`/projects/${encodeURIComponent(deal.slug)}?offer=${encodeURIComponent(deal.id)}`}
      className={styles.dealOfDay}
    >
      <span className={styles.dealOfDayKicker}>DEAL OF THE DAY</span>
      <span className={styles.dealOfDayTitle}>
        {deal.projectName}
        {deal.savings > 0 ? (
          <>
            {" · "}
            <em>save {formatDealPrice(deal.savings)}</em>
          </>
        ) : null}
      </span>
      <span className={styles.dealOfDayPrice}>
        {formatDealPrice(deal.dealPrice)}{" "}
        {deal.referencePrice > deal.dealPrice ? <s>{formatDealPrice(deal.referencePrice)}</s> : null}
        {deal.unitsLeft !== null ? ` · ${deal.unitsLeft} ${deal.unitsLeft === 1 ? "unit" : "units"} left` : null}
      </span>
      <span className={styles.dealOfDayClock}>
        Ends in <Countdown iso={deal.endsAt} />
      </span>
    </a>
  );
}

export function CompactDeal({ deal }: { deal: BlogDeal }) {
  return (
    <a
      href={`/projects/${encodeURIComponent(deal.slug)}?offer=${encodeURIComponent(deal.id)}`}
      className={styles.compactDeal}
    >
      <span className={styles.compactDealImage}>
        <Cover src={deal.imageUrl} alt={deal.imageAlt} sizes="96px" />
      </span>
      <span className={styles.compactDealBody}>
        <span className={styles.compactDealName}>{deal.projectName}</span>
        <span className={styles.compactDealMeta}>
          {deal.locality}, {deal.city}
        </span>
        <span className={styles.compactDealPrice}>
          {formatDealPrice(deal.dealPrice)}{" "}
          {deal.referencePrice > deal.dealPrice ? <s>{formatDealPrice(deal.referencePrice)}</s> : null}
        </span>
        <span className={styles.compactDealClock}>
          Ends in <Countdown iso={deal.endsAt} />
        </span>
      </span>
    </a>
  );
}

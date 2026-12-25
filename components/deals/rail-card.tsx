"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { formatCountdown, useNow } from "@/components/deals/countdown";
import { FavouriteButton } from "@/components/deals/favourites";
import { Cover } from "@/components/home/cover";
import { formatDealPrice, formatDealSavings } from "@/lib/format";
import type { Offer } from "@/lib/home-offers";
import { DAY } from "@/lib/offer-rules";
import styles from "./urgency-home.module.css";

function percentLabel(percent: number) {
  const rounded = Math.round(percent);
  return Math.abs(percent - rounded) < 0.05 ? `${rounded}%` : `${percent.toFixed(1)}%`;
}

function giftSummary(items: string[]) {
  return items.slice(0, 3).join(" + ");
}

function clock(ms: number) {
  if (ms >= DAY) {
    const days = Math.floor(ms / DAY);
    return `${days}d ${formatCountdown(ms % DAY)}`;
  }
  return formatCountdown(ms);
}

function ago(at: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - at) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

function Timer({ end, prefix = "" }: { end: number; prefix?: string }) {
  const now = useNow();
  return (
    <time className={styles.num} dateTime={new Date(end).toISOString()}>
      {prefix}
      {clock(end - now)}
    </time>
  );
}

function Ago({ at }: { at: number }) {
  const now = useNow();
  return <>{ago(at, now)}</>;
}

export function RailCard({
  offer,
  color,
  flag,
  kind = "all",
}: {
  offer: Offer;
  color: string;
  flag: string;
  kind?: string;
}) {
  const router = useRouter();
  const href = `/projects/${offer.slug}?offer=${encodeURIComponent(offer.id)}`;
  const metaColor = kind === "gifts" ? "#8A6A12" : kind === "unseen" ? "#2F6B3A" : "#9A3F1E";
  let meta: ReactNode = <Timer end={offer.end} prefix="Ends in " />;
  if (kind === "unseen") {
    meta = (
      <>
        Added <Ago at={offer.created} />
      </>
    );
  } else if (kind === "gifts") {
    meta = giftSummary(offer.gifts);
  } else if (offer.left !== null && offer.left <= 3) {
    meta = `${offer.left} ${offer.left === 1 ? "unit" : "units"} left`;
  }
  const save =
    kind === "gifts" && offer.giftValue > 0
      ? `+${formatDealPrice(offer.giftValue)} gifts`
      : kind === "drops" && offer.percent > 0
        ? `–${percentLabel(offer.percent)}`
        : offer.saving > 0
          ? formatDealSavings(offer.saving)
          : "Live";

  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    router.push(href);
  }

  return (
    <article className={styles.railCard}>
      <a className={styles.open} href={href} onClick={open} aria-label={`Open ${offer.name}`} />
      <div className={styles.photo}>
        <Cover src={offer.image} alt="" sizes="(min-width: 1280px) 260px, (min-width: 768px) 45vw, 90vw" />
        <span className={`${styles.railSave} ${styles.num}`} style={{ background: color }}>
          {save}
        </span>
        <FavouriteButton projectId={offer.projectId} dealId={offer.id} name={offer.name} className={styles.heart} />
        <span className={styles.flag}>{flag}</span>
      </div>
      <span className={`${styles.railName} ${styles.clip}`}>{offer.name}</span>
      <span className={`${styles.railLoc} ${styles.clip}`}>
        {offer.locality}, {offer.city}
      </span>
      <span className={`${styles.railPrice} ${styles.num}`}>
        {formatDealPrice(offer.price)} {offer.reference > offer.price ? <s>{formatDealPrice(offer.reference)}</s> : null}
      </span>
      <span className={`${styles.railMeta} ${styles.clip} ${styles.num}`} style={{ color: metaColor }}>
        {meta}
      </span>
    </article>
  );
}

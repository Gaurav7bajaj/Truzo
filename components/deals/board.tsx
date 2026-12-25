"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Cover } from "@/components/home/cover";
import { DealCard, dealHref } from "@/components/deals/card";
import { CountdownChips } from "@/components/deals/countdown-chips";
import { DealClock, remainingMs } from "@/components/deals/countdown";
import { HeatmapExplorer } from "@/components/deals/heatmap";
import { DealQuickView, localDealsSnapshot, parseLocalDeals, subscribeLocalDeals } from "@/components/deals/quick-view";
import { UrgencyTicker, type TickerItem } from "@/components/deals/ticker";
import { citySlug, parseCityParam, type CityFilter } from "@/lib/cities";
import type { DealListing } from "@/lib/deal-board";
import type { HeatTile } from "@/lib/heatmap";
import { budgetBand, savingsTag } from "@/lib/deal-display";
import { dealTypes, type DealTypeName } from "@/lib/deals";
import { formatDealPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const TYPE_CHIPS: { id: DealTypeName | "ALL"; label: string }[] = [
  { id: "ALL", label: "All offers" },
  { id: "PRICE_DROP", label: "Price drop" },
  { id: "LIGHTNING", label: "Lightning" },
  { id: "EARLY_BIRD", label: "Early bird" },
  { id: "CHARGES_WAIVED", label: "Charges waived" },
  { id: "STAMP_DUTY_COVERED", label: "Stamp duty" },
  { id: "GIFT_BUNDLE", label: "Gift bundle" },
  { id: "BANK_OFFER", label: "Bank offer" },
  { id: "FESTIVE", label: "Festive" },
];

function parseCity(value: string | null): CityFilter {
  return parseCityParam(value);
}

function parseType(value: string | null): DealTypeName | "ALL" {
  return dealTypes.includes(value as DealTypeName) ? (value as DealTypeName) : "ALL";
}

export function DealsBoard({
  deals,
  signedIn,
  budgetMax,
  recentSlugs = [],
  claimedSlugs = [],
  serverNow,
  urgency,
  heatmap,
}: {
  deals: DealListing[];
  signedIn: boolean;
  budgetMax: number | null;
  recentSlugs?: string[];
  claimedSlugs?: string[];
  serverNow: number;
  urgency: { endingSoon: number; promoLabel: string; ticker: TickerItem[] };
  heatmap: HeatTile[];
}) {
  return (
    <DealClock serverNow={serverNow}>
      <UrgencyTicker endingSoon={urgency.endingSoon} promoLabel={urgency.promoLabel} items={urgency.ticker} now={serverNow} />
      <DealsBoardInner
        serverNow={serverNow}
        deals={deals}
        signedIn={signedIn}
        budgetMax={budgetMax}
        recentSlugs={recentSlugs}
        claimedSlugs={claimedSlugs}
        heatmap={heatmap}
      />
    </DealClock>
  );
}

function DealsBoardInner({
  serverNow,
  deals,
  signedIn,
  budgetMax,
  recentSlugs = [],
  claimedSlugs = [],
  heatmap,
}: {
  serverNow: number;
  deals: DealListing[];
  signedIn: boolean;
  budgetMax: number | null;
  recentSlugs?: string[];
  claimedSlugs?: string[];
  heatmap: HeatTile[];
}) {
  const searchParams = useSearchParams();
  const [now, setNow] = useState(serverNow);
  // Only refilter the catalogue when a deal enters or leaves a time window.
  useEffect(() => {
    const current = Date.now();
    let next = current + 60_000;
    for (const deal of deals) {
      const end = Date.parse(deal.endsAt);
      for (const boundary of [end, end - 6 * 3600_000]) {
        if (boundary > now) next = Math.min(next, boundary);
      }
    }
    const update = () => setNow(Date.now());
    const timer = window.setTimeout(update, Math.max(0, next - current));
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [deals, now]);
  const city = parseCity(searchParams.get("city"));
  const zone = searchParams.get("zone");
  const locality = searchParams.get("locality");
  const type = parseType(searchParams.get("type"));
  const under = searchParams.get("under");
  const openSlug = searchParams.get("deal");
  const localRecent = parseLocalDeals(useSyncExternalStore(subscribeLocalDeals, localDealsSnapshot, () => "[]"));

  const live = useMemo(() => deals.filter((deal) => remainingMs(deal.endsAt, now) > 0), [deals, now]);
  const cityDeals = useMemo(() => live.filter((deal) => city === "ALL" || deal.city === city), [live, city]);
  const placeDeals = useMemo(() => {
    return cityDeals.filter((deal) => {
      if (zone && deal.zoneSlug !== zone) return false;
      if (locality && deal.localitySlug !== locality) return false;
      return true;
    });
  }, [cityDeals, zone, locality]);
  const filtered = useMemo(() => {
    return placeDeals.filter((deal) => {
      if (type !== "ALL" && deal.type !== type) return false;
      if (under && deal.dealPrice > Number(under)) return false;
      return true;
    });
  }, [placeDeals, type, under]);

  const lightning = placeDeals.filter((deal) => deal.type === "LIGHTNING").sort((a, b) => a.endsAt.localeCompare(b.endsAt));
  const lightningEnd = lightning[0]?.endsAt ?? null;
  const dealOfDay = placeDeals.find((deal) => deal.dealOfDay) ?? placeDeals[0] ?? null;
  const band = budgetBand(budgetMax);
  const budgetDeals = placeDeals.filter((deal) => deal.dealPrice <= band.max).slice(0, 4);
  const endingSoon = filtered
    .filter((deal) => remainingMs(deal.endsAt, now) > 0 && remainingMs(deal.endsAt, now) <= 6 * 3600_000)
    .sort((a, b) => a.endsAt.localeCompare(b.endsAt));
  const localityDeals = locality ? placeDeals : [];
  const placeLabel = locality
    ? live.find((deal) => deal.localitySlug === locality)?.locality ?? locality
    : zone
      ? live.find((deal) => deal.zoneSlug === zone)?.zone ?? zone
      : city === "ALL"
        ? null
        : city;
  const openDeal = live.find((deal) => deal.slug === openSlug) ?? null;

  useEffect(() => {
    if (!locality) return;
    document.getElementById("locations")?.scrollIntoView({ behavior: "instant", block: "start" });
  }, [locality]);

  const recent = useMemo(() => {
    const unclaimed = localRecent.filter((slug) => !claimedSlugs.includes(slug));
    const order = [...unclaimed, ...localRecent, ...recentSlugs];
    const seen = new Set<string>();
    return order
      .filter((slug) => {
        if (seen.has(slug)) return false;
        seen.add(slug);
        return true;
      })
      .map((slug) => filtered.find((deal) => deal.slug === slug))
      .filter((deal): deal is DealListing => Boolean(deal));
  }, [filtered, localRecent, recentSlugs, claimedSlugs]);

  const setParams = useCallback(
    (mutate: (params: URLSearchParams) => void, mode: "push" | "replace" = "replace") => {
      const next = new URLSearchParams(window.location.search);
      mutate(next);
      const query = next.toString();
      const href = window.location.pathname + (query ? `?${query}` : "");
      if (href === window.location.pathname + window.location.search) return;
      if (mode === "push") window.history.pushState(null, "", href);
      else window.history.replaceState(null, "", href);
    },
    [],
  );

  const closeDeal = useCallback(() => {
    setParams((params) => params.delete("deal"), "replace");
  }, [setParams]);

  function hrefFor(slug: string) {
    return dealHref(slug);
  }

  const lightningRail = filtered.filter((deal) => deal.type === "LIGHTNING").sort((a, b) => a.endsAt.localeCompare(b.endsAt));
  const savingsRail = [...filtered].sort((a, b) => b.savings - a.savings);
  const giftsRail = filtered.filter((deal) => deal.type === "GIFT_BUNDLE" || deal.type === "BANK_OFFER" || deal.giftValue > 0);
  const gifts = placeDeals.filter((deal) => deal.giftValue > 0);
  const giftProjects = new Set(gifts.map((deal) => deal.projectId)).size;
  const banks = placeDeals.filter((deal) => deal.type === "BANK_OFFER");
  const maxGift = Math.max(0, ...gifts.map((deal) => deal.giftValue));

  const navigatePlace = useCallback(
    (next: { city?: string | null; zone?: string | null; locality?: string | null }, mode: "push" | "replace" = "push") => {
      try {
        if (next.city) localStorage.setItem("truzo.city", next.city);
        else localStorage.removeItem("truzo.city");
      } catch { /* Storage is optional. */ }
      setParams((params) => {
        params.delete("type");
        params.delete("under");
        if (!next.city) {
          params.delete("city");
          params.delete("zone");
          params.delete("locality");
          return;
        }
        params.set("city", next.city);
        if (next.zone) params.set("zone", next.zone);
        else params.delete("zone");
        if (next.locality) params.set("locality", next.locality);
        else params.delete("locality");
      }, mode);
    },
    [setParams],
  );

  return (
    <div className="bg-deal-page px-4 pb-8 pt-4 md:px-8">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-[14px]">
        <div className="flex min-h-[60px] flex-wrap items-end justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="font-display text-[32px] font-semibold leading-none text-ink md:text-[40px]">
              Deals <em className="italic text-gold-text">for you</em>
            </h1>
            <p className="w-full text-[13px] text-muted-2 sm:w-auto">
              {placeDeals.length} live offers{placeLabel ? ` in ${placeLabel}` : ""}
              {lightningEnd ? (
                <>
                  {" "}
                  · lightning deals end in <CountdownChips iso={lightningEnd} />
                </>
              ) : null}
            </p>
          </div>
          <label className="flex items-center gap-2 text-[13px] font-semibold text-muted">
            City
            <select
              value={city}
              onChange={(event) => navigatePlace({ city: event.target.value === "ALL" ? null : citySlug(event.target.value) })}
              className="h-9 rounded-full border border-hairline-2 bg-white px-3 text-[13px] font-semibold text-ink"
            >
              <option value="ALL">All cities</option>
              {heatmap.map((item) => (
                <option key={item.slug} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Deal type">
          {TYPE_CHIPS.map((chip) => {
            const active = type === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  setParams((params) => {
                    if (chip.id === "ALL") params.delete("type");
                    else params.set("type", chip.id);
                    params.delete("under");
                  })
                }
                className={cn(
                  "h-9 shrink-0 rounded-full px-3.5 text-[13px] font-semibold",
                  active ? "bg-night text-white" : "border border-hairline-2 bg-white text-ink",
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <section className="grid grid-cols-1 gap-[14px] md:grid-cols-2 xl:grid-cols-4 xl:grid-rows-1" aria-label="Featured deals">
          {dealOfDay ? (
            <Link
              href={hrefFor(dealOfDay.slug)}
              scroll={false}
              prefetch={false}
              className="flex min-h-[280px] flex-col rounded-2xl bg-night p-4 text-white xl:min-h-[400px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-extrabold uppercase tracking-[0.1em]">
                <span className="text-gold-on-dark">Deal of the day</span>
                <span>
                  Ends <CountdownChips iso={dealOfDay.endsAt} />
                </span>
              </div>
              <div className="relative mt-3 min-h-[160px] flex-1 overflow-hidden rounded-xl">
                <Cover src={dealOfDay.imageUrl} alt="" preload sizes="(min-width: 1280px) 25vw, (min-width: 768px) 50vw, calc(100vw - 64px)" />
                <span className="absolute left-2 top-2 rounded bg-savings px-1.5 py-0.5 text-[11px] font-extrabold">{savingsTag(dealOfDay)}</span>
              </div>
              <p className="mt-3 font-display text-[26px] font-semibold leading-7">{dealOfDay.projectName}</p>
              <p className="text-[13px] text-white/70">
                {dealOfDay.locality}, {dealOfDay.city}
              </p>
              <p className="mt-1 text-[15px] font-bold text-gold-on-dark">
                {formatDealPrice(dealOfDay.dealPrice)}{" "}
                {dealOfDay.referencePrice > dealOfDay.dealPrice ? (
                  <span className="text-[13px] font-medium text-white/75 line-through">{formatDealPrice(dealOfDay.referencePrice)}</span>
                ) : null}
              </p>
            </Link>
          ) : null}

          <BentoGrid
            title="Lightning deals"
            aside={lightningEnd ? <CountdownChips iso={lightningEnd} /> : `${lightning.length} deals`}
            deals={lightning.slice(0, 4)}
            hrefFor={hrefFor}
            tag="savings"
            footerLabel="See all lightning deals →"
            onFooter={() => setParams((params) => params.set("type", "LIGHTNING"))}
          />

          <BentoGrid
            title={band.label}
            aside={`${budgetDeals.length} deals`}
            deals={budgetDeals}
            hrefFor={hrefFor}
            tag="price"
            footerLabel={band.link}
            onFooter={() =>
              setParams((params) => {
                params.set("under", String(band.max));
                params.delete("type");
              })
            }
          />

          <div className="grid min-h-[280px] gap-[14px] xl:min-h-[400px]">
            <button
              type="button"
              onClick={() => setParams((params) => params.set("type", "GIFT_BUNDLE"))}
              className="rounded-2xl bg-gradient-to-br from-[#F5E6B4] to-[#E3C97E] p-5 text-left"
            >
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#5A4718]">Gift bonanza</p>
              <p className="mt-3 font-display text-[28px] font-semibold leading-8 text-ink">
                {maxGift ? <>Gifts up to <em className="italic">{formatDealPrice(maxGift)}</em></> : "Gift bundles"}
              </p>
              <p className="mt-2 text-[13px] text-ink">{giftProjects} {giftProjects === 1 ? "project" : "projects"} with gifts →</p>
            </button>
            <button
              type="button"
              onClick={() => setParams((params) => params.set("type", "BANK_OFFER"))}
              className="rounded-2xl border border-hairline-2 bg-white p-5 text-left"
            >
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-gold-label">Bank offers</p>
              <p className="mt-3 font-display text-[26px] font-semibold leading-8 text-ink">{banks[0]?.title ?? "Home loan offers"}</p>
              <p className="mt-2 text-[13px] text-muted">{banks.length} live bank {banks.length === 1 ? "offer" : "offers"} →</p>
            </button>
          </div>
        </section>

        {lightningRail.length > 0 ? (
          <DealRail id="lightning" title="Lightning deals" note="Ending soonest first" deals={lightningRail} hrefFor={hrefFor} claimed />
        ) : null}

        <HeatmapExplorer
          initial={heatmap}
          city={city === "ALL" ? null : citySlug(city)}
          zone={zone}
          locality={locality}
          localityName={locality ? placeLabel : null}
          cityName={city === "ALL" ? null : city}
          zoneName={zone ? (live.find((deal) => deal.zoneSlug === zone)?.zone ?? zone) : null}
          onNavigate={navigatePlace}
        />

        {locality ? (
          <section id="locality-deals" className="rounded-2xl bg-white p-4">
            <h2 className="text-[20px] font-extrabold text-ink">
              Deals in {placeLabel ?? locality}
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {localityDeals.map((deal) => (
                <DealCard key={deal.id} deal={deal} href={hrefFor(deal.slug)} />
              ))}
            </div>
          </section>
        ) : null}

        {endingSoon.length > 0 ? (
          <DealRail
            id="ending"
            title="Ending in the next 6 hours"
            note={endingSoon[0] ? "soonest first" : ""}
            aside={endingSoon[0] ? <CountdownChips iso={endingSoon[0].endsAt} highlight className="[&>span]:text-sm" /> : null}
            deals={endingSoon} hrefFor={hrefFor} claimed
          />
        ) : null}

        {savingsRail.length > 0 ? (
          <DealRail id="savings" title="Biggest savings this week" note="Highest savings first" deals={savingsRail} hrefFor={hrefFor} />
        ) : null}

        {giftsRail.length > 0 ? (
          <DealRail id="gifts" title="Gifts & bank offers" note={maxGift ? `Up to ${formatDealPrice(maxGift)} in gifts` : ""} deals={giftsRail} hrefFor={hrefFor} />
        ) : null}

        {recent.length > 0 ? (
          <DealRail id="recent" title="Recently viewed" note="From your last visits" deals={recent} hrefFor={hrefFor} />
        ) : null}

        <section className="rounded-2xl bg-white p-4">
          <h2 className="text-[20px] font-extrabold text-ink">Browse by collection</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/growing" className="rounded-full border border-hairline-2 px-3 py-1.5 text-[13px] font-semibold">
              Growing Projects
            </Link>
            <Link href="/ready-to-move" className="rounded-full border border-hairline-2 px-3 py-1.5 text-[13px] font-semibold">
              Ready to Move
            </Link>
            <Link href="/luxury" className="rounded-full border border-hairline-2 px-3 py-1.5 text-[13px] font-semibold">
              Luxury
            </Link>
          </div>
        </section>
        <section className="rounded-2xl bg-white p-4">
          <h2 className="text-[20px] font-extrabold text-ink">How it works</h2>
          <ol className="mt-3 grid gap-2 text-[13px] text-muted md:grid-cols-3">
            <li>1. Pick a live offer and check the price.</li>
            <li>2. Lock the price or claim it with OTP.</li>
            <li>3. Your expert follows up from My Truzo.</li>
          </ol>
        </section>

        {filtered.length === 0 ? (
          <p className="rounded-2xl bg-white px-4 py-8 text-sm text-muted">No open offers match this city and type. Try another filter.</p>
        ) : null}

        <p className="text-[12px] text-muted-2">Test offers for demo. Prices are illustrations, not bookings.</p>
      </div>

      {openDeal ? <DealQuickView deal={openDeal} signedIn={signedIn} onClose={closeDeal} /> : null}
    </div>
  );
}

function BentoGrid({
  title,
  aside,
  deals,
  hrefFor,
  tag,
  footerLabel,
  onFooter,
}: {
  title: string;
  aside: ReactNode;
  deals: DealListing[];
  hrefFor: (slug: string) => string;
  tag: "savings" | "price";
  footerLabel: string;
  onFooter: () => void;
}) {
  return (
    <div className="flex min-h-[280px] flex-col rounded-2xl bg-white p-4 xl:min-h-[400px]">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[18px] font-extrabold text-ink">{title}</h2>
        <p className="text-[12px] font-semibold text-muted-2">{aside}</p>
      </div>
      {deals.length === 0 ? <p className="mt-6 text-sm text-muted-2">No matching offers in this city.</p> : null}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 md:grid md:grid-cols-2 md:overflow-visible">
        {deals.map((deal) => (
          <Link key={deal.id} href={hrefFor(deal.slug)} scroll={false} prefetch={false} className="min-w-[42%] md:min-w-0">
            <span className="relative block aspect-[4/3] overflow-hidden rounded-lg">
              <Cover src={deal.imageUrl} alt="" sizes="160px" />
              <span className="absolute left-1.5 top-1.5 rounded bg-savings px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                {tag === "price" ? formatDealPrice(deal.dealPrice) : savingsTag(deal)}
              </span>
            </span>
            <span className="mt-1 block truncate text-[12px] font-bold text-ink">{deal.projectName}</span>
          </Link>
        ))}
      </div>
      <button type="button" onClick={onFooter} className="mt-auto pt-3 text-left text-[13px] font-semibold text-gold-label">
        {footerLabel}
      </button>
    </div>
  );
}

function DealRail({
  id,
  title,
  note,
  aside,
  deals,
  hrefFor,
  claimed,
}: {
  id: string;
  title: string;
  note: string;
  aside?: ReactNode;
  deals: DealListing[];
  hrefFor: (slug: string) => string;
  claimed?: boolean;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [limit, setLimit] = useState(12);
  const [nearby, setNearby] = useState(false);
  // Keep the initial mobile row accessible; fill the carousel as it approaches.
  const visible = deals.slice(0, expanded ? limit : nearby ? 12 : 2);

  useEffect(() => {
    const node = scroller.current;
    if (!node || nearby) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) setNearby(true);
    }, { rootMargin: "280px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [nearby]);

  const sync = useCallback(() => {
    const node = scroller.current;
    if (!node) return;
    setCanPrev(node.scrollLeft > 8);
    setCanNext(node.scrollLeft + node.clientWidth < node.scrollWidth - 8);
  }, []);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    node.addEventListener("scroll", sync);
    return () => {
      node.removeEventListener("scroll", sync);
      observer.disconnect();
    };
  }, [sync, visible.length, expanded]);

  function scrollBy(direction: number) {
    scroller.current?.scrollBy({ left: direction * scroller.current.clientWidth * 0.8, behavior: "smooth" });
  }

  return (
    <section id={id} className="rounded-2xl bg-white p-4">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-baseline gap-2">
          <h2 className="text-[20px] font-extrabold text-ink">{title}</h2>
          <p className="hidden text-[13px] text-muted-2 md:block">{note}</p>
          {aside}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!expanded && (canPrev || canNext) ? (
            <>
              <button type="button" disabled={!canPrev} aria-label={`Previous ${title}`} onClick={() => scrollBy(-1)} className="hidden size-8 place-items-center rounded-full border border-hairline-2 disabled:opacity-40 md:grid">
                <ChevronLeft className="size-4" />
              </button>
              <button type="button" disabled={!canNext} aria-label={`Next ${title}`} onClick={() => scrollBy(1)} className="hidden size-8 place-items-center rounded-full border border-hairline-2 disabled:opacity-40 md:grid">
                <ChevronRight className="size-4" />
              </button>
            </>
          ) : null}
          {deals.length > 2 && <button type="button" aria-expanded={expanded} onClick={() => { setExpanded(!expanded); setLimit(24); }} className="min-h-8 text-[13px] font-semibold text-gold-label">
            {expanded ? "Show less" : "See all →"}
          </button>}
        </div>
      </div>
      <div
        ref={scroller}
        onFocus={() => setNearby(true)}
        className={expanded ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6" : "grid auto-cols-[calc((100%-12px)/2)] grid-flow-col gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-1 [scrollbar-width:none] sm:auto-cols-[calc((100%-24px)/3)] lg:auto-cols-[calc((100%-36px)/4)] xl:auto-cols-[calc((100%-60px)/6)] [&::-webkit-scrollbar]:hidden"}
      >
        {visible.map((deal) => (
          <div key={deal.id} className="min-w-0 snap-start">
            <DealCard deal={deal} href={hrefFor(deal.slug)} claimed={claimed} highlight={id === "ending"} />
          </div>
        ))}
      </div>
      {expanded && limit < deals.length && (
        <button type="button" className="mt-3 text-sm font-bold text-gold-label" onClick={() => setLimit(limit + 24)}>Show more deals</button>
      )}
    </section>
  );
}

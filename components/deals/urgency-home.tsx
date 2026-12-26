"use client";

import dynamic from "next/dynamic";
import { Bell, Heart, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { BonusWheel } from "@/components/deals/bonus-wheel";
import { CityMenu } from "@/components/deals/city-menu";
import { OfferRail } from "@/components/deals/offer-rail";
import { BankRail, DeveloperRail } from "@/components/deals/partner-rails";
import { DealClock, formatCountdown, useNow } from "@/components/deals/countdown";
import { FavouriteButton, useBuyer, type FavouriteNotice } from "@/components/deals/favourites";
import { RailCard } from "@/components/deals/rail-card";
import { Cover } from "@/components/home/cover";
import { citySlug } from "@/lib/cities";
import { formatDealPrice, formatDealSavings } from "@/lib/format";
import type { HeatTile } from "@/lib/heatmap";
import type { HomeDirectory } from "@/lib/home-directory";
import type { Offer, Shop } from "@/lib/home-offers";
import { DAY, HOUR } from "@/lib/offer-rules";
import type { Wheel } from "@/lib/wheel";
import styles from "./urgency-home.module.css";

const HeatmapExplorer = dynamic(() => import("@/components/deals/heatmap").then((mod) => mod.HeatmapExplorer), {
  loading: () => <div className={styles.how}>Loading the map…</div>,
});
const NCR = "delhi-ncr";

const NAV = [
  { id: "all", label: "Today's Deals" },
  { id: "lightning", label: "Lightning" },
  { id: "discount", label: "25% Off" },
  { id: "launches", label: "New Launches" },
  { id: "gifts", label: "Samsung Gifts" },
  { id: "bank", label: "Bank Offers" },
  { id: "ready", label: "Ready to Move" },
  { id: "luxury", label: "Luxury" },
] as const;

const CATEGORIES = [
  { id: "all", label: "All deals" },
  { id: "discount", label: "25% off" },
  { id: "launches", label: "New Launches" },
  { id: "gifts", label: "Samsung gifts" },
  { id: "ready", label: "Ready to move" },
] as const;

type Category = (typeof NAV)[number]["id"] | "unseen" | "drops" | "flash" | "personal" | "trending";

function ago(at: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - at) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

function clock(ms: number) {
  if (ms >= DAY) {
    const days = Math.floor(ms / DAY);
    return `${days}d ${formatCountdown(ms % DAY)}`;
  }
  return formatCountdown(ms);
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

function EndingTitle({ end }: { end: number }) {
  const now = useNow();
  const left = end - now;
  if (left <= 0) return <>Ended</>;
  if (left < HOUR) return <>Ending in {Math.max(1, Math.ceil(left / 60_000))} min</>;
  if (left < DAY) return <>Ending in {Math.ceil(left / HOUR)} h</>;
  return <>Ending in {Math.ceil(left / DAY)} d</>;
}

function Ago({ at }: { at: number }) {
  const now = useNow();
  return <>{ago(at, now)}</>;
}

function saveAmount(amount: number) {
  if (amount >= 10_000_000) return `SAVE ${formatDealPrice(amount).toUpperCase()}`;
  if (amount >= 100_000) {
    const lakh = amount / 100_000;
    const shown = Number.isInteger(lakh) ? String(lakh) : lakh.toFixed(1).replace(/\.0$/, "");
    return `SAVE ₹${shown} LAKH`;
  }
  return `SAVE ${formatDealPrice(amount)}`;
}

function percentLabel(percent: number) {
  const rounded = Math.round(percent);
  return Math.abs(percent - rounded) < 0.05 ? `${rounded}%` : `${percent.toFixed(1)}%`;
}

function shortGift(name: string) {
  return name.replace(/"/g, '"');
}

function giftSummary(items: string[]) {
  return items.slice(0, 3).map(shortGift).join(" + ");
}

function bankTag(name: string) {
  return name.replace(/\s+Bank$/i, "");
}

function bankNote(note: string) {
  const rate = note.match(/([\d.]+)%/);
  if (rate) return `–${rate[1]}%`;
  return note;
}

export function UrgencyHome({
  shop,
  wheel,
  heatmap,
  serverNow,
  alerts,
  directory,
  rails,
}: {
  shop: Shop;
  wheel: Wheel;
  heatmap: HeatTile[];
  serverNow: number;
  alerts: FavouriteNotice[];
  directory: HomeDirectory;
  rails: ReactNode;
}) {
  return (
    <DealClock serverNow={serverNow}>
      <HomeInner shop={shop} wheel={wheel} heatmap={heatmap} alerts={alerts} directory={directory} rails={rails} />
    </DealClock>
  );
}

function HomeInner({
  shop,
  wheel,
  heatmap,
  alerts,
  directory,
  rails,
}: {
  shop: Shop;
  wheel: Wheel;
  heatmap: HeatTile[];
  alerts: FavouriteNotice[];
  directory: HomeDirectory;
  rails: ReactNode;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const buyer = useBuyer();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [categoryDraft, setCategoryDraft] = useState(shop.category);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const category = (searchParams.get("category") ?? shop.category) as Category;
  const q = searchParams.get("q") ?? "";
  const city = searchParams.get("city") || shop.region;
  const zone = searchParams.get("zone");
  const locality = searchParams.get("locality");

  const navigate = useCallback(
    (mutate: (params: URLSearchParams) => void, mode: "push" | "replace" = "push") => {
      const next = new URLSearchParams(window.location.search);
      mutate(next);
      const text = next.toString();
      const href = `/${text ? `?${text}` : ""}`;
      if (mode === "push") router.push(href, { scroll: false });
      else router.replace(href, { scroll: false });
    },
    [router],
  );

  const [synced, setSynced] = useState(`${q}\u0000${category}`);
  if (synced !== `${q}\u0000${category}`) {
    setSynced(`${q}\u0000${category}`);
    setQuery(q);
    setCategoryDraft(category);
  }

  const hrefFor = useCallback((offer: Offer) => `/projects/${offer.slug}?offer=${encodeURIComponent(offer.id)}`, []);

  const openDeal = useCallback(
    (event: MouseEvent<HTMLAnchorElement>, offer: Offer) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      router.push(hrefFor(offer));
    },
    [hrefFor, router],
  );

  const results = shop.results;

  function chooseCategory(id: string) {
    navigate((params) => {
      if (id === "all") params.delete("category");
      else params.set("category", id);
      params.delete("type");
      params.delete("under");
    });
    if (id !== "all") window.setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate((params) => {
      if (query.trim()) params.set("q", query.trim());
      else params.delete("q");
      if (categoryDraft === "all") params.delete("category");
      else params.set("category", categoryDraft);
      params.delete("type");
      params.delete("under");
    });
    window.setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  }

  function chooseCity(nextCity: string) {
    try {
      if (nextCity === "all") localStorage.removeItem("truzo.city");
      else localStorage.setItem("truzo.city", nextCity);
    } catch {
      /* Storage is optional. */
    }
    navigate((params) => {
      params.set("city", nextCity);
      params.delete("zone");
      params.delete("locality");
    });
  }

  const navigatePlace = useCallback(
    (next: { city?: string | null; zone?: string | null; locality?: string | null }, mode: "push" | "replace" = "push") => {
      try {
        if (next.city) localStorage.setItem("truzo.city", next.city);
        else localStorage.removeItem("truzo.city");
      } catch {
        /* Storage is optional. */
      }
      navigate((params) => {
        params.delete("category");
        params.delete("type");
        params.delete("under");
        if (!next.city) {
          params.set("city", "all");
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
    [navigate],
  );

  useEffect(() => {
    const node = document.getElementById("locations-anchor");
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setShowMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const mapCity = city === NCR || city === "all" ? null : city;
  const cityLabel = city === NCR ? "Delhi NCR" : city === "all" ? "All cities" : shop.cities.find((name) => citySlug(name) === city) ?? city;
  const unread = alerts.filter((alert) => !alert.read).length;

  const link = (offer: Offer) => ({
    href: hrefFor(offer),
    onClick: (event: MouseEvent<HTMLAnchorElement>) => openDeal(event, offer),
  });

  return (
    <div className={styles.home}>
      <header className={styles.header}>
        <div className={`${styles.shell} ${styles.headerRow}`}>
          <CityMenu
            value={city}
            label={cityLabel}
            onChange={chooseCity}
            options={[
              { value: "all", label: "All cities" },
              ...shop.cities.map((name) => ({ value: citySlug(name), label: name })),
            ]}
          />
          <form className={styles.search} role="search" onSubmit={submitSearch}>
            <select aria-label="Category" value={categoryDraft} onChange={(event) => setCategoryDraft(event.target.value as Category)}>
              {CATEGORIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
              {!CATEGORIES.some((item) => item.id === categoryDraft) ? <option value={categoryDraft}>{categoryDraft}</option> : null}
            </select>
            <input
              type="search"
              aria-label="Search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search locality, project, “3 BHK under ₹1 Cr”…"
            />
            <button type="submit" className={styles.searchButton} aria-label="Search">
              <Search size={20} strokeWidth={2.2} />
            </button>
            <button
              type="button"
              className="h-11 shrink-0 rounded-xl bg-[#17140E] px-3 text-[12px] font-bold text-white"
              onClick={() => window.dispatchEvent(new CustomEvent("open-assist", { detail: { prompt: query || undefined } }))}
            >
              Ask Truzo AI
            </button>
          </form>
          <a
            className={styles.favLink}
            href="/account/favourites"
            onClick={(event) => {
              if (buyer.signedIn) return;
              event.preventDefault();
              buyer.requireLogin(() => router.push("/account/favourites"));
            }}
          >
            <Heart size={24} strokeWidth={1.8} aria-hidden />
            <span className={styles.favText}>Favourites</span>
            <span className={`${styles.favCount} ${styles.num}`} aria-label={`${buyer.count} favourites`}>
              {buyer.count}
            </span>
          </a>
          <button
            type="button"
            className={styles.bell}
            aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
            aria-expanded={alertsOpen}
            onClick={() => {
              if (!buyer.signedIn) {
                buyer.requireLogin(() => setAlertsOpen(true));
                return;
              }
              setAlertsOpen((open) => !open);
            }}
          >
            <Bell size={18} aria-hidden />
            {unread > 0 ? <span className={styles.bellCount}>{unread}</span> : null}
          </button>
          {alertsOpen ? (
            <div className={styles.alerts} role="region" aria-label="In-app notifications">
              {alerts.length === 0 ? (
                <p className={styles.sub}>No new alerts.</p>
              ) : (
                alerts.map((alert) => (
                  <a key={alert.id} href={alert.href}>
                    <strong>{alert.title}</strong>
                    <span className={styles.sub}>{alert.body}</span>
                  </a>
                ))
              )}
            </div>
          ) : null}
        </div>
        <nav className={`${styles.shell} ${styles.nav}`} aria-label="Deal categories">
          {NAV.map((item) => (
            <a
              key={item.id}
              href={item.id === "all" ? `/?city=${city}` : `/?${new URLSearchParams({ city, category: item.id })}`}
              aria-current={category === item.id && !q ? "page" : undefined}
              onClick={(event) => {
                event.preventDefault();
                chooseCategory(item.id);
              }}
            >
              {item.label}
            </a>
          ))}
          {shop.promo?.closesAt ? (
            <span className={`${styles.promo} ${styles.num}`}>
              {shop.promo.label ?? "Year-end offers"} close in{" "}
              <span className={styles.promoChip}>
                <Timer end={Date.parse(shop.promo.closesAt)} />
              </span>
            </span>
          ) : null}
        </nav>
      </header>

      <Ticker items={shop.activity} />

      <div className={`${styles.shell} ${styles.heroStage}`}>
        <DeveloperRail developers={directory.developers} />
        <section className={styles.hero} aria-label="Featured deals">
          <BonusWheel wheel={wheel} />
          <ContinueCard shop={shop} link={link} onSeeAll={() => chooseCategory(shop.personal ? "personal" : "trending")} />
          {shop.best ? <DropHero offer={shop.best} link={link(shop.best)} /> : <EmptyHero title="Biggest price drop" />}
          <EndingTile shop={shop} link={link} />
          {shop.gift ? <SamsungHero shop={shop} link={link(shop.gift)} onSeeAll={() => chooseCategory("gifts")} /> : <EmptyHero title="Samsung gifts" />}
        </section>
        <DeveloperBanner developers={directory.developers} />
        <BankRail banks={directory.banks} />
      </div>

      {results ? (
        results.length === 0 ? (
          <section id="results" className={styles.shell} aria-label="Matching deals">
            <div className={styles.resultsHead}>
              <h2 className={styles.railTitle}>
                0 matching deals <em className={styles.display}>near {cityLabel}</em>
              </h2>
              <button type="button" className={styles.seeAll} onClick={() => navigate((params) => {
                params.delete("category");
                params.delete("q");
                params.delete("under");
                params.delete("type");
                params.delete("locality");
                params.delete("zone");
              })}>
                Back to today’s deals
              </button>
            </div>
            <p className={styles.resultsEmpty}>No live deals match this search.</p>
          </section>
        ) : (
          <OfferRail
            id="results"
            title={
              <>
                {results.length} matching {results.length === 1 ? "deal" : "deals"} <em className={styles.display}>near {cityLabel}</em>
              </>
            }
            count={results.length}
            slide={false}
            action={
              <button type="button" className={styles.seeAll} onClick={() => navigate((params) => {
                params.delete("category");
                params.delete("q");
                params.delete("under");
                params.delete("type");
                params.delete("locality");
                params.delete("zone");
              })}>
                Back to today’s deals
              </button>
            }
          >
            {results.map((offer) => (
              <RailCard key={offer.id} offer={offer} color="#17140e" flag={flagFor(offer, "all")} />
            ))}
          </OfferRail>
        )
      ) : null}

      <section className={`${styles.shell} ${styles.panels}`} aria-label="Deal collections">
        <Panel
          title="Lightning deals"
          className={styles.panelLightning}
          offers={shop.panels.lightning}
          link={link}
          onSeeAll={() => chooseCategory("lightning")}
          tag={(offer) => ({ tag: offer.saving > 0 ? formatDealSavings(offer.saving) : "LIVE", note: "Limited time", color: "#9A3F1E" })}
        />
        <Panel
          title="Brand-new launches"
          offers={shop.panels.launches}
          link={link}
          onSeeAll={() => chooseCategory("launches")}
          tag={(offer) => ({
            tag: "NEW",
            note: offer.launchExtra > 0 ? `+${formatDealPrice(offer.launchExtra)} off` : "Launch price",
            color: "#24382F",
          })}
        />
        <Panel
          title="Free Samsung gifts"
          className={styles.panelSamsung}
          offers={shop.panels.gifts}
          link={link}
          onSeeAll={() => chooseCategory("gifts")}
          tag={(offer) => ({
            tag: offer.giftValue > 0 ? `FREE · ${formatDealPrice(offer.giftValue)}` : "FREE",
            note: giftSummary(offer.gifts) || "Samsung gift",
            color: "#17140E",
          })}
        />
        <Panel
          title="Bank & loan offers"
          className={styles.panelBank}
          offers={shop.panels.bank}
          link={link}
          onSeeAll={() => chooseCategory("bank")}
          tag={(offer) => ({
            tag: bankTag(offer.bank?.name ?? "Bank"),
            note: bankNote(offer.bank?.note ?? ""),
            color: "#8A6A12",
          })}
        />
      </section>

      {rails}

      <div id="locations-anchor" className={`${styles.shell} ${styles.lower}`}>
        {showMap ? (
          <HeatmapExplorer
            initial={heatmap}
            city={mapCity}
            zone={zone}
            locality={locality}
            localityName={locality ? shop.localityName ?? locality : null}
            cityName={mapCity ? cityLabel : null}
            zoneName={zone ? shop.zoneName ?? zone : null}
            onNavigate={navigatePlace}
          />
        ) : (
          <div className={styles.how} aria-hidden>
            <p className={styles.sub}>Find deals near you</p>
          </div>
        )}
        <section className={styles.how} aria-labelledby="how-title">
          <h2 id="how-title" className={styles.cardTitle}>
            How <em>Truzo</em> works
          </h2>
          <ol>
            <li>1. Pick a live offer and check the price.</li>
            <li>2. Lock the price or claim it with OTP.</li>
            <li>3. Your expert follows up from My Truzo.</li>
          </ol>
        </section>
      </div>

    </div>
  );
}

function EmptyHero({ title }: { title: string }) {
  return (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>{title}</h2>
      <p className={styles.empty}>No live deals in this category for this location.</p>
    </div>
  );
}

function OpenLink({
  link,
  name,
}: {
  link: { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void };
  name: string;
}) {
  return <a className={styles.open} href={link.href} onClick={link.onClick} aria-label={`Open ${name}`} />;
}

function Photo({ offer, className, children, priority }: { offer: Offer; className?: string; children?: ReactNode; priority?: boolean }) {
  return (
    <div className={`${styles.photo} ${className ?? ""}`}>
      <Cover src={offer.image} alt="" priority={priority} sizes="(min-width: 1280px) 260px, (min-width: 768px) 45vw, 90vw" />
      {children}
    </div>
  );
}

function HeartFor({ offer }: { offer: Offer }) {
  return <FavouriteButton projectId={offer.projectId} dealId={offer.id} name={offer.name} className={styles.heart} />;
}

function Ticker({ items }: { items: Shop["activity"] }) {
  if (items.length === 0) return null;
  const line = (item: Shop["activity"][number], index: number) => (
    <span key={`${item.text}-${index}`}>
      <span className={styles.dot} aria-hidden>
        ●
      </span>{" "}
      {item.text}
      {item.at ? (
        <>
          {" · "}
          <Ago at={item.at} />
        </>
      ) : null}
    </span>
  );
  return (
    <div className={styles.ticker} aria-label="Live activity">
      <div className={styles.tickerTrack}>
        {items.map(line)}
        {items.map((item, index) => (
          <span key={`copy-${item.text}-${index}`} aria-hidden>
            <span className={styles.dot} aria-hidden>
              ●
            </span>{" "}
            {item.text}
            {item.at ? (
              <>
                {" · "}
                <Ago at={item.at} />
              </>
            ) : null}
          </span>
        ))}
      </div>
    </div>
  );
}

function ContinueCard({
  shop,
  link,
  onSeeAll,
}: {
  shop: Shop;
  link: (offer: Offer) => { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void };
  onSeeAll: () => void;
}) {
  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>
          {shop.personal ? (
            <>
              Continue <em>your deals</em>
            </>
          ) : (
            <>
              Trending <em>near you</em>
            </>
          )}
        </h2>
        <button type="button" className={styles.seeAll} onClick={onSeeAll}>
          See all →
        </button>
      </div>
      <p className={styles.sub}>{shop.personal ? "You keep coming back to these. Prices moved." : "Popular live deals in this area."}</p>
      <div className={`${styles.miniGrid} ${styles.continueGrid}`}>
        {shop.picks.length === 0 ? <p className={styles.empty}>No live deals here yet.</p> : null}
        {shop.picks.map((offer, index) => (
          <article key={offer.id} className={styles.mini}>
            <OpenLink link={link(offer)} name={offer.name} />
            <Photo offer={offer} priority={index === 0}>
              {offer.views > 0 ? <span className={styles.viewTag}>Viewed {offer.views}×</span> : null}
              <HeartFor offer={offer} />
            </Photo>
            <span className={`${styles.miniName} ${styles.clip}`}>{offer.name}</span>
            <Hook offer={offer} personal={shop.personal} />
          </article>
        ))}
      </div>
    </article>
  );
}

function Hook({ offer, personal }: { offer: Offer; personal: boolean }) {
  const now = useNow();
  let text = personal ? `You viewed this ${offer.views} ${offer.views === 1 ? "time" : "times"}` : offer.views > 0 ? `Viewed ${offer.views}×` : "Live deal";
  let color = "#8A6A12";
  if (offer.viewedDrop > 0) {
    text = `Price dropped ${formatDealPrice(offer.viewedDrop)}!`;
    color = "#2F6B3A";
  } else if (offer.left !== null && offer.left <= 3) {
    text = `Only ${offer.left} ${offer.left === 1 ? "unit" : "units"} left`;
    color = "#9A3F1E";
  } else if (offer.end - now <= 2 * HOUR) {
    const minutes = Math.max(1, Math.ceil((offer.end - now) / 60_000));
    text = minutes < 60 ? `Ends in ${minutes} min` : `Ends in ${Math.ceil(minutes / 60)} h`;
    color = "#9A3F1E";
  } else if (offer.claims >= 3) {
    text = `${offer.claims} claimed today`;
    color = "#8A6A12";
  } else if (!personal && offer.claims > 0) {
    text = `${offer.claims} claimed today`;
    color = "#8A6A12";
  } else if (!personal && offer.popularity > 0) {
    text = `Viewed ${offer.popularity}×`;
    color = "#8A6A12";
  }
  return (
    <span className={`${styles.hook} ${styles.clip}`} style={{ color }}>
      {text}
    </span>
  );
}

function DropHero({ offer, link }: { offer: Offer; link: { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void } }) {
  const percent = offer.percent > 0;
  return (
    <article className={`${styles.card} ${styles.drop}`}>
      <OpenLink link={link} name={offer.name} />
      <span className={styles.label}>BIGGEST PRICE DROP</span>
      <span className={`${styles.bigPercent} ${styles.num}`}>
        {percent ? percentLabel(offer.percent) : formatDealPrice(offer.saving)}
        <em> off</em>
      </span>
      <span style={{ fontSize: 14, fontWeight: 700, marginTop: 6 }}>
        {offer.name} · {offer.locality}
      </span>
      <Photo offer={offer} className={styles.heroPhoto} priority>
        {offer.saving > 0 ? <span className={styles.saveTag}>{saveAmount(offer.saving)}</span> : null}
        <HeartFor offer={offer} />
      </Photo>
      <span className={`${styles.priceRow} ${styles.num}`}>
        <span className={styles.priceBig}>
          {formatDealPrice(offer.price)} {offer.reference > offer.price ? <s>{formatDealPrice(offer.reference)}</s> : null}
        </span>
        <span className={styles.blackChip}>
          <Timer end={offer.end} />
        </span>
      </span>
    </article>
  );
}

function SamsungHero({
  shop,
  link,
  onSeeAll,
}: {
  shop: Shop;
  link: { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void };
  onSeeAll: () => void;
}) {
  const offer = shop.gift!;
  return (
    <article className={`${styles.card} ${styles.samsung} ${styles.dark}`}>
      <OpenLink link={link} name={offer.name} />
      <span className={styles.label}>FREE WITH YOUR HOME</span>
      <span className={styles.featureTitle}>
        Samsung gifts worth up to <em>{formatDealPrice(offer.giftValue)}</em>
      </span>
      <div className={styles.giftStage}>
        <svg width="120" height="84" viewBox="0 0 120 84" role="img" aria-label="TV">
          <rect x="4" y="4" width="112" height="64" rx="5" fill="#17140E" stroke="#C9A227" strokeWidth="2" />
          <rect x="10" y="10" width="100" height="52" rx="2" fill="url(#truzo-tv)" />
          <defs>
            <linearGradient id="truzo-tv" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#3A3326" />
              <stop offset="1" stopColor="#8A6A12" />
            </linearGradient>
          </defs>
          <rect x="50" y="70" width="20" height="5" fill="#C9A227" />
          <rect x="36" y="76" width="48" height="4" rx="2" fill="#C9A227" />
        </svg>
        <svg width="64" height="70" viewBox="0 0 64 70" role="img" aria-label="Headphones">
          <path d="M8 42V32a24 24 0 0 1 48 0v10" fill="none" stroke="#E5C766" strokeWidth="4" />
          <rect x="2" y="40" width="16" height="26" rx="6" fill="#E5C766" />
          <rect x="46" y="40" width="16" height="26" rx="6" fill="#E5C766" />
        </svg>
        <HeartFor offer={offer} />
      </div>
      <span className={styles.giftLine}>
        {shop.giftNames.join(" · ")}
        {shop.giftNames.length ? " · " : ""}
        on {shop.giftCount} {shop.giftCount === 1 ? "project" : "projects"}{" "}
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            onSeeAll();
          }}
          style={{ position: "relative", zIndex: 2, background: "none", border: 0, color: "inherit", cursor: "pointer", font: "inherit", padding: 0 }}
        >
          →
        </button>
      </span>
    </article>
  );
}

function EndingTile({ shop, link }: { shop: Shop; link: (offer: Offer) => { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void } }) {
  const offer = shop.earliest;
  if (!offer) {
    return (
      <article className={`${styles.card} ${styles.tile}`}>
        <span className={styles.tileTitle}>Ending soon</span>
        <span className={styles.sub}>Last call on this price</span>
      </article>
    );
  }
  return (
    <article className={`${styles.card} ${styles.tile}`}>
      <OpenLink link={link(offer)} name={offer.name} />
      <span className={styles.tileTitle}>
        <EndingTitle end={offer.end} />
      </span>
      <span className={styles.sub}>Last call on this price</span>
      <Photo offer={offer} className={styles.tilePhoto}>
        <HeartFor offer={offer} />
      </Photo>
      <span className={styles.tagRow}>
        <span className={styles.tag} style={{ background: "#9A3F1E" }}>
          {offer.saving > 0 ? formatDealSavings(offer.saving) : "LIVE"}
        </span>
        <span className={styles.note} style={{ color: "#9A3F1E" }}>
          Hurry
        </span>
      </span>
      <span className={`${styles.miniName} ${styles.clip}`}>{offer.name}</span>
    </article>
  );
}

function DeveloperBanner({ developers }: { developers: HomeDirectory["developers"] }) {
  return (
    <aside className={styles.devBanner} aria-label="Developer advertisements">
      <div className={styles.devBannerCopy}>
        <span className={styles.devBannerKicker}>Ad</span>
        <p className={styles.devBannerTitle}>Homes from the city’s leading developers</p>
        <p className={styles.devBannerNote}>Launch offers and ready homes from featured builders.</p>
      </div>
      <ul className={styles.devBannerList}>
        {developers.map((developer) => (
          <li key={developer.slug} style={{ background: developer.color }}>
            {developer.mark}
          </li>
        ))}
      </ul>
    </aside>
  );
}

function Panel({
  title,
  className,
  offers,
  link,
  onSeeAll,
  tag,
}: {
  title: string;
  className?: string;
  offers: Offer[];
  link: (offer: Offer) => { href: string; onClick: (event: MouseEvent<HTMLAnchorElement>) => void };
  onSeeAll: () => void;
  tag: (offer: Offer) => { tag: string; note: string; color: string };
}) {
  return (
    <article className={`${styles.card} ${className ?? ""}`}>
      <div className={styles.cardHead}>
        <h2 className={styles.cardTitle}>{title}</h2>
        <button type="button" className={styles.seeAll} onClick={onSeeAll}>
          See all →
        </button>
      </div>
      <div className={styles.miniGrid}>
        {offers.length === 0 ? <p className={styles.empty}>No live deals in this category.</p> : null}
        {offers.map((offer) => {
          const item = tag(offer);
          return (
            <article key={offer.id} className={styles.mini}>
              <OpenLink link={link(offer)} name={offer.name} />
              <Photo offer={offer} className={styles.square}>
                <HeartFor offer={offer} />
              </Photo>
              <span className={styles.tagRow} style={{ flexWrap: "wrap" }}>
                <span className={styles.tag} style={{ background: item.color }} title={item.tag}>
                  {item.tag}
                </span>
                <span className={styles.note} style={{ color: item.color, fontSize: 11 }} title={item.note}>
                  {item.note}
                </span>
              </span>
              <span className={`${styles.miniName} ${styles.clip}`}>{offer.name}</span>
            </article>
          );
        })}
      </div>
    </article>
  );
}

function flagFor(offer: Offer, kind: string) {
  if (kind === "unseen") return "NEW";
  if (kind === "gifts") return "SAMSUNG";
  if (kind === "flash") return "FLASH";
  if (offer.lowest) return "LOWEST EVER";
  if (offer.dropAt) return "DROPPED TODAY";
  if (offer.type === "LIGHTNING") return "FLASH";
  return "LIVE";
}
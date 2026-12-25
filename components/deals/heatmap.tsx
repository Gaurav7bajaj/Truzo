"use client";

import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import { ArrowUpRight, Clock3, MapPin } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CityLandmark } from "./city-landmark";
import styles from "./heatmap.module.css";
import type { HeatTile } from "@/lib/heatmap";
import { formatDealPrice, formatINR, spokenDealPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const COLORS = ["#F6EED6", "#EED9A0", "#E3C26A", "#C98A3A", "#9A3F1E"] as const;

type Level = "city" | "zone" | "locality";
const EMPTY_TILES: HeatTile[] = [];

function heatIndex(pct: number) {
  if (pct >= 12) return 4;
  if (pct >= 9) return 3;
  if (pct >= 6) return 2;
  if (pct >= 3) return 1;
  return 0;
}

function textOn(index: number) {
  return index >= 4 ? "#FFFFFF" : "#1E1B16";
}

function spokenSaving(amount: number) {
  return spokenDealPrice(amount).replace("₹", "");
}

export function HeatmapExplorer({
  initial,
  city,
  zone,
  locality,
  localityName,
  cityName,
  zoneName,
  onNavigate,
}: {
  initial: HeatTile[];
  city: string | null;
  zone: string | null;
  locality: string | null;
  localityName: string | null;
  cityName: string | null;
  zoneName: string | null;
  onNavigate: (next: { city?: string | null; zone?: string | null; locality?: string | null }, mode?: "push" | "replace") => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const transitionFrom = useRef<string | null>(null);
  const moveFocus = useRef(false);
  const [focused, setFocused] = useState("");
  const [size, setSize] = useState({ width: 900, height: 440, desktop: false });
  const [preview, setPreview] = useState<string | null>(null);
  const [sizeBy, setSizeBy] = useState<"deals" | "savings">("deals");
  const [listView, setListView] = useState(false);
  const [result, setResult] = useState<{ key: string; rows: HeatTile[]; failed?: boolean }>();
  const [more, setMore] = useState(false);
  const labelId = useId();
  const level: Level = zone ? "locality" : city ? "zone" : "city";
  const parent = zone ?? city;
  const key = `${level}:${parent}`;
  const tiles = !parent ? initial : result?.key === key ? result.rows : EMPTY_TILES;

  useEffect(() => {
    const node = boxRef.current;
    if (!node) return;
    const read = () => {
      const width = Math.max(280, Math.round(node.clientWidth));
      const height = window.innerWidth < 768 ? 520 : 440;
      const desktop = window.innerWidth >= 1024;
      setSize((current) => (current.width === width && current.height === height && current.desktop === desktop ? current : { width, height, desktop }));
    };
    // Measure after responsive padding and the surrounding layout have settled.
    let frame = 0;
    const scheduleRead = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    const observer = new ResizeObserver(scheduleRead);
    observer.observe(node);
    window.addEventListener("resize", scheduleRead);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", scheduleRead);
    };
  }, [locality, listView]);

  useEffect(() => {
    if (!parent || locality) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ level, parent });
    void fetch(`/api/deals/heatmap?${query}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Location data unavailable");
        return response.json();
      })
      .then((rows: HeatTile[]) => {
        if (!Array.isArray(rows)) throw new Error("Invalid location data");
        if (!controller.signal.aborted) setResult({ key, rows });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, rows: [], failed: true });
      });
    return () => controller.abort();
  }, [level, parent, key, locality]);

  const restoredCity = useRef(false);
  useEffect(() => {
    if (restoredCity.current) return;
    restoredCity.current = true;
    if (city || window.location.search) return;
    try {
      const saved = window.localStorage.getItem("truzo.city");
      if (saved && initial.some((row) => row.slug === saved && row.deals)) onNavigate({ city: saved }, "replace");
    } catch {
      /* ignore */
    }
  }, [city, initial, onNavigate]);

  const layout = useMemo(() => layoutTiles(tiles, size, sizeBy), [tiles, size, sizeBy]);
  const selected = tiles.find((tile) => tile.slug === preview);
  const savings = tiles.filter((tile) => tile.deals > 0).map((tile) => tile.avgSavingPct);
  const low = Math.min(...savings);
  const high = Math.max(...savings);
  // Desktop compares locations in the current view; avoid amplifying tiny differences.
  const relative = size.desktop && high - low >= 1;
  const totalDeals = tiles.reduce((total, tile) => total + tile.deals, 0);
  const activeSlug = layout.visible.find((tile) => tile.slug === focused && tile.deals)?.slug
    ?? layout.visible.find((tile) => tile.deals)?.slug;

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !activeSlug) return;
    if (moveFocus.current) {
      box.querySelector<HTMLButtonElement>("button:enabled")?.focus({ preventScroll: true });
      moveFocus.current = false;
    }
  }, [key, activeSlug]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !tiles.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = transitionFrom.current;
    transitionFrom.current = null;
    if (start) {
      box.animate([{ clipPath: start, opacity: 0.5 }, { clipPath: "inset(0px round 10px)", opacity: 1 }], { duration: 300, easing: "ease-out" });
    }
  }, [tiles]);

  function drill(tile: HeatTile) {
    if (tile.deals === 0) return;
    if (tile.slug === "more") {
      setMore(true);
      return;
    }
    setMore(false);
    const origin = layout.visible.find((item) => item.slug === tile.slug);
    if (origin && !listView && level !== "locality") {
      transitionFrom.current = `inset(${origin.y0}px ${size.width - origin.x1}px ${size.height - origin.y1}px ${origin.x0}px round 10px)`;
    }
    moveFocus.current = !listView && level !== "locality";
    if (level === "city") {
      onNavigate({ city: tile.slug, zone: null, locality: null });
      return;
    }
    if (level === "zone") {
      onNavigate({ city, zone: tile.slug, locality: null });
      return;
    }
    onNavigate({ city, zone, locality: tile.slug });
  }

  function up() {
    if (locality) onNavigate({ city, zone, locality: null });
    else if (zone) onNavigate({ city, zone: null, locality: null });
    else if (city) onNavigate({ city: null, zone: null, locality: null });
  }

  function onKey(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" || event.key === "Backspace") {
      event.preventDefault();
      moveFocus.current = !listView && !!city;
      up();
      return;
    }
    if (!event.key.startsWith("Arrow") || !boxRef.current?.contains(event.target as Node)) return;
    const buttons = [...boxRef.current.querySelectorAll<HTMLButtonElement>("button:enabled")];
    if (buttons.length) {
      event.preventDefault();
      const index = buttons.indexOf(event.target as HTMLButtonElement);
      const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
      buttons[(index + step + buttons.length) % buttons.length]?.focus();
    }
  }

  const crumbs = [
    { label: city ? "Change city" : "All cities", city: null, zone: null, locality: null },
    ...(city ? [{ label: cityName ?? city, city, zone: null, locality: null }] : []),
    ...(zone ? [{ label: zoneName ?? zone, city, zone, locality: null }] : []),
    ...(locality ? [{ label: localityName ?? locality, city, zone, locality }] : []),
  ];

  return (
    <section id="locations" className="scroll-mt-20 rounded-2xl bg-white p-4 md:p-6 lg:ring-1 lg:ring-hairline" aria-labelledby={labelId} onKeyDown={onKey}>
      <div className="flex flex-wrap items-start justify-between gap-3 lg:items-center">
        <div>
          <h2 id={labelId} className="font-sans text-[22px] font-extrabold leading-7 text-ink lg:text-[26px] lg:leading-8 lg:tracking-tight">
            Find deals near you
          </h2>
          {!locality && <p className="text-[13px] text-muted-2 lg:hidden">Bigger box = {sizeBy === "deals" ? "more deals" : "more total savings"} · Darker = bigger savings</p>}
          <nav aria-label="Location" className="mt-2 flex flex-wrap items-center gap-2 text-[13px] lg:mt-1.5 lg:text-sm">
            <MapPin className="hidden size-4 text-gold-label lg:block" aria-hidden />
            {level !== "city" ? (
              <button type="button" onClick={up} className="font-bold text-ink">
                {locality ? "Change location" : "← Back"}
              </button>
            ) : null}
            {crumbs.map((crumb, index) => (
              <span key={`${crumb.label}-${index}`} className="flex items-center gap-2">
                {index > 0 ? <span className="text-muted-2">›</span> : null}
                <button
                  type="button"
                  onClick={() => onNavigate({ city: crumb.city, zone: crumb.zone, locality: crumb.locality })}
                  className="font-semibold text-ink underline-offset-2 hover:underline"
                >
                  {crumb.label}
                </button>
              </span>
            ))}
            {!locality && tiles.length > 0 && (
              <span className="ml-1 hidden border-l border-hairline-2 pl-3 text-muted-2 lg:inline">
                {totalDeals} live {totalDeals === 1 ? "deal" : "deals"} · {tiles.length} {level === "city" ? "cities" : level === "zone" ? "zones" : "localities"}
              </span>
            )}
          </nav>
        </div>
        {!locality && <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="rounded-full border border-hairline-2 px-3 py-1 text-[12px] font-bold md:hidden" onClick={() => setListView((value) => !value)}>
            {listView ? "Map view" : "List view"}
          </button>
          <div className="flex items-center gap-2 text-[13px] text-muted lg:gap-3 lg:text-sm lg:font-semibold">
            Size by
            <div className="flex rounded-full bg-deal-page p-1">
              {(["deals", "savings"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={sizeBy === option}
                  onClick={() => setSizeBy(option)}
                  className={cn("rounded-full px-3 py-1 text-[12px] font-bold capitalize lg:px-5 lg:py-2 lg:text-sm", sizeBy === option ? "bg-night text-white" : "text-ink")}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>}
      </div>

      {!locality && <>
      {!tiles.length && <p role="status" className="mt-4 text-sm text-muted">
        {result?.key !== key ? "Loading locations…" : result.failed ? "Could not load locations. Go back and try again." : "No locations available."}
      </p>}
      {listView ? (
        <ul className="mt-4 space-y-2 md:hidden">
          {[...tiles].sort((a, b) => sizeBy === "deals" ? b.deals - a.deals : b.totalSaving - a.totalSaving).map((tile) => (
            <li key={tile.slug}>
              <button type="button" disabled={tile.deals === 0} onClick={() => drill(tile)} className="flex w-full items-center gap-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display text-lg text-ink">{tile.name}</span>
                  <span className="text-[12px] text-muted-2">{tile.deals} deals</span>
                </span>
                <span className="h-2 w-24 overflow-hidden rounded-full bg-deal-card">
                  <span className="block h-full bg-savings" style={{ width: `${100 * tile.deals / Math.max(1, ...tiles.map((row) => row.deals))}%` }} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div
        ref={boxRef}
        role="group"
        aria-label="Deal locations"
        className={cn("relative mt-4 overflow-hidden rounded-xl bg-[#FBFAF7] lg:mt-5 lg:bg-white", listView && "hidden md:block")}
        onMouseLeave={() => setPreview(null)}
        onBlur={() => setPreview(null)}
        onMouseOver={(event) => {
          if (size.desktop && event.target instanceof Element) {
            setPreview(event.target.closest("button")?.dataset.slug ?? null);
          }
        }}
        style={{ height: size.height }}
      >
        {layout.visible.map((tile, index) => (
          <Tile
            key={tile.slug}
            tile={tile}
            index={index}
            level={level}
            desktop={size.desktop}
            colorIndex={relative ? Math.min(4, Math.max(0, Math.floor(5 * (tile.avgSavingPct - low) / (high - low)))) : heatIndex(tile.avgSavingPct)}
            active={tile.slug === activeSlug}
            onFocus={() => {
              setFocused(tile.slug);
              if (size.desktop) setPreview(tile.slug);
            }}
            onOpen={() => drill(tile)}
          />
        ))}
      </div>

      <div className="lg:mt-4 lg:flex lg:min-h-8 lg:items-center lg:justify-between lg:gap-5">
        <div className="hidden min-w-0 items-center gap-3 text-[13px] text-muted lg:flex">
          {selected?.deals ? (
            <>
              <strong className="shrink-0 text-ink">{selected.name}</strong>
              <span className="shrink-0 border-l border-hairline-2 pl-3">{selected.avgSavingPct}% avg. savings</span>
              <span className="shrink-0 border-l border-hairline-2 pl-3">{formatINR(selected.avgPricePerSqft)}/sq.ft.</span>
              {selected.topProject && <span className="truncate border-l border-hairline-2 pl-3">Top deal: {selected.topProject}</span>}
            </>
          ) : (
            <span>Larger tiles show {sizeBy === "deals" ? "more deals" : "higher total savings"}. Darker tiles show higher average savings.</span>
          )}
        </div>
        <div className="mt-3 flex shrink-0 items-center gap-2 text-[11px] text-muted-2 lg:mt-0 lg:text-xs lg:font-semibold">
          {relative && <span className="hidden lg:inline">Avg. savings</span>}
          <span>{relative ? `${low}%` : "Fewer savings"}</span>
          {COLORS.map((color) => (
            <span key={color} className="h-2 w-8 rounded-sm lg:h-2.5 lg:w-7" style={{ background: color }} />
          ))}
          <span>{relative ? `${high}%` : "Hottest deals"}</span>
        </div>
      </div>
      {level === "city" ? <p className="mt-2 text-[12px] text-muted-2 lg:hidden">More cities coming soon</p> : null}

      {more && layout.overflow.length > 0 ? (
        <div className="mt-3 rounded-xl border border-hairline p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-bold">More locations</p>
            <button type="button" onClick={() => setMore(false)} className="text-sm font-semibold">
              Close
            </button>
          </div>
          <ul className="space-y-1">
            {layout.overflow.map((tile) => (
              <li key={tile.slug}>
                <button type="button" className="text-left text-sm font-semibold text-ink" onClick={() => drill(tile)}>
                  {tile.name} · {tile.deals} deals
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      </>}
    </section>
  );
}

function Tile({
  tile,
  index,
  level,
  desktop,
  colorIndex,
  active,
  onFocus,
  onOpen,
}: {
  tile: HeatTile & { x0: number; y0: number; x1: number; y1: number };
  index: number;
  level: Level;
  desktop: boolean;
  colorIndex: number;
  active: boolean;
  onFocus: () => void;
  onOpen: () => void;
}) {
  const width = tile.x1 - tile.x0;
  const height = tile.y1 - tile.y0;
  const empty = tile.deals === 0 && tile.slug !== "more";
  const color = empty ? "#EFEBE2" : COLORS[colorIndex] ?? COLORS[0];
  const ink = empty ? "#61594C" : textOn(colorIndex);
  const showExplore = width >= 145 && height >= 184;
  const showEnding = height >= 140 && width >= 120;
  const showSaving = height >= 105 && width >= 115;
  const detail = level === "zone" && width >= 290 ? " on property available" : width >= 180 ? " available" : "";
  const count = tile.slug === "more" ? "Open the rest" : `${tile.deals} ${tile.deals === 1 ? "deal" : "deals"}${detail}`;

  return (
    <button
      type="button"
      data-slug={tile.slug}
      disabled={empty}
      tabIndex={active ? 0 : -1}
      onFocus={onFocus}
      aria-label={
        empty
          ? `${tile.name}, coming soon`
          : `${tile.name}, ${tile.deals} deals available, savings up to ${spokenSaving(tile.maxSaving)}, ${tile.endingToday} ending today`
      }
      onClick={onOpen}
      title={desktop ? undefined : `${tile.deals} deals · up to ${formatDealPrice(tile.maxSaving)} · avg ${formatINR(tile.avgPricePerSqft)} / sq.ft. · ${tile.endingToday} ending today${tile.topProject ? ` · ${tile.topProject}` : ""}`}
      className={cn("absolute overflow-hidden rounded-[10px] text-left focus-visible:outline-2 focus-visible:-outline-offset-4 disabled:cursor-default motion-safe:transition-[left,top,width,height]", desktop ? styles.tile : "enabled:hover:outline-2 enabled:hover:-outline-offset-2 enabled:hover:outline-night")}
      style={{ left: tile.x0, top: tile.y0, width: Math.max(0, width - (desktop ? 0 : 2)), height: Math.max(0, height - (desktop ? 0 : 2)), backgroundColor: color, color: ink, containerType: "size" }}
    >
      {desktop ? (
        <span className={styles.content}>
          {level === "city" && <span className={styles.landmark}><CityLandmark slug={tile.slug} /></span>}
          {!empty && <span className={styles.arrow}><ArrowUpRight size={18} aria-hidden /></span>}
          <span className={styles.name}>{tile.name}</span>
          <span className={styles.meta}>
            {empty ? "Coming soon" : `${tile.deals} live ${tile.deals === 1 ? "deal" : "deals"}`}
            {tile.endingToday > 0 && <span className={styles.ending}><Clock3 size={13} aria-hidden />{tile.endingToday} ending today</span>}
          </span>
          {!empty && tile.slug !== "more" && (
            <span className={styles.saving}>
              {level === "locality" && tile.avgPricePerSqft ? (
                <>Avg. price <strong>{formatINR(tile.avgPricePerSqft)}/sq.ft.</strong></>
              ) : (
                <>Save up to <strong>{formatDealPrice(tile.maxSaving)}</strong></>
              )}
            </span>
          )}
        </span>
      ) : (
      <span className="flex h-full flex-col" style={{ padding: "clamp(8px, 7cqw, 20px)" }}>
        <span className="font-display font-semibold leading-none" style={{ fontSize: "clamp(14px, min(15cqw, 20cqh), 42px)", overflowWrap: "anywhere" }}>
          {tile.name}
        </span>
        {empty ? (
          <span className="mt-1 text-[12px]">Coming soon</span>
        ) : (
          <>
            <span className="mt-1 font-extrabold leading-tight" style={{ fontSize: "clamp(11px, min(7cqw, 11cqh), 15px)" }}>
              {count}
            </span>
            {showSaving ? (
              <span style={{ fontSize: "clamp(10px, min(6cqw, 10cqh), 13px)" }}>{level === "locality" && tile.avgPricePerSqft ? `Avg ${formatINR(tile.avgPricePerSqft)} / sq.ft.` : `Up to ${formatDealPrice(tile.maxSaving)} off`}</span>
            ) : null}
            {showEnding ? (
              <span className="mt-1 flex items-center gap-1" style={{ fontSize: "clamp(10px, min(6cqw, 10cqh), 13px)" }}>
                <span className="size-1.5 rounded-full bg-savings motion-safe:animate-pulse" />
                {tile.endingToday} ending today
              </span>
            ) : null}
            {showExplore ? (
              <span className="mt-auto inline-flex w-fit rounded-full border px-2 py-0.5 text-[11px] font-bold" style={{ borderColor: ink }}>
                Explore →
              </span>
            ) : null}
          </>
        )}
      </span>
      )}
      <span className="sr-only">Tile {index + 1}</span>
    </button>
  );
}

function layoutTiles(tiles: HeatTile[], size: { width: number; height: number; desktop: boolean }, sizeBy: "deals" | "savings") {
  const active = tiles.filter((tile) => tile.deals > 0);
  const empty = tiles.filter((tile) => tile.deals === 0);
  const weight = (tile: HeatTile) => sizeBy === "savings" ? Math.max(tile.totalSaving, 1) : tile.deals;
  const total = active.reduce((sum, tile) => sum + weight(tile), 0) || 1;
  const minShare = (70 * 48) / Math.max(size.width * size.height, 1);
  const keep: HeatTile[] = [];
  const overflow: HeatTile[] = [];
  for (const tile of active) {
    const value = weight(tile);
    if (value / total < minShare && keep.length >= 4) overflow.push(tile);
    else keep.push(tile);
  }
  const nodes: HeatTile[] = [...keep];
  if (overflow.length) {
    nodes.push({
      slug: "more",
      name: `+ ${overflow.length} more`,
      deals: overflow.reduce((sum, tile) => sum + tile.deals, 0),
      totalSaving: overflow.reduce((sum, tile) => sum + tile.totalSaving, 0),
      maxSaving: Math.max(...overflow.map((tile) => tile.maxSaving)),
      avgSavingPct: overflow.reduce((sum, tile) => sum + tile.avgSavingPct, 0) / overflow.length,
      endingToday: overflow.reduce((sum, tile) => sum + tile.endingToday, 0),
      avgPricePerSqft: 0,
      topProject: null,
    });
  }
  nodes.push(...empty);

  type MapNode = HeatTile | { children: HeatTile[] };
  const root = hierarchy<MapNode>({ children: nodes }, (node) => "children" in node ? node.children : null)
    .sum((node) => {
      if (!("slug" in node) || !node.slug) return 0;
      if (node.deals === 0) return Math.max(total * 0.04, 1);
      return weight(node);
    })
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

  const map = treemap<MapNode>().tile(treemapSquarify).size([size.width, size.height]).paddingInner(size.desktop ? 8 : 2).round(true)(root);
  const visible = map.leaves().flatMap(({ data, x0, y0, x1, y1 }) => {
    if ("children" in data) return [];
    return [{ ...data, x0, y0, x1, y1 }];
  });
  return { visible, overflow };
}

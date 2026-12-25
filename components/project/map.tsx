"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DetailPlace } from "@/lib/project-detail";
import { cn } from "@/lib/utils";
import "leaflet/dist/leaflet.css";

const FILTERS = [
  { id: "ALL", label: "All" },
  { id: "METRO", label: "Metro" },
  { id: "SCHOOL", label: "Schools" },
  { id: "HOSPITAL", label: "Hospitals" },
  { id: "MALL", label: "Malls" },
  { id: "OFFICE", label: "Offices" },
] as const;

export function ProjectMap({
  lat,
  lng,
  name,
  places,
}: {
  lat: number;
  lng: number;
  name: string;
  places: DetailPlace[];
}) {
  const mapNode = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("ALL");
  const [office, setOffice] = useState("");
  const visible = useMemo(
    () => (filter === "ALL" ? places : places.filter((place) => place.category === filter)),
    [filter, places],
  );
  const commute = useMemo(() => {
    const query = office.trim().toLowerCase();
    if (!query) return null;
    const match = places.find((place) => place.name.toLowerCase().includes(query) || place.category.toLowerCase().includes(query));
    if (match) return `${match.travelMinutes} min drive to ${match.name}`;
    return "About 25–40 min by road, depending on traffic.";
  }, [office, places]);

  useEffect(() => {
    const node = mapNode.current;
    if (!node) return;
    let cancelled = false;
    let map: { remove: () => void } | null = null;

    void import("leaflet").then((leaflet) => {
      if (cancelled || !mapNode.current) return;
      const instance = leaflet.map(mapNode.current, { scrollWheelZoom: false }).setView([lat, lng], 14);
      leaflet
        .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
        })
        .addTo(instance);
      leaflet
        .marker([lat, lng], {
          title: name,
          alt: name,
          keyboard: true,
          icon: leaflet.divIcon({
            className: "",
            iconSize: [24, 24],
            html: `<span aria-hidden="true" style="display:block;width:24px;height:24px;border-radius:999px;background:#17140E;border:2px solid #C9A227"></span>`,
          }),
        })
        .addTo(instance)
        .bindPopup(name);
      for (const place of visible) {
        leaflet
          .marker([place.lat, place.lng], {
            title: place.name,
            alt: place.name,
            keyboard: true,
            icon: leaflet.divIcon({
              className: "",
              iconSize: [24, 24],
              html: `<span aria-hidden="true" style="display:block;width:24px;height:24px;border-radius:999px;background:#C9A227;border:2px solid #fff"></span>`,
            }),
          })
          .addTo(instance)
          .bindPopup(`${place.name} · ${place.distanceKm} km`);
      }
      map = instance;
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [lat, lng, name, visible]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div>
        <div className="mb-3 flex flex-wrap gap-2">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[12px] font-semibold",
                filter === item.id ? "border-night bg-night text-white" : "border-gold-line bg-white text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div ref={mapNode} className="h-[320px] overflow-hidden rounded-[16px] border border-deal-border md:h-[420px]" />
      </div>
      <div>
        <ul className="max-h-[420px] divide-y divide-hairline overflow-y-auto">
          {visible.map((place) => (
            <li key={place.id} className="flex items-start justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-semibold text-ink">{place.name}</p>
                <p className="text-xs uppercase tracking-[0.14em] text-gold-label">{place.category.toLowerCase()}</p>
              </div>
              <p className="text-sm text-muted">
                {place.distanceKm} km · {place.travelMinutes} min
              </p>
            </li>
          ))}
        </ul>
        <label className="mt-5 block text-sm font-semibold text-ink">
          Your commute
          <input
            value={office}
            onChange={(event) => setOffice(event.target.value)}
            placeholder="Type an office or landmark"
            className="mt-2 h-12 w-full rounded-2xl border border-hairline bg-page px-4 font-normal"
          />
        </label>
        {commute ? <p className="mt-2 text-sm text-muted">{commute}</p> : null}
      </div>
    </div>
  );
}

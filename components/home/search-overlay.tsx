"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CITY_PILLS, type CityFilter } from "@/lib/cities";
import type { HomePayload } from "@/lib/home-data";

export function SearchOverlay({
  open,
  suggestions,
  onClose,
}: {
  open: boolean;
  suggestions: HomePayload["suggestions"];
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [city, setCity] = useState<CityFilter>("ALL");
  const [text, setText] = useState("");

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const groups = useMemo(() => {
    const needle = text.trim().toLowerCase();
    const pool = suggestions.filter((item) => {
      if (city !== "ALL" && item.city) {
        const greater = item.zone === "Noida Extension" || item.zone === "Greater Noida West";
        if (city === "Greater Noida" && !greater) return false;
        if (city === "Noida" && (item.city !== "Noida" || greater)) return false;
        if (city !== "Greater Noida" && city !== "Noida" && item.city !== city) return false;
      }
      if (!needle) return true;
      return item.label.toLowerCase().includes(needle) || item.hint.toLowerCase().includes(needle);
    });
    return {
      Localities: pool.filter((item) => item.kind === "Locality").slice(0, 5),
      Projects: pool.filter((item) => item.kind === "Project").slice(0, 5),
      Developers: pool.filter((item) => item.kind === "Developer").slice(0, 5),
    };
  }, [suggestions, text, city]);

  if (!open) return null;

  function go(href: string) {
    onClose();
    router.push(href);
  }

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[rgba(23,20,14,.55)] px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-title"
        className="w-full max-w-2xl rounded-[20px] bg-card p-6 shadow-lift md:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="search-title" className="font-display text-4xl font-medium text-ink">
            Search homes
          </h2>
          <button type="button" aria-label="Close search" onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-page">
            <X className="size-5" />
          </button>
        </div>
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            const params = new URLSearchParams();
            if (text.trim()) params.set("q", text.trim());
            if (city !== "ALL") params.set("city", city);
            go(`/homes?${params.toString()}`);
          }}
        >
          <label className="block text-sm font-semibold text-ink-soft" htmlFor="search-city">
            City
          </label>
          <select
            id="search-city"
            value={city}
            onChange={(event) => setCity(event.target.value as CityFilter)}
            className="mt-2 h-12 w-full rounded-2xl border border-hairline bg-page px-4 text-ink"
          >
            {CITY_PILLS.map((pill) => (
              <option key={pill.id} value={pill.id}>
                {pill.id === "ALL" ? "All cities" : pill.label}
              </option>
            ))}
          </select>
          <label className="mt-4 block text-sm font-semibold text-ink-soft" htmlFor="search-q">
            Search by locality, project or developer
          </label>
          <div className="mt-2 flex gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                id="search-q"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Search by locality, project or developer"
                className="h-14 w-full rounded-2xl border border-hairline bg-page pl-12 pr-4 text-base text-ink outline-none"
                autoComplete="off"
              />
            </div>
            <button type="submit" className="h-14 rounded-full bg-gold px-6 text-sm font-bold uppercase tracking-[0.14em] text-night">
              Search
            </button>
          </div>
        </form>
        <div className="mt-6 max-h-72 space-y-4 overflow-y-auto">
          {(
            [
              ["Localities", groups.Localities],
              ["Projects", groups.Projects],
              ["Developers", groups.Developers],
            ] as const
          ).map(([label, items]) =>
            items.length === 0 ? null : (
              <div key={label}>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-label">{label}</p>
                <ul className="mt-2">
                  {items.map((item) => (
                    <li key={`${item.kind}-${item.label}`}>
                      <button
                        type="button"
                        onClick={() => go(item.href)}
                        className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left hover:bg-page"
                      >
                        <span>
                          <span className="block text-sm font-semibold text-ink">{item.label}</span>
                          <span className="text-xs text-muted">{item.hint}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Area = { level: "COUNTRY" | "CITY" | "ZONE" | "LOCALITY"; refKey: string; label: string };
type Payload = {
  selected: Area[];
  estimate: number;
  cities: Array<{
    name: string;
    slug: string;
    zones: Array<{ name: string; slug: string; localities: Array<{ name: string; slug: string }> }>;
  }>;
};

export function AreasBoard({ initial }: { initial: Payload }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Area[]>(initial.selected);
  const [mode, setMode] = useState<Record<string, "zone" | "locality">>({});
  const [query, setQuery] = useState("");
  const panIndia = selected.some((area) => area.level === "COUNTRY");

  const localities = useMemo(
    () => initial.cities.flatMap((city) => city.zones.flatMap((zone) => zone.localities.map((locality) => ({ ...locality, city: city.name, zone: zone.name })))),
    [initial.cities],
  );

  function toggle(area: Area) {
    if (panIndia && area.level !== "COUNTRY") return;
    setSelected((current) => {
      const exists = current.some((item) => item.level === area.level && item.refKey === area.refKey);
      return exists ? current.filter((item) => !(item.level === area.level && item.refKey === area.refKey)) : [...current, area];
    });
  }

  async function save() {
    await fetch("/api/partner/areas", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ areas: selected }),
    });
    router.refresh();
  }

  return (
    <div>
      <h2 className="font-display text-3xl">
        Where do you want <em className="italic text-[#A9851C]">leads from?</em>
      </h2>
      <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={panIndia}
          onChange={(event) => setSelected(event.target.checked ? [{ level: "COUNTRY", refKey: "in", label: "Pan-India" }] : [])}
        />
        Pan-India
      </label>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {initial.cities.map((city) => (
          <article key={city.slug} className="rounded-[20px] bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl">{city.name}</h3>
              <div className="flex gap-2 text-xs font-bold">
                <button type="button" aria-pressed={(mode[city.slug] ?? "zone") === "zone"} onClick={() => setMode((current) => ({ ...current, [city.slug]: "zone" }))}>
                  Zone
                </button>
                <button type="button" aria-pressed={mode[city.slug] === "locality"} onClick={() => setMode((current) => ({ ...current, [city.slug]: "locality" }))}>
                  Locality
                </button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(mode[city.slug] ?? "zone") === "zone"
                ? city.zones.map((zone) => {
                    const pressed = panIndia || selected.some((area) => area.level === "ZONE" && area.refKey === zone.slug);
                    return (
                      <button
                        key={zone.slug}
                        type="button"
                        aria-pressed={pressed}
                        disabled={panIndia}
                        className={`rounded-full px-3 py-1 text-sm ${pressed ? "bg-[#17140E] text-white" : "bg-[#F6F3EC]"}`}
                        onClick={() => toggle({ level: "ZONE", refKey: zone.slug, label: zone.name })}
                      >
                        {zone.name}
                      </button>
                    );
                  })
                : city.zones.flatMap((zone) =>
                    zone.localities.map((locality) => {
                      const pressed = panIndia || selected.some((area) => area.level === "LOCALITY" && area.refKey === locality.slug);
                      return (
                        <button
                          key={locality.slug}
                          type="button"
                          aria-pressed={pressed}
                          disabled={panIndia}
                          className={`rounded-full px-3 py-1 text-sm ${pressed ? "bg-[#17140E] text-white" : "bg-[#F6F3EC]"}`}
                          onClick={() => toggle({ level: "LOCALITY", refKey: locality.slug, label: locality.name })}
                        >
                          {locality.name}
                        </button>
                      );
                    }),
                  )}
            </div>
          </article>
        ))}
      </div>
      <label className="mt-4 block text-sm">
        Add an exact locality
        <input
          className="mt-1 w-full max-w-md rounded-xl border border-[#E8E0CC] bg-white px-3 py-2"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          disabled={panIndia}
        />
      </label>
      {query ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {localities
            .filter((locality) => locality.name.toLowerCase().includes(query.toLowerCase()))
            .slice(0, 8)
            .map((locality) => (
              <button
                key={locality.slug}
                type="button"
                className="rounded-full bg-white px-3 py-1 text-sm"
                onClick={() => {
                  toggle({ level: "LOCALITY", refKey: locality.slug, label: locality.name });
                  setQuery("");
                }}
              >
                {locality.name}
              </button>
            ))}
        </div>
      ) : null}
      <p className="mt-4 text-sm text-[#5C564B]">About {initial.estimate} new leads a month expected in your areas</p>
      <button type="button" className="mt-4 rounded-full bg-[#17140E] px-4 py-2 text-sm font-bold text-white" onClick={() => void save()}>
        Save lead areas
      </button>
    </div>
  );
}

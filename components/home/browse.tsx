"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { CityFilter } from "@/lib/cities";

type BrowseValue = {
  city: CityFilter;
  query: string;
  developer: string | null;
  generation: number;
  setCity: (city: CityFilter) => void;
  setQuery: (query: string) => void;
  setDeveloper: (developer: string | null) => void;
};

const BrowseContext = createContext<BrowseValue | null>(null);

export function BrowseProvider({ children }: { children: ReactNode }) {
  const [city, setCityState] = useState<CityFilter>("ALL");
  const [query, setQuery] = useState("");
  const [developer, setDeveloper] = useState<string | null>(null);
  const [generation, setGeneration] = useState(0);

  const setCity = (next: CityFilter) => {
    setCityState(next);
    setGeneration((value) => value + 1);
  };

  return (
    <BrowseContext.Provider value={{ city, query, developer, generation, setCity, setQuery, setDeveloper }}>
      {children}
    </BrowseContext.Provider>
  );
}

export function useBrowse(): BrowseValue {
  const value = useContext(BrowseContext);
  if (!value) {
    return {
      city: "ALL",
      query: "",
      developer: null,
      generation: 0,
      setCity: () => undefined,
      setQuery: () => undefined,
      setDeveloper: () => undefined,
    };
  }
  return value;
}

export function useSectionCity() {
  const browse = useBrowse();
  const [override, setOverride] = useState<{ generation: number; city: CityFilter } | null>(null);
  const city = override && override.generation === browse.generation ? override.city : browse.city;
  return {
    city,
    setCity: (next: CityFilter) => setOverride({ generation: browse.generation, city: next }),
    browse,
  };
}

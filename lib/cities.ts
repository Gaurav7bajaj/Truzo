export const CITY_FILTERS = [
  "ALL",
  "Delhi",
  "Gurugram",
  "Noida",
  "Mumbai",
  "Pune",
  "Bengaluru",
  "Hyderabad",
  "Chennai",
  "Ghaziabad",
  "Greater Noida",
] as const;

export type CityFilter = (typeof CITY_FILTERS)[number];

export const CITY_PILLS: { id: CityFilter; label: string }[] = [
  { id: "ALL", label: "Trending" },
  { id: "Delhi", label: "Delhi" },
  { id: "Gurugram", label: "Gurugram" },
  { id: "Noida", label: "Noida" },
  { id: "Ghaziabad", label: "Ghaziabad" },
  { id: "Greater Noida", label: "Greater Noida" },
];

export function citySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function parseCityParam(value: string | null): CityFilter {
  if (!value) return "ALL";
  if (CITY_FILTERS.includes(value as CityFilter)) return value as CityFilter;
  const match = CITY_FILTERS.find((item) => item !== "ALL" && citySlug(item) === value.toLowerCase());
  return match ?? "ALL";
}

export function matchesCity(input: { city: string; zone: string }, filter: CityFilter): boolean {
  if (filter === "ALL") return true;
  const greater = input.zone === "Noida Extension" || input.zone === "Greater Noida West";
  if (filter === "Greater Noida") return greater;
  if (filter === "Noida") return input.city === "Noida" && !greater;
  return input.city === filter;
}

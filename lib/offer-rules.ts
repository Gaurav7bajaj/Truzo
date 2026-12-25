export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

export function startOfIndiaDay(now: number) {
  const offset = 5.5 * HOUR;
  return Math.floor((now + offset) / DAY) * DAY - offset;
}

export function discountPercent(reference: number, current: number) {
  return reference > 0 ? Math.max(0, (reference - current) * 100 / reference) : 0;
}

type Interest = {
  views: number;
  lastViewed: number;
  savedPrice: number | null;
  price: number;
  end: number;
};

export function returningDeals<T extends Interest>(offers: T[], now: number) {
  const urgent = (item: T) => item.savedPrice !== null && (item.savedPrice > item.price || item.end - now <= DAY);
  return offers
    .filter((item) => item.end > now && (item.views > 0 || urgent(item)))
    .sort((a, b) => Number(urgent(b)) - Number(urgent(a)) || b.views - a.views || b.lastViewed - a.lastViewed);
}

export function matchesSearch(query: string, item: { name: string; locality: string; city: string; price: number; bhk: number[] }) {
  const budget = query.match(/(?:under|below|up to|upto|<)\s*₹?\s*([\d.]+)\s*(cr(?:ore)?|l(?:akh)?|k)?/i);
  const rooms = query.match(/(\d+)\s*bhk/i);
  if (budget) {
    const multiplier = ({ c: 1e7, l: 1e5, k: 1e3 } as Record<string, number>)[budget[2]?.[0]?.toLowerCase()] ?? 1;
    if (item.price > Number(budget[1]) * multiplier) return false;
  }
  if (rooms && !item.bhk.includes(Number(rooms[1]))) return false;
  const words = query.replace(budget?.[0] ?? "", "").replace(rooms?.[0] ?? "", "").toLowerCase().split(/\s+/);
  const location = `${item.name} ${item.locality} ${item.city}`.toLowerCase();
  return words.every((word) => word === "in" || location.includes(word));
}

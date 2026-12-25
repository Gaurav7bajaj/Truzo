export type AreaLevel = "COUNTRY" | "CITY" | "ZONE" | "LOCALITY";

export type RoutingBroker = {
  id: string;
  kycComplete: boolean;
  responseMinutesAvg: number;
  openLeads: number;
  areas: Array<{ level: AreaLevel; refKey: string }>;
};

export type RoutingPlace = {
  localitySlug: string;
  zoneSlug: string;
  citySlug: string;
};

const SPECIFICITY: Record<AreaLevel, number> = {
  LOCALITY: 4,
  ZONE: 3,
  CITY: 2,
  COUNTRY: 1,
};

export function coversPlace(broker: RoutingBroker, place: RoutingPlace): number {
  if (!broker.kycComplete) return 0;
  let best = 0;
  for (const area of broker.areas) {
    if (area.level === "LOCALITY" && area.refKey === place.localitySlug) best = Math.max(best, SPECIFICITY.LOCALITY);
    if (area.level === "ZONE" && area.refKey === place.zoneSlug) best = Math.max(best, SPECIFICITY.ZONE);
    if (area.level === "CITY" && area.refKey === place.citySlug) best = Math.max(best, SPECIFICITY.CITY);
    if (area.level === "COUNTRY" && area.refKey === "in") best = Math.max(best, SPECIFICITY.COUNTRY);
  }
  return best;
}

/** Verified brokers covering the locality: most specific area, then faster response, then lighter load. */
export function chooseAreaBroker(brokers: RoutingBroker[], place: RoutingPlace): string | null {
  const ranked = brokers
    .map((broker) => ({ broker, score: coversPlace(broker, place) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.broker.responseMinutesAvg !== b.broker.responseMinutesAvg) {
        return a.broker.responseMinutesAvg - b.broker.responseMinutesAvg;
      }
      return a.broker.openLeads - b.broker.openLeads;
    });
  return ranked[0]?.broker.id ?? null;
}

export function estimateMonthlyLeads(enquiryCount90Days: number): number {
  return Math.max(0, Math.round(enquiryCount90Days / 3));
}

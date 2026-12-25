export type LeadSignals = {
  claimedDeal: boolean;
  bookedVisit: boolean;
  startedLoan: boolean;
  downloadedPriceSheet: boolean;
  budgetMatches: boolean;
  chatted: boolean;
  shortlistedTwoInTerritory: boolean;
  repeatedSiteVisits: boolean;
  noReplyOver7Days: boolean;
  budgetMismatch: boolean;
  /** Whole weeks of inactivity after the first 7 days. */
  inactiveWeeks: number;
  closed: "BOOKED" | "LOST" | "NOT_INTERESTED" | null;
};

export type LeadTemperatureLabel = "HOT" | "WARM" | "COLD" | "CLOSED";

export type LeadScore = {
  score: number;
  temperature: LeadTemperatureLabel;
};

const BASE = 8;

/**
 * Point values are a product choice so the published bands
 * (Hot 70–100, Warm 40–69, Cold 0–39) match the signals in the brief.
 */
export const LEAD_POINTS = {
  claimedDeal: 35,
  bookedVisit: 22,
  startedLoan: 22,
  downloadedPriceSheet: 12,
  budgetMatches: 12,
  chatted: 18,
  shortlistedTwoInTerritory: 14,
  repeatedSiteVisits: 16,
  noReplyOver7Days: -18,
  budgetMismatch: -12,
  inactiveWeek: -6,
  inactiveWeekCap: -24,
} as const;

export function scoreLead(signals: LeadSignals): LeadScore {
  if (signals.closed) {
    const raw = clamp(rawScore({ ...signals, closed: null }));
    return { score: raw, temperature: "CLOSED" };
  }
  const score = clamp(rawScore(signals));
  return { score, temperature: temperatureFor(score) };
}

function rawScore(signals: LeadSignals): number {
  let score = BASE;
  if (signals.claimedDeal) score += LEAD_POINTS.claimedDeal;
  if (signals.bookedVisit) score += LEAD_POINTS.bookedVisit;
  if (signals.startedLoan) score += LEAD_POINTS.startedLoan;
  if (signals.downloadedPriceSheet) score += LEAD_POINTS.downloadedPriceSheet;
  if (signals.budgetMatches) score += LEAD_POINTS.budgetMatches;
  if (signals.chatted) score += LEAD_POINTS.chatted;
  if (signals.shortlistedTwoInTerritory) score += LEAD_POINTS.shortlistedTwoInTerritory;
  if (signals.repeatedSiteVisits) score += LEAD_POINTS.repeatedSiteVisits;
  if (signals.noReplyOver7Days) score += LEAD_POINTS.noReplyOver7Days;
  if (signals.budgetMismatch) score += LEAD_POINTS.budgetMismatch;
  const decay = Math.max(
    LEAD_POINTS.inactiveWeekCap,
    LEAD_POINTS.inactiveWeek * Math.max(0, signals.inactiveWeeks),
  );
  score += decay;
  const engaged =
    signals.claimedDeal ||
    signals.bookedVisit ||
    signals.startedLoan ||
    signals.downloadedPriceSheet ||
    signals.chatted ||
    signals.shortlistedTwoInTerritory ||
    signals.repeatedSiteVisits;
  if (!engaged) score -= 8;
  return score;
}

function temperatureFor(score: number): Exclude<LeadTemperatureLabel, "CLOSED"> {
  if (score >= 70) return "HOT";
  if (score >= 40) return "WARM";
  return "COLD";
}

function clamp(score: number): number {
  return Math.min(100, Math.max(0, Math.round(score)));
}

export function emptySignals(): LeadSignals {
  return {
    claimedDeal: false,
    bookedVisit: false,
    startedLoan: false,
    downloadedPriceSheet: false,
    budgetMatches: false,
    chatted: false,
    shortlistedTwoInTerritory: false,
    repeatedSiteVisits: false,
    noReplyOver7Days: false,
    budgetMismatch: false,
    inactiveWeeks: 0,
    closed: null,
  };
}

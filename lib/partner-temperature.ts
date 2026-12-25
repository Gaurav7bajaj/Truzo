export type TemperatureSignals = {
  claimedDeal: boolean;
  bookedVisit: boolean;
  startedLoan: boolean;
  chatted: boolean;
  shortlisted: boolean;
  visited: boolean;
  enquiryCount: number;
  silentDays: number;
};

export type PartnerTemperature = "HOT" | "WARM" | "COLD";

/** Portal temperature from the partner brief. Recalculate on every lead event. */
export function computePartnerTemperature(signals: TemperatureSignals): PartnerTemperature {
  if (signals.claimedDeal || signals.bookedVisit || signals.startedLoan) return "HOT";
  if (signals.silentDays >= 7 || signals.enquiryCount <= 1) {
    if (signals.chatted || signals.shortlisted || signals.visited) return "WARM";
    return "COLD";
  }
  if (signals.chatted || signals.shortlisted || signals.visited) return "WARM";
  return "COLD";
}

export function temperatureDefinition(temperature: PartnerTemperature): string {
  if (temperature === "HOT") return "Claimed a deal, booked a visit, or started a loan.";
  if (temperature === "WARM") return "Chatted, shortlisted, or visited.";
  return "A single enquiry, or silent for 7+ days.";
}

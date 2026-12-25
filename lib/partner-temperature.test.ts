import { describe, expect, it } from "vitest";
import { computePartnerTemperature } from "./partner-temperature";

const base = {
  claimedDeal: false,
  bookedVisit: false,
  startedLoan: false,
  chatted: false,
  shortlisted: false,
  visited: false,
  enquiryCount: 2,
  silentDays: 1,
};

describe("computePartnerTemperature", () => {
  it("marks claimed deals, booked visits and started loans as hot", () => {
    expect(computePartnerTemperature({ ...base, claimedDeal: true })).toBe("HOT");
    expect(computePartnerTemperature({ ...base, bookedVisit: true })).toBe("HOT");
    expect(computePartnerTemperature({ ...base, startedLoan: true })).toBe("HOT");
  });

  it("marks chats, shortlists and visits as warm", () => {
    expect(computePartnerTemperature({ ...base, chatted: true })).toBe("WARM");
  });

  it("marks a single enquiry or a week of silence as cold", () => {
    expect(computePartnerTemperature({ ...base, enquiryCount: 1 })).toBe("COLD");
    expect(computePartnerTemperature({ ...base, silentDays: 8, enquiryCount: 3 })).toBe("COLD");
  });
});

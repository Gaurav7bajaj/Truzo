import { describe, expect, it } from "vitest";
import { chooseAreaBroker, coversPlace, estimateMonthlyLeads } from "./partner-routing";

const place = { localitySlug: "delhi-pitampura", zoneSlug: "north-west-delhi", citySlug: "delhi" };

describe("chooseAreaBroker", () => {
  it("does not route leads to a broker whose KYC is incomplete", () => {
    expect(
      coversPlace(
        {
          id: "pending",
          kycComplete: false,
          responseMinutesAvg: 2,
          openLeads: 0,
          areas: [{ level: "LOCALITY", refKey: "delhi-pitampura" }],
        },
        place,
      ),
    ).toBe(0);
  });

  it("prefers the most specific verified broker, then response and load", () => {
    const chosen = chooseAreaBroker(
      [
        {
          id: "city",
          kycComplete: true,
          responseMinutesAvg: 1,
          openLeads: 0,
          areas: [{ level: "CITY", refKey: "delhi" }],
        },
        {
          id: "local-slow",
          kycComplete: true,
          responseMinutesAvg: 12,
          openLeads: 1,
          areas: [{ level: "LOCALITY", refKey: "delhi-pitampura" }],
        },
        {
          id: "local-fast",
          kycComplete: true,
          responseMinutesAvg: 4,
          openLeads: 3,
          areas: [{ level: "LOCALITY", refKey: "delhi-pitampura" }],
        },
      ],
      place,
    );
    expect(chosen).toBe("local-fast");
  });

  it("estimates monthly leads from the last 90 days", () => {
    expect(estimateMonthlyLeads(90)).toBe(30);
  });
});

import { describe, expect, it } from "vitest";
import { emptySignals, scoreLead } from "./leadScoring";

describe("scoreLead", () => {
  it("marks a deal claim with a visit and a matching budget as hot", () => {
    const result = scoreLead({
      ...emptySignals(),
      claimedDeal: true,
      bookedVisit: true,
      budgetMatches: true,
    });
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.temperature).toBe("HOT");
  });

  it("marks a chat plus two shortlists as warm", () => {
    const result = scoreLead({
      ...emptySignals(),
      chatted: true,
      shortlistedTwoInTerritory: true,
    });
    expect(result.score).toBeGreaterThanOrEqual(40);
    expect(result.score).toBeLessThan(70);
    expect(result.temperature).toBe("WARM");
  });

  it("marks a silent single enquiry as cold", () => {
    const result = scoreLead({
      ...emptySignals(),
      noReplyOver7Days: true,
    });
    expect(result.temperature).toBe("COLD");
    expect(result.score).toBeLessThan(40);
  });

  it("decays with inactivity and closes booked leads", () => {
    const quiet = scoreLead({ ...emptySignals(), chatted: true, inactiveWeeks: 4 });
    const fresh = scoreLead({ ...emptySignals(), chatted: true });
    expect(quiet.score).toBeLessThan(fresh.score);

    const booked = scoreLead({
      ...emptySignals(),
      claimedDeal: true,
      bookedVisit: true,
      closed: "BOOKED",
    });
    expect(booked.temperature).toBe("CLOSED");
  });
});

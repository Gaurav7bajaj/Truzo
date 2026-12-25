import { describe, expect, it } from "vitest";
import { dealMeter, dealWriteSchema, effectiveValue, nextDealStatus, savingsAmount } from "./deals";

describe("deal expiry", () => {
  const startsAt = new Date("2026-12-01T00:00:00.000Z");
  const endsAt = new Date("2026-12-19T18:30:00.000Z");

  it("moves a live deal to ended at endsAt and promotes a scheduled deal when it starts", () => {
    expect(nextDealStatus({ status: "LIVE", startsAt, endsAt }, new Date("2026-12-19T18:30:00.000Z"))).toBe("ENDED");
    expect(nextDealStatus({ status: "SCHEDULED", startsAt, endsAt }, new Date("2026-12-10T00:00:00.000Z"))).toBe(
      "LIVE",
    );
    expect(nextDealStatus({ status: "PAUSED", startsAt, endsAt }, endsAt)).toBe("ENDED");
    expect(nextDealStatus({ status: "DRAFT", startsAt, endsAt }, endsAt)).toBe("DRAFT");
  });
});

describe("deal value", () => {
  it("requires reference price, deal price, and a real window", () => {
    expect(
      dealWriteSchema.safeParse({
        referencePrice: 1_50_00_000,
        dealPrice: 1_41_50_000,
        startsAt: new Date("2026-12-18T00:00:00.000Z"),
        endsAt: new Date("2026-12-19T18:30:00.000Z"),
        waivedCharges: 2_00_000,
        giftValue: 1_50_000,
      }).success,
    ).toBe(true);
    expect(
      dealWriteSchema.safeParse({
        referencePrice: 100,
        dealPrice: 90,
        startsAt: new Date("2026-12-19T00:00:00.000Z"),
        endsAt: new Date("2026-12-18T00:00:00.000Z"),
      }).success,
    ).toBe(false);
  });

  it("computes effective value, savings, and the deal meter", () => {
    expect(effectiveValue({ dealPrice: 1_41_50_000, waivedCharges: 2_00_000, giftValue: 1_50_000 })).toBe(1_38_00_000);
    expect(savingsAmount(1_50_00_000, 1_41_50_000)).toBe(8_50_000);
    expect(dealMeter(9000, 10000)).toBe("GREAT");
    expect(dealMeter(9800, 10000)).toBe("GOOD");
    expect(dealMeter(11000, 10000)).toBe("FAIR");
  });
});

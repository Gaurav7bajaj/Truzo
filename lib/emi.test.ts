import { describe, expect, it } from "vitest";
import { calculateEmi, roundRupee } from "./emi";

describe("calculateEmi", () => {
  it("uses the standard reducing-balance formula", () => {
    const result = calculateEmi(50_00_000, 8.5, 20);
    expect(result.months).toBe(240);
    expect(roundRupee(result.emi)).toBe(43391);
    expect(result.totalPayable).toBeCloseTo(result.emi * 240, 6);
    expect(result.totalInterest).toBeCloseTo(result.totalPayable - 50_00_000, 6);
  });

  it("divides principal evenly when the rate is zero", () => {
    const result = calculateEmi(12_00_000, 0, 10);
    expect(result.emi).toBe(10_000);
    expect(result.totalInterest).toBe(0);
  });

  it("rises when the interest rate rises", () => {
    const low = calculateEmi(80_00_000, 8.1, 20);
    const high = calculateEmi(80_00_000, 9.5, 20);
    expect(high.emi).toBeGreaterThan(low.emi);
  });
});

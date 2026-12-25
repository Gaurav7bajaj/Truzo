import { describe, expect, it } from "vitest";
import { formatAreaRange, formatBhkList, formatDealPrice, formatDealSavings, formatINR, formatIndianInteger, formatPhone, spokenDealPrice } from "./format";

describe("formatINR", () => {
  it("formats crores, lakhs, and the remainder with Indian grouping", () => {
    expect(formatINR(85_00_000)).toBe("₹85 L");
    expect(formatINR(1_25_00_000)).toBe("₹1.25 Cr");
    expect(formatINR(2_45_000)).toBe("₹2,45,000");
    expect(formatINR(1_00_00_000)).toBe("₹1 Cr");
    expect(formatINR(1_00_000)).toBe("₹1,00,000");
    expect(formatINR(10_00_000)).toBe("₹10 L");
    expect(formatINR(99_999)).toBe("₹99,999");
    expect(formatINR(0)).toBe("₹0");
    expect(formatINR(-85_00_000)).toBe("-₹85 L");
  });
});

describe("formatDealPrice", () => {
  it("uses lakh from ₹1 L and compact savings", () => {
    expect(formatDealPrice(70_80_000)).toBe("₹70.8 L");
    expect(formatDealPrice(1_07_00_000)).toBe("₹1.07 Cr");
    expect(formatDealPrice(7_00_000)).toBe("₹7 L");
    expect(formatDealPrice(3_50_000)).toBe("₹3.5 L");
    expect(formatDealSavings(7_00_000)).toBe("–₹7 L");
    expect(spokenDealPrice(1_07_00_000)).toBe("₹1.07 crore");
    expect(spokenDealPrice(7_00_000)).toBe("₹7 lakh");
  });
});

describe("formatIndianInteger", () => {
  it("groups the last three digits, then pairs", () => {
    expect(formatIndianInteger(245000)).toBe("2,45,000");
    expect(formatIndianInteger(1234567)).toBe("12,34,567");
    expect(formatIndianInteger(1000)).toBe("1,000");
  });
});

describe("area and phone", () => {
  it("formats carpet ranges and Indian mobiles", () => {
    expect(formatAreaRange(1418, 4190)).toBe("1,418–4,190 sq.ft.");
    expect(formatBhkList([4, 2, 3, 3])).toBe("2, 3, 4 BHK");
    expect(formatPhone("+919000001234")).toBe("+91 90000 01234");
  });
});

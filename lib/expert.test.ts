import { describe, expect, it } from "vitest";
import { expertIdForLocality } from "./expert";

describe("expert lookup by locality", () => {
  const locality = { primaryExpertId: "rohit", luxuryExpertId: "kabir" };

  it("returns the locality expert for a standard home", () => {
    expect(expertIdForLocality(locality, false)).toBe("rohit");
  });

  it("returns the luxury-certified expert for a luxury home", () => {
    expect(expertIdForLocality(locality, true)).toBe("kabir");
  });

  it("falls back to the locality expert when no luxury expert is assigned", () => {
    expect(expertIdForLocality({ primaryExpertId: "dev", luxuryExpertId: null }, true)).toBe("dev");
  });
});

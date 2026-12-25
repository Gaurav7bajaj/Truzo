import { describe, expect, it } from "vitest";
import {
  assertPartnerSafe,
  leadOwnedBy,
  maskAadhaarLast4,
  maskPan,
  maskPhone,
  partnerLeadDto,
} from "./partner-privacy";

describe("partner privacy", () => {
  it("masks a client phone and never returns the full number", () => {
    expect(maskPhone("+919000001234")).toBe("+91 90000 0xx 34");
    expect(maskPhone("+919000001234")).not.toContain("1234");
  });

  it("shows PAN and Aadhaar only in masked form", () => {
    expect(maskPan("ABCDE1234F")).toBe("ABC··1234F");
    expect(maskAadhaarLast4("4321")).toBe("XXXX XXXX 4321");
  });

  it("builds a lead payload with document statuses only", () => {
    const dto = partnerLeadDto({
      id: "lead-1",
      clientName: "Asha Verma",
      phone: "+919811112234",
      projectName: "Vihaan Pitampura One",
      projectSlug: "vihaan-pitampura-one",
      temperature: "HOT",
      stage: "VISIT_SCHEDULED",
      nextStep: "Confirm Saturday visit",
      nextFollowUpAt: null,
      documents: { AADHAAR: "SUBMITTED", PAN: "IN_REVIEW" },
    });
    expect(dto.maskedPhone).toBe("+91 98111 1xx 34");
    expect(dto.documents.AADHAAR).toBe("SUBMITTED");
    expect(JSON.stringify(dto)).not.toContain("9811112234");
    expect(JSON.stringify(dto)).not.toMatch(/https?:\/\//);
    assertPartnerSafe(dto);
  });

  it("rejects a payload that leaks a full phone or document URL", () => {
    expect(() => assertPartnerSafe({ phone: "+919811112234" })).toThrow(/Private field/);
    expect(() => assertPartnerSafe({ note: "https://files.example/aadhaar.pdf" })).toThrow(/Private value/);
  });

  it("scopes a lead to the logged-in broker", () => {
    expect(leadOwnedBy("broker-a", { brokerId: "broker-a" })).toBe(true);
    expect(leadOwnedBy("broker-a", { brokerId: "broker-b" })).toBe(false);
    expect(leadOwnedBy("broker-a", null)).toBe(false);
  });
});

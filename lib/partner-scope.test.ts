import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { getOwnedLead, listPartnerLeads } from "./partner-data";

const prisma = new PrismaClient();

describe("partner lead scope", () => {
  it("returns only the logged-in broker's leads and never another broker's lead", async () => {
    const rohit = await prisma.broker.findFirst({ where: { partnerCode: "TRZ-P-0042" } });
    const other = await prisma.broker.findFirst({ where: { partnerCode: "TRZ-P-0043" } });
    expect(rohit).toBeTruthy();
    expect(other).toBeTruthy();
    if (!rohit || !other) return;

    const rows = await listPartnerLeads(rohit.id);
    expect(rows.length).toBe(24);
    expect(rows.every((row) => row.maskedPhone.includes("xx"))).toBe(true);
    expect(JSON.stringify(rows)).not.toMatch(/\+91\d{10}/);

    const foreign = await prisma.lead.findFirst({ where: { brokerId: { not: rohit.id } } });
    expect(foreign).toBeTruthy();
    if (!foreign) return;
    const leaked = await getOwnedLead(rohit.id, foreign.id);
    expect(leaked).toBeNull();

    const own = await prisma.lead.findFirst({ where: { brokerId: rohit.id } });
    expect(own).toBeTruthy();
    if (!own) return;
    const stolen = await getOwnedLead(other.id, own.id);
    expect(stolen).toBeNull();
  });

  it("stores Aadhaar only as the last 4 digits", async () => {
    const docs = await prisma.kycDocument.findMany({
      where: { broker: { partnerCode: "TRZ-P-0042" }, kind: { in: ["AADHAAR_FRONT", "AADHAAR_BACK"] } },
    });
    expect(docs.length).toBeGreaterThan(0);
    for (const doc of docs) {
      expect(doc.aadhaarLast4).toMatch(/^\d{4}$/);
      expect(JSON.stringify(doc)).not.toMatch(/\d{12}/);
    }
    const broker = await prisma.broker.findFirst({ where: { partnerCode: "TRZ-P-0042" } });
    expect(broker?.aadhaarMasked).toBe("XXXX XXXX 4321");
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

import { existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient, type ClientDocStatus, type LeadStage, type LeadTemperature } from "@prisma/client";
import { encryptSecret } from "../lib/partner-crypto";

const seededDatabase = path.join(process.cwd(), "prisma", "dev.db");
if (existsSync(seededDatabase) && (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:"))) {
  process.env.DATABASE_URL = `file:${seededDatabase.replaceAll("\\", "/")}`;
}

const prisma = new PrismaClient();

const CLIENTS = [
  ["Asha Verma", "HOT", "VISIT_SCHEDULED", "Confirm Saturday visit"],
  ["Kabir Sethi", "HOT", "NEGOTIATION", "Send revised payment plan"],
  ["Meera Iyer", "HOT", "TOKEN", "Collect token receipt"],
  ["Rohan Kapoor", "HOT", "LOAN", "Follow up with the bank"],
  ["Sana Qureshi", "HOT", "VISIT_DONE", "Share shortlist after visit"],
  ["Dev Malhotra", "HOT", "CONTACTED", "Call after office hours"],
  ["Nisha Arora", "HOT", "NEW", "Accept the new lead"],
  ["Arjun Bedi", "WARM", "CONTACTED", "Send brochure"],
  ["Pooja Shah", "WARM", "VISIT_SCHEDULED", "Share pickup details"],
  ["Vikram Rao", "WARM", "NEGOTIATION", "Answer floor-plan questions"],
  ["Ananya Bose", "WARM", "CONTACTED", "WhatsApp the deal card"],
  ["Rahul Jain", "WARM", "VISIT_DONE", "Log visit feedback"],
  ["Ishita Menon", "WARM", "NEW", "First call today"],
  ["Farhan Ali", "WARM", "CONTACTED", "Check budget fit"],
  ["Neha Gupta", "WARM", "VISIT_SCHEDULED", "Confirm video visit"],
  ["Aditya Nair", "WARM", "NEGOTIATION", "Send cost sheet"],
  ["Simran Kaur", "COLD", "NEW", "Re-open the enquiry"],
  ["Karan Mehta", "COLD", "CONTACTED", "Nudge after a week"],
  ["Ritu Saxena", "COLD", "NEW", "Send a short note"],
  ["Mohit Bansal", "COLD", "LOST", "Closed — budget mismatch"],
  ["Divya Pillai", "COLD", "CONTACTED", "Share a lower ticket home"],
  ["Yash Chopra", "COLD", "NEW", "Waiting on a reply"],
  ["Tara Dsouza", "COLD", "CONTACTED", "Follow up next week"],
  ["Imran Sheikh", "COLD", "NEW", "Single enquiry, no reply"],
] as const;

const DOC_CYCLE: ClientDocStatus[][] = [
  ["SUBMITTED", "SUBMITTED", "IN_REVIEW", "PENDING", "SUBMITTED"],
  ["SUBMITTED", "IN_REVIEW", "PENDING", "PENDING", "IN_REVIEW"],
  ["IN_REVIEW", "SUBMITTED", "SUBMITTED", "IN_REVIEW", "PENDING"],
  ["PENDING", "PENDING", "PENDING", "PENDING", "PENDING"],
  ["SUBMITTED", "SUBMITTED", "SUBMITTED", "SUBMITTED", "SUBMITTED"],
];

const PROJECT_SLUGS = [
  "vihaan-pitampura-one",
  "crest-rohini-sector-24-3-delhi",
  "willow-civil-lines-13-delhi",
  "grove-janakpuri-19-delhi",
  "vihaan-shalimar",
  "haven-rajouri-garden-20-delhi",
  "amber-model-town-14-delhi",
  "vista-paschim-vihar-21-delhi",
];

async function upsertBroker(input: {
  name: string;
  phone: string;
  email: string;
  partnerCode: string;
  kycComplete: boolean;
  kycStatus: string;
}) {
  const user = await prisma.user.upsert({
    where: { phone: input.phone },
    update: { name: input.name, email: input.email, role: "BROKER" },
    create: { name: input.name, phone: input.phone, email: input.email, role: "BROKER", isSample: true },
  });
  const broker = await prisma.broker.upsert({
    where: { userId: user.id },
    update: {
      partnerCode: input.partnerCode,
      kycComplete: input.kycComplete,
      kycStatus: input.kycStatus,
      agency: "Malhotra Homes",
      officeAddress: "A-14, Netaji Subhash Place, Pitampura, Delhi",
      reraAgentNo: input.kycComplete ? "DLRERA2026A0457" : "PENDING",
      reraState: "Delhi",
      experienceYears: 11,
      languages: ["Hindi", "English", "Punjabi"],
      panMasked: input.kycComplete ? "ABC··1234F" : null,
      aadhaarMasked: input.kycComplete ? "XXXX XXXX 4321" : null,
      managerName: "Priya Sharma",
      managerPhone: "+91 90000 01888",
      managerHours: "Mon–Sat, 9:30–18:30",
      monthlyTarget: 80_000_000,
      commissionRate: 2,
      bio: "North and west Delhi partner.",
    },
    create: {
      userId: user.id,
      partnerCode: input.partnerCode,
      kycComplete: input.kycComplete,
      kycStatus: input.kycStatus,
      agency: input.kycComplete ? "Malhotra Homes" : "Arora Advisors",
      officeAddress: "Delhi",
      reraAgentNo: input.kycComplete ? "DLRERA2026A0457" : "PENDING",
      reraState: "Delhi",
      experienceYears: input.kycComplete ? 11 : 3,
      languages: ["Hindi", "English"],
      panMasked: input.kycComplete ? "ABC··1234F" : null,
      aadhaarMasked: input.kycComplete ? "XXXX XXXX 4321" : null,
      managerName: "Priya Sharma",
      managerPhone: "+91 90000 01888",
      managerHours: "Mon–Sat, 9:30–18:30",
      monthlyTarget: 80_000_000,
      commissionRate: 2,
      bio: "Partner profile.",
      isSample: true,
    },
  });
  if (input.kycComplete) {
    await prisma.broker.update({
      where: { id: broker.id },
      data: { panMasked: "ABC··1234F", pan: null },
    });
  }
  return { user, broker };
}

async function main() {
  const projectCount = await prisma.project.count();
  console.log(`Partner seed starting with ${projectCount} projects`);
  const rohit = await upsertBroker({
    name: "Rohit Malhotra",
    phone: "+919000004242",
    email: "rohit.partner@example.com",
    partnerCode: "TRZ-P-0042",
    kycComplete: true,
    kycStatus: "VERIFIED",
  });
  const pending = await upsertBroker({
    name: "Neelam Arora",
    phone: "+919000004243",
    email: "neelam.partner@example.com",
    partnerCode: "TRZ-P-0043",
    kycComplete: false,
    kycStatus: "IN_REVIEW",
  });

  await prisma.brokerArea.deleteMany({ where: { brokerId: { in: [rohit.broker.id, pending.broker.id] } } });
  await prisma.brokerArea.createMany({
    data: [
      { brokerId: rohit.broker.id, level: "ZONE", refKey: "north-delhi", label: "North Delhi", isSample: true },
      { brokerId: rohit.broker.id, level: "ZONE", refKey: "north-west-delhi", label: "North West Delhi", isSample: true },
      { brokerId: rohit.broker.id, level: "ZONE", refKey: "west-delhi", label: "West Delhi", isSample: true },
      { brokerId: pending.broker.id, level: "ZONE", refKey: "south-delhi", label: "South Delhi", isSample: true },
    ],
  });

  await prisma.bankAccount.upsert({
    where: { brokerId: rohit.broker.id },
    update: { bankName: "HDFC Bank", last4: "4417", accountEncrypted: encryptSecret("5010004417") },
    create: {
      brokerId: rohit.broker.id,
      bankName: "HDFC Bank",
      last4: "4417",
      accountEncrypted: encryptSecret("5010004417"),
      ifscEncrypted: encryptSecret("HDFC0001234"),
      isSample: true,
    },
  });

  for (const kind of ["PAN", "AADHAAR_FRONT", "AADHAAR_BACK", "RERA", "CHEQUE"] as const) {
    await prisma.kycDocument.upsert({
      where: { brokerId_kind: { brokerId: rohit.broker.id, kind } },
      update: {
        status: "VERIFIED",
        panMasked: kind === "PAN" ? "ABC··1234F" : null,
        aadhaarLast4: kind.startsWith("AADHAAR") ? "4321" : null,
      },
      create: {
        brokerId: rohit.broker.id,
        kind,
        status: "VERIFIED",
        panMasked: kind === "PAN" ? "ABC··1234F" : null,
        aadhaarLast4: kind.startsWith("AADHAAR") ? "4321" : null,
        isSample: true,
      },
    });
  }
  await prisma.kycDocument.upsert({
    where: { brokerId_kind: { brokerId: pending.broker.id, kind: "PAN" } },
    update: { status: "IN_REVIEW", panMasked: "PQR··7788K" },
    create: { brokerId: pending.broker.id, kind: "PAN", status: "IN_REVIEW", panMasked: "PQR··7788K", isSample: true },
  });

  const oldBuyers = await prisma.user.findMany({ where: { email: { endsWith: "@portal.truzo.local" } }, select: { id: true } });
  if (oldBuyers.length) {
    await prisma.lead.deleteMany({ where: { buyerId: { in: oldBuyers.map((item) => item.id) } } });
    await prisma.user.deleteMany({ where: { id: { in: oldBuyers.map((item) => item.id) } } });
  }
  await prisma.commission.deleteMany({ where: { brokerId: rohit.broker.id, isSample: true } });
  await prisma.notification.deleteMany({ where: { userId: rohit.user.id, isSample: true } });
  await prisma.referralLink.deleteMany({ where: { brokerId: rohit.broker.id } });

  const named = await prisma.project.findMany({ where: { slug: { in: [...PROJECT_SLUGS] } } });
  const projects = named.length > 0 ? named : await prisma.project.findMany({ orderBy: { name: "asc" }, take: 8 });
  const bySlug = new Map(projects.map((project) => [project.slug, project]));
  const now = new Date();

  for (const [index, client] of CLIENTS.entries()) {
    const [name, temperature, stage, nextAction] = client;
    const phone = `+91910000${String(1200 + index).padStart(4, "0")}`;
    const buyer = await prisma.user.create({
      data: {
        name,
        phone,
        email: `client-${index + 1}@portal.truzo.local`,
        role: "BUYER",
        isSample: true,
      },
    });
    const project = bySlug.get(PROJECT_SLUGS[index % PROJECT_SLUGS.length]) ?? projects[0];
    if (!project) {
      const total = await prisma.project.count();
      throw new Error(`Seed projects are missing. Found ${total} projects.`);
    }
    const assignedAt = index === 6 ? new Date(now.getTime() - 3 * 60_000) : new Date(now.getTime() - (index + 2) * 3_600_000);
    const lead = await prisma.lead.create({
      data: {
        buyerId: buyer.id,
        projectId: project.id,
        brokerId: rohit.broker.id,
        firstAttributedBrokerId: rohit.broker.id,
        attributedAt: assignedAt,
        source: temperature === "HOT" ? "DEAL_CLAIM" : "ENQUIRY",
        temperature: temperature as LeadTemperature,
        stage: stage as LeadStage,
        nextAction,
        nextFollowUpAt: new Date(now.getTime() + (index - 4) * 3_600_000),
        assignedAt,
        acceptedAt: index === 6 ? null : assignedAt,
        notes: index < 3 ? "Prefers a weekend visit." : null,
        lostReason: stage === "LOST" ? "Budget mismatch" : null,
        isSample: true,
      },
    });
    const statuses = DOC_CYCLE[index % DOC_CYCLE.length];
    await prisma.clientDocument.createMany({
      data: (["AADHAAR", "PAN", "INCOME", "BANK", "PHOTO"] as const).map((kind, docIndex) => ({
        leadId: lead.id,
        kind,
        status: statuses[docIndex],
        isSample: true,
      })),
    });
    await prisma.leadEvent.create({
      data: { leadId: lead.id, type: "ENQUIRY", payload: { channel: "portal-seed" }, isSample: true },
    });
    if (temperature === "HOT") {
      await prisma.leadEvent.create({
        data: { leadId: lead.id, type: "DEAL_CLAIMED", payload: { project: project.slug }, isSample: true },
      });
    }
    if (temperature === "WARM") {
      await prisma.leadEvent.create({
        data: { leadId: lead.id, type: "CHAT", payload: { channel: "portal-seed" }, isSample: true },
      });
    }
  }

  const leads = await prisma.lead.findMany({
    where: { brokerId: rohit.broker.id, isSample: true },
    include: { buyer: true, project: true },
    orderBy: { createdAt: "asc" },
  });

  const visitSlots = [
    { dayOffset: 0, hour: 11, status: "CONFIRMED" as const, mode: "IN_PERSON" as const },
    { dayOffset: 0, hour: 16, status: "REQUESTED" as const, mode: "VIDEO" as const },
    { dayOffset: 1, hour: 12, status: "CONFIRMED" as const, mode: "IN_PERSON" as const },
    { dayOffset: 2, hour: 15, status: "RESCHEDULED" as const, mode: "IN_PERSON" as const },
    { dayOffset: 8, hour: 11, status: "CONFIRMED" as const, mode: "IN_PERSON" as const },
    { dayOffset: 12, hour: 17, status: "REQUESTED" as const, mode: "VIDEO" as const },
  ];
  for (const [index, slot] of visitSlots.entries()) {
    const lead = leads[index];
    if (!lead) continue;
    const start = new Date(now);
    start.setDate(start.getDate() + slot.dayOffset);
    start.setHours(slot.hour, 0, 0, 0);
    await prisma.siteVisit.create({
      data: {
        leadId: lead.id,
        slotStart: start,
        slotEnd: new Date(start.getTime() + 60 * 60_000),
        mode: slot.mode,
        pickup: slot.mode === "IN_PERSON",
        status: slot.status,
        isSample: true,
      },
    });
  }

  const bookings = [
    { client: "Asha Verma", project: "Vihaan Pitampura One", sale: 19_200_000, amount: 384_000, status: "EXPECTED" as const },
    { client: "Kabir Sethi", project: "Crest Rohini Sector 24 3", sale: 21_000_000, amount: 420_000, status: "PAID" as const },
    { client: "Meera Iyer", project: "Willow Civil Lines 13", sale: 18_200_000, amount: 364_000, status: "PAID" as const },
  ];
  // 1.92 + 2.10 + 1.82 = 5.84 Cr. Paid this month is topped up below to ₹7.4 L.
  for (const booking of bookings) {
    await prisma.commission.create({
      data: {
        brokerId: rohit.broker.id,
        clientName: booking.client,
        projectName: booking.project,
        saleValue: booking.sale,
        ratePercent: 2,
        amount: booking.amount,
        status: booking.status,
        paidAt: booking.status === "PAID" ? new Date(now.getFullYear(), now.getMonth(), 8) : null,
        utr: booking.status === "PAID" ? "UTR2408RZ" : null,
        bookedAt: new Date(now.getFullYear(), now.getMonth(), 6),
        isSample: true,
      },
    });
  }
  // Paid this month target ₹7.4 L: 4.20 + 3.64 = 7.84, adjust second payouts.
  await prisma.commission.updateMany({
    where: { brokerId: rohit.broker.id, clientName: "Kabir Sethi", isSample: true },
    data: { amount: 376_000 },
  });
  // 376000 + 364000 = 740000.

  const olderPaid = 3_860_000 - 740_000;
  await prisma.commission.create({
    data: {
      brokerId: rohit.broker.id,
      clientName: "Earlier bookings",
      projectName: "North Delhi portfolio",
      saleValue: 156_000_000,
      ratePercent: 2,
      amount: olderPaid,
      status: "PAID",
      paidAt: new Date(now.getFullYear(), 2, 18),
      utr: "UTR1803RZ",
      bookedAt: new Date(now.getFullYear(), 2, 12),
      isSample: true,
    },
  });
  await prisma.commission.create({
    data: {
      brokerId: rohit.broker.id,
      clientName: "Sana Qureshi",
      projectName: "Grove Janakpuri 19",
      saleValue: 19_700_000,
      ratePercent: 2,
      amount: 394_000,
      status: "DUE_AFTER_ATS",
      bookedAt: new Date(now.getFullYear(), now.getMonth() - 1, 22),
      isSample: true,
    },
  });
  await prisma.commission.updateMany({
    where: { brokerId: rohit.broker.id, clientName: "Sana Qureshi", isSample: true },
    data: { amount: 394_000 },
  });

  for (const slug of PROJECT_SLUGS.slice(0, 4)) {
    const project = bySlug.get(slug);
    if (!project) continue;
    await prisma.referralLink.create({
      data: {
        brokerId: rohit.broker.id,
        projectId: project.id,
        code: `TRZP0042-${project.slug}`.slice(0, 40),
        isSample: true,
      },
    });
  }

  await prisma.notification.createMany({
    data: [
      { userId: rohit.user.id, title: "New lead", body: "Nisha Arora enquired about Vihaan Pitampura One.", href: "/partner/leads", isSample: true },
      { userId: rohit.user.id, title: "Visit confirmed", body: "Asha Verma confirmed today’s site visit.", href: "/partner/visits", isSample: true },
      { userId: rohit.user.id, title: "Document submitted", body: "A client uploaded PAN for review.", href: "/partner/leads", isSample: true },
      { userId: rohit.user.id, title: "Payout sent", body: "₹3.76 L was paid. UTR UTR2408RZ.", href: "/partner/earnings", isSample: true },
    ],
  });

  console.log("Partner portal seed ready for Rohit Malhotra +91 90000 04242");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

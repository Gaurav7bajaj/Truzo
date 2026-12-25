"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { prisma } from "@/lib/db";
import { normalizeIdentifier } from "@/lib/phone";
import { ensureBuyer, leadForProject } from "@/lib/project-lead";
import { formatIndianInteger } from "@/lib/format";
import { allInclusive, bookingAmount, componentValue } from "@/lib/price-math";
import { attachWheelWin } from "@/lib/wheel";

const visitSchema = z.object({
  slug: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(10).max(16),
  email: z.string().trim().email(),
  date: z.string().min(1),
  slot: z.string().min(1),
  mode: z.enum(["IN_PERSON", "VIDEO"]),
});

export async function bookProjectVisit(input: z.infer<typeof visitSchema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = visitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please complete every field." };

  const project = await prisma.project.findUnique({ where: { slug: parsed.data.slug } });
  if (!project) return { ok: false, error: "This home is no longer listed." };

  const buyer = await ensureBuyer(parsed.data.name, parsed.data.phone);
  if (!buyer.ok) return buyer;
  if (parsed.data.email) {
    await prisma.user.update({ where: { id: buyer.buyer.id }, data: { email: parsed.data.email } }).catch(() => undefined);
  }

  const lead = await leadForProject(buyer.buyer.id, project.id, "VISIT");
  if (!lead) return { ok: false, error: "The desk is unavailable just now." };

  const hour = parsed.data.slot === "Afternoon" ? 14 : parsed.data.slot === "Evening" ? 17 : 11;
  const slotStart = new Date(`${parsed.data.date}T${String(hour).padStart(2, "0")}:00:00+05:30`);
  const slotEnd = new Date(slotStart.getTime() + 60 * 60 * 1000);

  const sessionId = await buyerIdFromSession();
  await prisma.$transaction(async (tx) => {
    await tx.siteVisit.create({
      data: {
        leadId: lead.id,
        slotStart,
        slotEnd,
        mode: parsed.data.mode,
        status: "REQUESTED",
      },
    });
    await tx.lead.update({ where: { id: lead.id }, data: { stage: "VISIT_SCHEDULED", source: "VISIT" } });
    await tx.leadEvent.create({
      data: {
        leadId: lead.id,
        type: "VISIT",
        actorId: buyer.buyer.id,
        payload: { date: parsed.data.date, slot: parsed.data.slot, mode: parsed.data.mode, email: parsed.data.email },
      },
    });
    if (sessionId === buyer.buyer.id) await attachWheelWin(tx, sessionId, { leadId: lead.id });
  });
  if (sessionId === buyer.buyer.id) revalidatePath("/account");
  revalidatePath("/account/visits");
  return { ok: true };
}

export async function startProjectLoan(slug: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const buyerId = await buyerIdFromSession();
  if (!buyerId) return { ok: false, error: "Sign in to start a loan file." };
  const project = await prisma.project.findUnique({ where: { slug } });
  if (!project) return { ok: false, error: "This home is no longer listed." };

  const existing = await prisma.loanApplication.findFirst({ where: { buyerId, projectId: project.id } });
  if (!existing) {
    await prisma.loanApplication.create({
      data: {
        buyerId,
        projectId: project.id,
        loanAmount: Math.round(project.priceMin * 0.8),
        tenureYears: 20,
        income: 0,
        employmentType: "SALARIED",
        details: { source: "project-page" },
        documents: [],
        status: "DRAFT",
        statusHistory: [{ status: "DRAFT", at: new Date().toISOString() }],
      },
    });
  }
  const lead = await leadForProject(buyerId, project.id, "LOAN");
  if (lead) {
    await prisma.$transaction(async (tx) => {
      await tx.leadEvent.create({
        data: { leadId: lead.id, type: "LOAN", actorId: buyerId, payload: { project: slug } },
      });
      await attachWheelWin(tx, buyerId, { leadId: lead.id });
    });
  }
  revalidatePath("/account");
  revalidatePath("/account/loans");
  return { ok: true };
}

export async function requestPriceSheetOtp(phoneRaw: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const phone = normalizeIdentifier(phoneRaw);
  if (!/^\+91\d{10}$/.test(phone)) return { ok: false, error: "Enter a 10-digit mobile number." };
  await prisma.otpChallenge.create({
    data: { identifier: phone, code: "123456", expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
  });
  return { ok: true };
}

export async function downloadPriceSheet(
  slug: string,
  phoneRaw: string,
  code: string,
): Promise<{ ok: true; csv: string; filename: string } | { ok: false; error: string }> {
  const phone = normalizeIdentifier(phoneRaw);
  const challenge = await prisma.otpChallenge.findFirst({
    where: { identifier: phone, code, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!challenge) return { ok: false, error: "That OTP did not match. Demo OTP is 123456." };
  await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { consumedAt: new Date() } });

  const project = await prisma.project.findUnique({
    where: { slug },
    include: { configurations: { include: { priceComponents: true }, orderBy: { bhk: "asc" } } },
  });
  if (!project) return { ok: false, error: "This home is no longer listed." };

  const buyer = await ensureBuyer("Price sheet buyer", phone);
  if (buyer.ok) {
    const lead = await leadForProject(buyer.buyer.id, project.id, "CALLBACK");
    if (lead) {
      await prisma.$transaction(async (tx) => {
        await tx.leadEvent.create({
          data: { leadId: lead.id, type: "PRICE_SHEET", actorId: buyer.buyer.id, payload: { slug } },
        });
        // The OTP above verified this buyer's number.
        await attachWheelWin(tx, buyer.buyer.id, { leadId: lead.id });
      });
      revalidatePath("/account");
    }
  }

  const header = "Unit,Carpet,Built-up,Super,Base,All-inclusive,Booking,Breakup";
  const rows = project.configurations.map((config) => {
    const total = allInclusive(
      config.basePrice,
      config.superArea,
      config.priceComponents.map((part) => ({ label: part.label, amount: part.amount, kind: part.kind })),
    );
    const breakup = config.priceComponents
      .map((part) => `${part.label} ${componentValue({ label: part.label, amount: part.amount, kind: part.kind }, config.superArea, config.basePrice)}`)
      .join("; ");
    return [
      config.label,
      config.carpetArea,
      config.builtUpArea,
      config.superArea,
      formatIndianInteger(config.basePrice),
      formatIndianInteger(total),
      formatIndianInteger(bookingAmount(config.basePrice)),
      `"${breakup}"`,
    ].join(",");
  });

  return { ok: true, csv: [header, ...rows].join("\n"), filename: `${project.slug}-price-sheet.csv` };
}

export async function rememberProjectView(projectId: string): Promise<void> {
  const userId = await buyerIdFromSession();
  if (!userId) return;
  await prisma.recentlyViewed.upsert({
    where: { userId_projectId: { userId, projectId } },
    update: { viewedAt: new Date() },
    create: { userId, projectId },
  });
}

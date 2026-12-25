import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { claimDeal } from "@/lib/deal-claim-action";
import { leadForProject } from "@/lib/project-lead";
import { audit } from "@/lib/assist/pending";
import type { AssistOwner } from "@/lib/assist/identity";
import type { PendingKind } from "@/lib/assist/types";

type Payload = Record<string, unknown>;

/** Executes a pending action. Only /api/assist/confirm imports this module. */
export async function executePending(actionId: string, owner: AssistOwner) {
  if (!owner.userId) return { ok: false as const, login: true as const, error: "Sign in to confirm this." };
  const pending = await prisma.assistPendingAction.findUnique({ where: { id: actionId }, include: { conversation: true } });
  if (!pending) return { ok: false as const, error: "This request is no longer available." };
  const owned = pending.conversation.userId === owner.userId;
  if (!owned) return { ok: false as const, error: "This request belongs to another buyer." };
  if (pending.status !== "PENDING") return { ok: false as const, error: "This request has already been answered." };

  const claimed = await prisma.assistPendingAction.updateMany({
    where: { id: pending.id, status: "PENDING" },
    data: { status: "RUNNING" },
  });
  if (claimed.count !== 1) return { ok: false as const, error: "This request has already been answered." };

  const payload = pending.payload as Payload;
  const kind = pending.kind as PendingKind;
  try {
    const result = await run(kind, payload, owner.userId);
    await prisma.assistPendingAction.update({
      where: { id: pending.id },
      data: { status: result.ok ? "CONFIRMED" : "FAILED", result: result as Prisma.InputJsonValue, resolvedAt: new Date() },
    });
    await audit(pending.conversationId, owner, "confirm", kind, { pendingId: pending.id, ok: result.ok });
    return result;
  } catch {
    await prisma.assistPendingAction.update({
      where: { id: pending.id },
      data: { status: "FAILED", resolvedAt: new Date() },
    });
    return { ok: false as const, error: "That could not be completed. Please try again." };
  }
}

export async function declinePending(actionId: string, owner: AssistOwner) {
  const pending = await prisma.assistPendingAction.findUnique({ where: { id: actionId }, include: { conversation: true } });
  if (!pending) return { ok: false as const, error: "This request is no longer available." };
  const owned = owner.userId ? pending.conversation.userId === owner.userId : pending.conversation.anonId === owner.anonId;
  if (!owned) return { ok: false as const, error: "This request belongs to another buyer." };
  await prisma.assistPendingAction.updateMany({
    where: { id: pending.id, status: "PENDING" },
    data: { status: "DECLINED", resolvedAt: new Date() },
  });
  await audit(pending.conversationId, owner, "decline", pending.kind, { pendingId: pending.id });
  return { ok: true as const, message: "Okay, I won't do that." };
}

async function run(kind: PendingKind, payload: Payload, userId: string) {
  if (kind === "bookSiteVisit") {
    const visits = Array.isArray(payload.visits) ? (payload.visits as { projectId: string; slotStart: string; mode: "IN_PERSON" | "VIDEO"; pickup: boolean; name: string }[]) : [];
    const booked: { name: string; when: string; mode: string; expert: string }[] = [];
    for (const visit of visits) {
      const lead = await leadForProject(userId, visit.projectId, "VISIT");
      if (!lead) return { ok: false as const, error: "The desk is unavailable just now." };
      const start = new Date(visit.slotStart);
      await prisma.siteVisit.create({
        data: {
          leadId: lead.id,
          slotStart: start,
          slotEnd: new Date(start.getTime() + 60 * 60 * 1000),
          mode: visit.mode,
          pickup: visit.pickup,
          status: "REQUESTED",
        },
      });
      await prisma.lead.update({ where: { id: lead.id }, data: { stage: "VISIT_SCHEDULED", source: "VISIT" } });
      await prisma.leadEvent.create({
        data: { leadId: lead.id, type: "VISIT", actorId: userId, payload: { source: "truzo-assist", slotStart: visit.slotStart, mode: visit.mode } },
      });
      const broker = await prisma.broker.findUnique({ where: { id: lead.brokerId }, include: { user: true } });
      booked.push({ name: visit.name, when: visit.slotStart, mode: visit.mode, expert: broker?.user.name ?? "your expert" });
    }
    return { ok: true as const, message: `Booked ${booked.length} site visit${booked.length === 1 ? "" : "s"}.`, visits: booked };
  }

  if (kind === "claimDeal" || kind === "lockPrice") {
    const result = await claimDeal(String(payload.dealId), undefined, { lock: kind === "lockPrice" });
    if (!result.ok) return { ok: false as const, error: result.error };
    return {
      ok: true as const,
      message: kind === "lockPrice" ? "Price locked for 48 hours." : `Deal claimed. Your code is ${result.code}.`,
      code: result.code,
    };
  }

  if (kind === "createEnquiry" || kind === "requestCallback") {
    const projectId = typeof payload.projectId === "string" ? payload.projectId : null;
    const project =
      (projectId ? await prisma.project.findUnique({ where: { id: projectId } }) : null) ??
      (await prisma.project.findFirst({ where: { publishState: "PUBLISHED" }, orderBy: { featured: "desc" } }));
    if (!project) return { ok: false as const, error: "No home is available to attach this to." };
    const lead = await leadForProject(userId, project.id, kind === "requestCallback" ? "CALLBACK" : "ENQUIRY");
    if (!lead) return { ok: false as const, error: "The desk is unavailable just now." };
    await prisma.leadEvent.create({
      data: {
        leadId: lead.id,
        type: kind === "requestCallback" ? "CALLBACK" : "ENQUIRY",
        actorId: userId,
        payload: {
          source: "truzo-assist",
          message: typeof payload.message === "string" ? payload.message : null,
          time: typeof payload.time === "string" ? payload.time : null,
        },
      },
    });
    return {
      ok: true as const,
      message: kind === "requestCallback" ? "Callback requested. Your expert will call you." : "Enquiry sent to your expert.",
    };
  }

  if (kind === "startLoanApplication") {
    const projectId = String(payload.projectId);
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return { ok: false as const, error: "This home is no longer listed." };
    const bankIds = Array.isArray(payload.bankIds) ? payload.bankIds.map(String) : [];
    const existing = await prisma.loanApplication.findFirst({ where: { buyerId: userId, projectId, status: "DRAFT" } });
    const loan =
      existing ??
      (await prisma.loanApplication.create({
        data: {
          buyerId: userId,
          projectId,
          loanAmount: Math.round(project.priceMin * 0.8),
          tenureYears: 20,
          income: 0,
          employmentType: "SALARIED",
          details: { source: "truzo-assist" },
          documents: [],
          status: "DRAFT",
          statusHistory: [{ status: "DRAFT", at: new Date().toISOString() }],
        },
      }));
    for (const bankId of bankIds) {
      const bank = await prisma.bank.findUnique({ where: { id: bankId } });
      if (!bank) continue;
      await prisma.loanApplicationBank.upsert({
        where: { loanApplicationId_bankId: { loanApplicationId: loan.id, bankId } },
        create: { loanApplicationId: loan.id, bankId },
        update: {},
      });
    }
    await leadForProject(userId, projectId, "LOAN");
    return { ok: true as const, message: "Loan application opened as a draft. Review and submit it from My Truzo.", href: "/account/loans" };
  }

  return { ok: false as const, error: "Unknown action." };
}

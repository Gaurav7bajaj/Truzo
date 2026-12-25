import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ownerWhere, type AssistOwner } from "@/lib/assist/identity";
import { briefTitle, type AssistBrief, type AssistCard, type AssistContext, type AssistStep, type ConversationView, type MatchCard } from "@/lib/assist/types";

export function asBrief(value: unknown): AssistBrief {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as AssistBrief) : {};
}

export async function ownedConversation(id: string, owner: AssistOwner) {
  return prisma.assistConversation.findFirst({
    where: { id, ...ownerWhere(owner) },
    include: { messages: { orderBy: { createdAt: "asc" } }, pending: true },
  });
}

export async function conversationView(id: string, owner: AssistOwner): Promise<ConversationView | null> {
  const row = await ownedConversation(id, owner);
  if (!row) return null;
  const pending = new Map(row.pending.map((item) => [item.id, item]));
  return {
    id: row.id,
    title: row.title,
    brief: asBrief(row.brief),
    shortlist: (Array.isArray(row.shortlist) ? row.shortlist : []) as unknown as MatchCard[],
    steps: (Array.isArray(row.steps) ? row.steps : []) as unknown as AssistStep[],
    shareToken: row.shareToken,
    messages: row.messages.map((message) => {
      const payload = (message.toolCalls ?? {}) as { cards?: AssistCard[] };
      const cards = (payload.cards ?? []).map((card) => {
        if (card.kind !== "pending") return card;
        const live = pending.get(card.id);
        if (!live) return card;
        const result = live.result as { message?: string; error?: string } | null;
        return {
          ...card,
          status: (live.status === "RUNNING" ? "PENDING" : live.status) as typeof card.status,
          result: result?.message ?? result?.error,
        };
      });
      return {
        id: message.id,
        role: message.role === "user" ? ("user" as const) : ("assistant" as const),
        content: message.content,
        cards,
        feedback: message.feedback,
        createdAt: message.createdAt.toISOString(),
      };
    }),
  };
}

export async function createConversation(owner: AssistOwner, context: AssistContext = {}, brief: AssistBrief = {}) {
  return prisma.assistConversation.create({
    data: {
      userId: owner.userId,
      anonId: owner.userId ? null : owner.anonId,
      title: briefTitle(brief),
      brief: brief as Prisma.InputJsonValue,
      shortlist: [],
      steps: [],
      context: context as Prisma.InputJsonValue,
    },
  });
}

export async function latestAssistBrief(userId: string | null): Promise<AssistBrief> {
  const { cookies } = await import("next/headers");
  const anonId = (await cookies()).get("truzo_assist_anon")?.value;
  const row =
    userId || anonId
      ? await prisma.assistConversation.findFirst({
          where: userId ? { userId } : { anonId, userId: null },
          orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
          select: { brief: true },
        })
      : null;
  return asBrief(row?.brief);
}

export async function latestBrief(owner: AssistOwner): Promise<AssistBrief> {
  const row = await prisma.assistConversation.findFirst({
    where: ownerWhere(owner),
    orderBy: { updatedAt: "desc" },
    select: { brief: true },
  });
  return asBrief(row?.brief);
}

export async function listConversations(owner: AssistOwner) {
  const rows = await prisma.assistConversation.findMany({
    where: ownerWhere(owner),
    orderBy: { updatedAt: "desc" },
    take: 20,
    select: { id: true, title: true, updatedAt: true },
  });
  return rows.map((row) => ({ id: row.id, title: row.title, updatedAt: row.updatedAt.toISOString() }));
}

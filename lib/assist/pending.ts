import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { ExpertCard, PendingCard, PendingKind } from "@/lib/assist/types";

export async function audit(
  conversationId: string,
  owner: { userId: string | null; anonId: string },
  event: string,
  tool: string,
  payload: Prisma.InputJsonValue,
) {
  await prisma.assistAudit.create({
    data: { conversationId, userId: owner.userId, anonId: owner.userId ? null : owner.anonId, event, tool, payload },
  });
}

/** Records a proposal only. The matching action runs solely from /api/assist/confirm. */
export async function proposeAction(
  conversationId: string,
  kind: PendingKind,
  payload: Prisma.InputJsonValue,
  copy: { title: string; detail: string; confirmLabel: string; declineLabel: string; expert: ExpertCard | null },
): Promise<PendingCard> {
  const row = await prisma.assistPendingAction.create({
    data: { conversationId, kind, payload, status: "PENDING" },
  });
  return {
    kind: "pending",
    id: row.id,
    action: kind,
    title: copy.title,
    detail: copy.detail,
    confirmLabel: copy.confirmLabel,
    declineLabel: copy.declineLabel,
    expert: copy.expert,
    status: "PENDING",
  };
}

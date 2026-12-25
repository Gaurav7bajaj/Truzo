import { randomBytes } from "node:crypto";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { assistOwner, sameOrigin, withCookie } from "@/lib/assist/identity";
import { asBrief, conversationView, ownedConversation } from "@/lib/assist/store";
import { briefTitle } from "@/lib/assist/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const owner = await assistOwner();
  const { id } = await params;
  const conversation = await conversationView(id, owner);
  if (!conversation) return withCookie(Response.json({ error: "Conversation not found." }, { status: 404 }), owner);
  return withCookie(Response.json({ conversation }), owner);
}

const patch = z.object({
  brief: z.record(z.string(), z.unknown()).optional(),
  forget: z.boolean().optional(),
  share: z.boolean().optional(),
  feedback: z.object({ messageId: z.string(), value: z.enum(["up", "down"]) }).optional(),
  undoFavourite: z.string().optional(),
  context: z.record(z.string(), z.string()).optional(),
});

export async function PATCH(request: Request, { params }: Params) {
  if (!sameOrigin(request)) return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  const owner = await assistOwner();
  const { id } = await params;
  const row = await ownedConversation(id, owner);
  if (!row) return withCookie(Response.json({ error: "Conversation not found." }, { status: 404 }), owner);
  const parsed = patch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return withCookie(Response.json({ error: "Invalid update." }, { status: 400 }), owner);

  if (parsed.data.brief) {
    const brief = { ...asBrief(row.brief), ...parsed.data.brief };
    await prisma.assistConversation.update({
      where: { id },
      data: { brief: brief as Prisma.InputJsonValue, title: briefTitle(brief) },
    });
    if (owner.userId) {
      await prisma.user.update({
        where: { id: owner.userId },
        data: {
          ...(brief.budgetMax ? { budgetMax: Math.round(Number(brief.budgetMax)) } : {}),
          ...(brief.cities?.[0] ? { city: brief.cities[0] } : {}),
        },
      });
    }
  }
  if (parsed.data.context) {
    await prisma.assistConversation.update({
      where: { id },
      data: { context: { ...((row.context ?? {}) as object), ...parsed.data.context } as Prisma.InputJsonValue },
    });
  }
  if (parsed.data.feedback) {
    await prisma.assistMessage.updateMany({
      where: { id: parsed.data.feedback.messageId, conversationId: id, role: "assistant" },
      data: { feedback: parsed.data.feedback.value },
    });
  }
  if (parsed.data.undoFavourite && owner.userId) {
    await prisma.favourite.deleteMany({ where: { userId: owner.userId, projectId: parsed.data.undoFavourite } });
    const shortlist = (Array.isArray(row.shortlist) ? row.shortlist : []) as { projectId?: string }[];
    await prisma.assistConversation.update({
      where: { id },
      data: { shortlist: shortlist.filter((item) => item.projectId !== parsed.data.undoFavourite) as Prisma.InputJsonValue },
    });
  }
  let shareToken = row.shareToken;
  if (parsed.data.share) {
    shareToken = shareToken ?? randomBytes(12).toString("base64url");
    await prisma.assistConversation.update({ where: { id }, data: { shareToken } });
  }
  const conversation = await conversationView(id, owner);
  return withCookie(Response.json({ conversation, shareUrl: shareToken ? `/assist/share/${shareToken}` : null }), owner);
}

export async function DELETE(request: Request, { params }: Params) {
  if (!sameOrigin(request)) return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  const owner = await assistOwner();
  const { id } = await params;
  const row = await ownedConversation(id, owner);
  if (!row) return withCookie(Response.json({ error: "Conversation not found." }, { status: 404 }), owner);
  await prisma.assistConversation.delete({ where: { id } });
  return withCookie(Response.json({ ok: true }), owner);
}

import { z } from "zod";
import { assistOwner, sameOrigin, withCookie } from "@/lib/assist/identity";
import { declinePending, executePending } from "@/lib/assist/execute";
import { conversationView } from "@/lib/assist/store";
import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import type { AssistCard } from "@/lib/assist/types";

const body = z.object({
  pendingActionId: z.string().min(1),
  decision: z.enum(["confirm", "decline"]),
});

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  const owner = await assistOwner();
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return withCookie(Response.json({ error: "Invalid confirmation." }, { status: 400 }), owner);

  const pending = await prisma.assistPendingAction.findUnique({ where: { id: parsed.data.pendingActionId } });
  if (!pending) return withCookie(Response.json({ error: "This request is no longer available." }, { status: 404 }), owner);

  if (parsed.data.decision === "decline") {
    const result = await declinePending(pending.id, owner);
    const conversation = await conversationView(pending.conversationId, owner);
    return withCookie(Response.json({ ...result, conversation }), owner);
  }

  if (!owner.userId) {
    return withCookie(Response.json({ error: "Sign in with OTP to confirm this.", login: true }, { status: 401 }), owner);
  }

  const result = await executePending(pending.id, owner);
  const cards: AssistCard[] = [];
  if (result.ok && "visits" in result && result.visits) {
    cards.push({ kind: "visit", visits: result.visits });
  } else {
    cards.push({
      kind: "notice",
      text: result.ok ? result.message : result.error,
      href: result.ok && "href" in result ? result.href : undefined,
      hrefLabel: result.ok && "href" in result ? "Open" : undefined,
    });
  }
  await prisma.assistMessage.create({
    data: {
      conversationId: pending.conversationId,
      role: "assistant",
      content: result.ok ? result.message : result.error,
      toolCalls: { cards } as unknown as Prisma.InputJsonValue,
    },
  });
  const conversation = await conversationView(pending.conversationId, owner);
  return withCookie(Response.json({ ...result, conversation }, { status: result.ok ? 200 : 400 }), owner);
}

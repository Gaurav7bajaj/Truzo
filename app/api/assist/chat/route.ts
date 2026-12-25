import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { assistOwner, redactPii, sameOrigin, withCookie } from "@/lib/assist/identity";
import { assistOffline } from "@/lib/assist/model";
import { respond } from "@/lib/assist/agent";
import { asBrief, conversationView, createConversation, ownedConversation } from "@/lib/assist/store";
import { briefTitle, type AssistCard, type AssistContext, type AssistStep, type StreamEvent } from "@/lib/assist/types";
import type { ToolContext } from "@/lib/assist/tools";
import { postBySlug } from "@/lib/blog";

const body = z.object({
  conversationId: z.string().optional(),
  message: z.string().trim().min(1).max(2000),
  context: z.object({
    dealId: z.string().optional(),
    projectId: z.string().optional(),
    articleSlug: z.string().optional(),
    label: z.string().optional(),
  }).optional(),
});

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  const owner = await assistOwner();
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return withCookie(Response.json({ error: "Write a message of up to 2,000 characters." }, { status: 400 }), owner);
  }

  const since = new Date(Date.now() - 10 * 60_000);
  const recent = await prisma.assistMessage.count({
    where: {
      role: "user",
      createdAt: { gt: since },
      conversation: owner.userId ? { userId: owner.userId } : { anonId: owner.anonId, userId: null },
    },
  });
  const limit = owner.userId ? 30 : 10;
  if (recent >= limit) {
    return withCookie(
      Response.json(
        {
          error: owner.userId
            ? "You've sent a lot of messages. Please wait a few minutes and try again."
            : "You've reached the visitor limit. Sign in with OTP to keep chatting.",
          login: !owner.userId,
        },
        { status: 429 },
      ),
      owner,
    );
  }

  const context: AssistContext = { ...(parsed.data.context ?? {}) };
  if (context.articleSlug) {
    try {
      const post = postBySlug(context.articleSlug);
      if (post) context.label = post.title;
    } catch {
      // Unknown article slugs are ignored.
    }
  }

  let conversation = parsed.data.conversationId ? await ownedConversation(parsed.data.conversationId, owner) : null;
  if (!conversation) {
    const created = await createConversation(owner, context, {});
    conversation = await ownedConversation(created.id, owner);
  }
  if (!conversation) return withCookie(Response.json({ error: "Could not open a conversation." }, { status: 500 }), owner);

  const conversationId = conversation.id;
  const text = parsed.data.message;
  await prisma.assistMessage.create({
    data: { conversationId, role: "user", content: text, toolCalls: { cards: [] } },
  });

  const historyRows = await prisma.assistMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });
  const history = historyRows.map((row) => ({
    role: row.role === "user" ? ("user" as const) : ("assistant" as const),
    content: redactPii(row.content),
  }));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: StreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      const cards: AssistCard[] = [];
      const steps: AssistStep[] = [];
      let content = "";
      send({ type: "meta", conversationId, offline: assistOffline() });
      const ctx: ToolContext = {
        conversationId,
        owner,
        brief: asBrief(conversation.brief),
        onStep: (step) => {
          const last = steps.at(-1);
          if (last?.status === "active") last.status = "done";
          steps.push({ text: step, status: "active" });
          send({ type: "step", text: step });
        },
        onCard: (card) => {
          if (card.kind === "matches") {
            for (let index = cards.length - 1; index >= 0; index -= 1) {
              if (cards[index].kind === "matches") cards.splice(index, 1);
            }
          }
          cards.push(card);
          send({ type: "card", card });
        },
      };
      try {
        const stored = { ...((conversation.context ?? {}) as AssistContext), ...context };
        await prisma.assistConversation.update({ where: { id: conversationId }, data: { context: stored as Prisma.InputJsonValue } });
        await respond(ctx, history, stored, (delta) => {
          content += delta;
          send({ type: "text", delta });
        });
        if (steps.length) steps[steps.length - 1].status = "done";
        const previousSteps = (Array.isArray(conversation.steps) ? conversation.steps : []) as unknown as AssistStep[];
        const merged = [...previousSteps.map((step) => ({ ...step, status: "done" as const })), ...steps].slice(-12);
        await prisma.assistMessage.create({
          data: {
            conversationId,
            role: "assistant",
            content,
            toolCalls: { cards } as unknown as Prisma.InputJsonValue,
          },
        });
        await prisma.assistConversation.update({
          where: { id: conversationId },
          data: {
            title: briefTitle(ctx.brief) === "New search" ? conversation.title : briefTitle(ctx.brief),
            steps: merged as unknown as Prisma.InputJsonValue,
            brief: ctx.brief as Prisma.InputJsonValue,
          },
        });
        const view = await conversationView(conversationId, owner);
        if (view) send({ type: "state", conversation: view });
        send({ type: "done" });
      } catch {
        send({ type: "error", message: "Truzo Assist hit a problem. Please try again." });
      } finally {
        controller.close();
      }
    },
  });

  return withCookie(
    new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
    }),
    owner,
  );
}

import { z } from "zod";
import { assistOwner, sameOrigin, withCookie } from "@/lib/assist/identity";
import { assistOffline } from "@/lib/assist/model";
import { asBrief, createConversation, listConversations, conversationView } from "@/lib/assist/store";
import { prisma } from "@/lib/db";

export async function GET() {
  const owner = await assistOwner();
  const existing = await listConversations(owner);
  if (existing.length === 0) {
    const demo = await prisma.assistConversation.findFirst({
      where: { isSample: true },
      include: { messages: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "asc" },
    });
    if (demo && !owner.userId) {
      await prisma.assistConversation.create({
        data: {
          anonId: owner.anonId,
          title: demo.title,
          brief: demo.brief as object,
          shortlist: demo.shortlist as object,
          steps: demo.steps as object,
          context: {},
          messages: {
            create: demo.messages.map((message) => ({
              role: message.role,
              content: message.content,
              toolCalls: message.toolCalls as object,
            })),
          },
        },
      });
    }
  }
  const conversations = await listConversations(owner);
  return withCookie(Response.json({ conversations, signedIn: Boolean(owner.userId), offline: assistOffline() }), owner);
}

const body = z.object({
  context: z.object({
    dealId: z.string().optional(),
    projectId: z.string().optional(),
    articleSlug: z.string().optional(),
    label: z.string().optional(),
  }).optional(),
  fresh: z.boolean().optional(),
});

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  const owner = await assistOwner();
  const parsed = body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return withCookie(Response.json({ error: "Invalid request." }, { status: 400 }), owner);
  const previous = await prisma.assistConversation.findFirst({
    where: owner.userId ? { userId: owner.userId } : { anonId: owner.anonId, userId: null },
    orderBy: { updatedAt: "desc" },
  });
  const brief = parsed.data.fresh ? {} : asBrief(previous?.brief);
  const created = await createConversation(owner, parsed.data.context ?? {}, parsed.data.fresh ? {} : brief);
  const conversation = await conversationView(created.id, owner);
  return withCookie(Response.json({ conversation }), owner);
}

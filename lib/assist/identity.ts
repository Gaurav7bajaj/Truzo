import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { prisma } from "@/lib/db";

export const ANON_COOKIE = "truzo_assist_anon";

export type AssistOwner = { userId: string | null; anonId: string; setCookie: string | null };

export async function assistOwner(): Promise<AssistOwner> {
  const jar = await cookies();
  const userId = await buyerIdFromSession();
  let anonId = jar.get(ANON_COOKIE)?.value ?? "";
  let setCookie: string | null = null;
  if (!/^[a-zA-Z0-9_-]{16,64}$/.test(anonId)) {
    anonId = randomBytes(18).toString("base64url");
    setCookie = `${ANON_COOKIE}=${anonId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`;
  }
  if (userId) {
    await prisma.assistConversation.updateMany({
      where: { anonId, userId: null },
      data: { userId, anonId: null },
    });
  }
  return { userId, anonId, setCookie };
}

export function ownerWhere(owner: AssistOwner) {
  return owner.userId ? { userId: owner.userId } : { anonId: owner.anonId, userId: null };
}

export function withCookie(response: Response, owner: AssistOwner) {
  if (owner.setCookie) response.headers.append("Set-Cookie", owner.setCookie);
  return response;
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export function redactPii(text: string) {
  return text
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/g, "[phone hidden]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email hidden]");
}

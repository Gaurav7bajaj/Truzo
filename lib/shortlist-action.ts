"use server";

import { revalidatePath } from "next/cache";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { prisma } from "@/lib/db";

export async function toggleShortlist(slug: string): Promise<{ ok: true; saved: boolean } | { ok: false }> {
  const userId = await buyerIdFromSession();
  if (!userId) return { ok: false };
  const project = await prisma.project.findUnique({ where: { slug }, select: { id: true } });
  if (!project) return { ok: false };
  const existing = await prisma.shortlist.findUnique({
    where: { userId_projectId: { userId, projectId: project.id } },
  });
  if (existing) await prisma.shortlist.delete({ where: { id: existing.id } });
  else await prisma.shortlist.create({ data: { userId, projectId: project.id } });
  revalidatePath("/");
  revalidatePath("/collections");
  revalidatePath("/account");
  revalidatePath("/account/shortlist");
  return { ok: true, saved: !existing };
}

import { randomBytes, randomInt } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

const dayMs = 24 * 60 * 60 * 1000;
const istOffset = 330 * 60 * 1000;

function spinDay(now: number) {
  const day = new Date(now + istOffset).toISOString().slice(0, 10);
  const resetAt = new Date(Date.parse(`${day}T00:00:00+05:30`) + dayMs).toISOString();
  return { day, resetAt };
}

const board = {
  where: { active: true },
  orderBy: { position: "asc" },
  take: 8,
} as const;

const winFields = {
  prizeId: true,
  prize: { select: { label: true } },
  code: true,
  expiresAt: true,
} as const;

type Win = Prisma.WheelWinGetPayload<{ select: typeof winFields }>;

function publicWheel(prizes: { id: string; label: string }[], win: Win | null, resetAt: string) {
  return {
    prizes: prizes.map(({ label }) => ({ label })),
    win: win && {
      segment: prizes.findIndex(({ id }) => id === win.prizeId),
      label: win.prize.label,
      code: win.code,
      expiresAt: win.expiresAt.toISOString(),
    },
    resetAt,
  };
}

export type Wheel = ReturnType<typeof publicWheel>;

export async function loadWheel(userId: string | null): Promise<Wheel> {
  const { day, resetAt } = spinDay(Date.now());
  const [prizes, win] = await Promise.all([
    prisma.wheelPrize.findMany({ ...board, select: { id: true, label: true } }),
    userId
      ? prisma.wheelWin.findUnique({ where: { userId_day: { userId, day } }, select: winFields })
      : null,
  ]);
  return publicWheel(prizes, win, resetAt);
}

export async function spinWheel(userId: string) {
  // Count and award in the same serializable transaction, including the last unit of stock.
  return prisma.$transaction(async (tx) => {
    // Take SQLite's write lock before reading stock so concurrent draws cannot both see the last unit.
    await tx.wheelPrize.updateMany({ where: { id: "" }, data: { active: false } });
    const now = Date.now();
    const { day, resetAt } = spinDay(now);
    const existing = await tx.wheelWin.findUnique({ where: { userId_day: { userId, day } }, select: winFields });
    const prizes = await tx.wheelPrize.findMany({
      ...board,
      select: {
        id: true,
        label: true,
        weight: true,
        stockPerDay: true,
        _count: { select: { wins: { where: { day } } } },
      },
    });
    let win = existing;
    if (!win) {
      if (prizes.length < 8) return null;
      const available = prizes.filter((p) => p.weight > 0 && p._count.wins < p.stockPerDay);
      const total = available.reduce((sum, prize) => sum + prize.weight, 0);
      if (!total) return null;
      let ticket = randomInt(total);
      const prize = available.find(({ weight }) => (ticket -= weight) < 0)!;
      win = await tx.wheelWin.create({
        data: {
          userId,
          day,
          prizeId: prize.id,
          code: `TRUZO-${randomBytes(8).toString("hex").toUpperCase()}`,
          createdAt: new Date(now),
          expiresAt: new Date(now + 2 * dayMs),
        },
        select: winFields,
      });
    }
    const wheel = publicWheel(prizes, win, resetAt);
    return { ...wheel, segment: wheel.win!.segment, alreadySpun: !!existing };
  }, { isolationLevel: "Serializable" });
}

export async function attachWheelWin(
  tx: Prisma.TransactionClient,
  userId: string,
  target: { leadId: string } | { claimId: string },
) {
  // Two daily prizes can overlap. Use the one expiring first, only once.
  const available = { userId, expiresAt: { gt: new Date() }, leadId: null, claimId: null };
  const win = await tx.wheelWin.findFirst({
    where: available,
    orderBy: { expiresAt: "asc" },
    select: { id: true },
  });
  if (win) await tx.wheelWin.updateMany({ where: { ...available, id: win.id }, data: target });
}

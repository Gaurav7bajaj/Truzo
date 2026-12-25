export type RouteReason = "RETURNING" | "LUXURY" | "PRIMARY" | "BACKUP" | "DESK";

export type RouteInput = {
  isLuxury: boolean;
  primaryBrokerId: string | null;
  backupBrokerIds: string[];
  luxuryBrokerId: string | null;
  previousBrokerId: string | null;
  /** Brokers who declined or missed the acceptance window, in order. */
  skippedBrokerIds: string[];
  deskBrokerId: string;
};

export type RouteDecision = {
  brokerId: string;
  reason: RouteReason;
};

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function chooseBroker(input: RouteInput): RouteDecision {
  const skipped = new Set(input.skippedBrokerIds);
  const available = (id: string | null): id is string => id !== null && id.length > 0 && !skipped.has(id);

  if (available(input.previousBrokerId)) {
    return { brokerId: input.previousBrokerId, reason: "RETURNING" };
  }
  if (input.isLuxury && available(input.luxuryBrokerId)) {
    return { brokerId: input.luxuryBrokerId, reason: "LUXURY" };
  }
  if (available(input.primaryBrokerId)) {
    return { brokerId: input.primaryBrokerId, reason: "PRIMARY" };
  }
  for (const id of input.backupBrokerIds) {
    if (available(id)) return { brokerId: id, reason: "BACKUP" };
  }
  return { brokerId: input.deskBrokerId, reason: "DESK" };
}

export type WorkingHours = {
  startHour: number;
  endHour: number;
};

/** Minutes between two instants that fall inside 09:00–21:00 Asia/Kolkata. */
export function workingMinutesBetween(
  start: Date,
  end: Date,
  hours: WorkingHours = { startHour: 9, endHour: 21 },
): number {
  if (end <= start) return 0;
  const startParts = istParts(start);
  const endParts = istParts(end);
  let cursor = new Date(Date.UTC(startParts.year, startParts.month - 1, startParts.day));
  const last = new Date(Date.UTC(endParts.year, endParts.month - 1, endParts.day));
  let minutes = 0;
  while (cursor <= last) {
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth() + 1;
    const day = cursor.getUTCDate();
    const windowStart = istLocalToUtc(year, month, day, hours.startHour, 0);
    const windowEnd = istLocalToUtc(year, month, day, hours.endHour, 0);
    const overlapStart = Math.max(windowStart.getTime(), start.getTime());
    const overlapEnd = Math.min(windowEnd.getTime(), end.getTime());
    if (overlapEnd > overlapStart) {
      minutes += (overlapEnd - overlapStart) / 60000;
    }
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
  }
  return minutes;
}

export function shouldReassign(input: {
  assignedAt: Date;
  now: Date;
  acceptedAt: Date | null;
  timeoutMinutes: number;
  hours?: WorkingHours;
}): boolean {
  if (input.acceptedAt) return false;
  const elapsed = workingMinutesBetween(input.assignedAt, input.now, input.hours);
  return elapsed >= input.timeoutMinutes;
}

function istParts(date: Date): { year: number; month: number; day: number } {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

export function istLocalToUtc(year: number, month: number, day: number, hour: number, minute: number): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute) - IST_OFFSET_MS);
}

export function endOfTodayIst(now = new Date()): Date {
  const parts = istParts(now);
  const tomorrow = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + 1));
  return istLocalToUtc(tomorrow.getUTCFullYear(), tomorrow.getUTCMonth() + 1, tomorrow.getUTCDate(), 0, 0);
}

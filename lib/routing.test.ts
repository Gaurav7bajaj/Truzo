import { describe, expect, it } from "vitest";
import { chooseBroker, istLocalToUtc, shouldReassign, workingMinutesBetween } from "./routing";

const base = {
  isLuxury: false,
  primaryBrokerId: "primary",
  backupBrokerIds: ["backup-1", "backup-2"],
  luxuryBrokerId: "luxury",
  previousBrokerId: null,
  skippedBrokerIds: [],
  deskBrokerId: "desk",
};

describe("chooseBroker", () => {
  it("sends a returning buyer to the same broker", () => {
    expect(chooseBroker({ ...base, previousBrokerId: "earlier", isLuxury: true }).reason).toBe("RETURNING");
  });

  it("prefers the luxury broker on a luxury project", () => {
    const decision = chooseBroker({ ...base, isLuxury: true });
    expect(decision).toEqual({ brokerId: "luxury", reason: "LUXURY" });
  });

  it("walks primary, then backups, then the desk", () => {
    expect(chooseBroker(base).reason).toBe("PRIMARY");
    expect(
      chooseBroker({ ...base, skippedBrokerIds: ["primary"] }),
    ).toEqual({ brokerId: "backup-1", reason: "BACKUP" });
    expect(
      chooseBroker({ ...base, skippedBrokerIds: ["primary", "backup-1", "backup-2"] }).reason,
    ).toBe("DESK");
  });
});

describe("working hours reassignment", () => {
  const assigned = istLocalToUtc(2026, 12, 19, 10, 0);

  it("counts only minutes inside 9 AM to 9 PM IST", () => {
    const nineMinutes = istLocalToUtc(2026, 12, 19, 10, 9);
    const tenMinutes = istLocalToUtc(2026, 12, 19, 10, 10);
    expect(workingMinutesBetween(assigned, nineMinutes)).toBe(9);
    expect(shouldReassign({ assignedAt: assigned, now: nineMinutes, acceptedAt: null, timeoutMinutes: 10 })).toBe(
      false,
    );
    expect(shouldReassign({ assignedAt: assigned, now: tenMinutes, acceptedAt: null, timeoutMinutes: 10 })).toBe(
      true,
    );
  });

  it("pauses the timer overnight", () => {
    const late = istLocalToUtc(2026, 12, 19, 20, 55);
    const afterClose = istLocalToUtc(2026, 12, 19, 21, 30);
    const nextMorning = istLocalToUtc(2026, 12, 20, 9, 6);
    expect(workingMinutesBetween(late, afterClose)).toBe(5);
    expect(shouldReassign({ assignedAt: late, now: afterClose, acceptedAt: null, timeoutMinutes: 10 })).toBe(false);
    expect(shouldReassign({ assignedAt: late, now: nextMorning, acceptedAt: null, timeoutMinutes: 10 })).toBe(true);
  });

  it("does not reassign once the broker has accepted", () => {
    const later = istLocalToUtc(2026, 12, 19, 11, 0);
    expect(
      shouldReassign({
        assignedAt: assigned,
        now: later,
        acceptedAt: assigned,
        timeoutMinutes: 10,
      }),
    ).toBe(false);
  });
});

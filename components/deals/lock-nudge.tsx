"use client";

import { useEffect, useState } from "react";
import { remainingMs } from "@/components/deals/countdown";

export function LockNudge({ project, endsAt, locked }: { project: string; endsAt: string; locked: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const key = `truzo.nudge.${project}.${endsAt}`;

  useEffect(() => {
    try {
      if (dismissed || window.localStorage.getItem(key)) return;
    } catch {
      /* ignore */
    }
    const tick = () => setNow(Date.now());
    const frame = window.requestAnimationFrame(tick);
    const id = window.setInterval(tick, 60_000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(id);
    };
  }, [key, dismissed]);

  if (dismissed || now === null || remainingMs(endsAt, now) <= 0) return null;
  const hours = Math.ceil(remainingMs(endsAt, now) / 3_600_000);

  return (
    <div className="fixed bottom-4 left-1/2 z-[80] w-[min(92vw,420px)] -translate-x-1/2 rounded-2xl bg-night px-4 py-3 text-sm text-[#F1E4BC] shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <p>
          Your {locked ? "price lock" : "claimed deal"} on {project} ends in {hours} h — talk to your expert
        </p>
        <button
          type="button"
          className="font-bold"
          onClick={() => {
            try {
              window.localStorage.setItem(key, "1");
            } catch {
              /* ignore */
            }
            setDismissed(true);
          }}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

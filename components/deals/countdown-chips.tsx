"use client";

import { remainingMs, useNow } from "@/components/deals/countdown";
import { cn } from "@/lib/utils";

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    hours: String(Math.floor(total / 3600)).padStart(2, "0"),
    minutes: String(Math.floor((total % 3600) / 60)).padStart(2, "0"),
    seconds: String(total % 60).padStart(2, "0"),
  };
}

export function CountdownChips({ iso, className, highlight = false }: { iso: string; className?: string; highlight?: boolean }) {
  const now = useNow();
  const left = remainingMs(iso, now);
  if (left <= 0) return <span className="text-[11px] font-bold text-muted-2">Deal ended</span>;
  const urgent = highlight || left < 3_600_000;
  const flip = left < 600_000;
  const time = parts(left);

  return (
    <time dateTime={iso} className={cn("inline-flex items-center gap-1 font-bold tabular-nums", className)}>
      <Chip value={time.hours} unit="h" urgent={urgent} />
      <span aria-hidden>
        :
      </span>
      <Chip value={time.minutes} unit="m" urgent={urgent} />
      <span aria-hidden>
        :
      </span>
      <Chip value={time.seconds} unit="s" urgent={urgent} flip={flip} />
    </time>
  );
}

function Chip({ value, unit, urgent, flip }: { value: string; unit: string; urgent: boolean; flip?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-[4px] px-1 py-0.5 text-[11px] leading-none",
        urgent ? "bg-savings text-white" : "bg-night text-white",
        flip && "motion-safe:animate-[tick_1s_steps(1)_infinite]",
      )}
    >
      {value}
      <span className="text-[9px] font-semibold uppercase opacity-80">{unit}</span>
    </span>
  );
}

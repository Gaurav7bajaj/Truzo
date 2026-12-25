"use client";

import * as Progress from "@radix-ui/react-progress";

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-pine-900">{label}</span>
        <span className="text-ink-500">{value}%</span>
      </div>
      <Progress.Root
        value={value}
        className="h-2 overflow-hidden rounded-full bg-sand-100"
        aria-label={label}
      >
        <Progress.Indicator
          className="h-full bg-sage-400"
          style={{ width: `${value}%` }}
        />
      </Progress.Root>
    </div>
  );
}

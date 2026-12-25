import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const tones = {
  pine: "bg-pine-900 text-ivory-50",
  sage: "bg-sage-400 text-pine-900",
  gold: "bg-gold-300 text-pine-900",
  deal: "bg-terracotta-700 text-ivory-50",
  outline: "bg-ivory-50 text-pine-900 ring-1 ring-gold-500/80",
  muted: "bg-sand-100 text-ink-500",
} as const;

export type BadgeTone = keyof typeof tones;

const statusTone = {
  NEW_LAUNCH: "pine",
  UNDER_CONSTRUCTION: "outline",
  READY_TO_MOVE: "sage",
} as const;

export const STATUS_LABEL = {
  NEW_LAUNCH: "New Launch",
  UNDER_CONSTRUCTION: "Under Construction",
  READY_TO_MOVE: "Ready to Move",
} as const;

export function Badge({
  tone = "pine",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function StatusBadge({ status }: { status: keyof typeof STATUS_LABEL }) {
  return <Badge tone={statusTone[status]}>{STATUS_LABEL[status]}</Badge>;
}

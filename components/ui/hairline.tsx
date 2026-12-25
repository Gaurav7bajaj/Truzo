import { cn } from "@/lib/utils";

export function Hairline({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-gold-500/70", className)} role="separator" />;
}

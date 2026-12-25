"use client";

import * as Tabs from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

export function TabList({ children }: { children: React.ReactNode }) {
  return (
    <Tabs.List className="flex gap-2 overflow-x-auto border-b border-gold-500/40 pb-2">
      {children}
    </Tabs.List>
  );
}

export function TabTrigger({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <Tabs.Trigger
      value={value}
      className={cn(
        "shrink-0 rounded-xl px-4 py-2 text-sm text-ink-500",
        "data-[state=active]:bg-pine-900 data-[state=active]:text-ivory-50",
      )}
    >
      {children}
    </Tabs.Trigger>
  );
}

export function TabContent({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <Tabs.Content value={value} className="pt-4 text-sm leading-6 text-ink-900 outline-none">
      {children}
    </Tabs.Content>
  );
}

export const TabsRoot = Tabs.Root;

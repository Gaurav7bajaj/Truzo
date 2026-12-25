"use client";

import * as Dropdown from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";

export function Menu({
  trigger,
  items,
}: {
  trigger: ReactNode;
  items: { label: string; onSelect: () => void }[];
}) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>{trigger}</Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content className="z-50 min-w-44 rounded-xl bg-white p-1 shadow-soft ring-1 ring-gold-500/40" sideOffset={8}>
          {items.map((item) => (
            <Dropdown.Item
              key={item.label}
              onSelect={item.onSelect}
              className="cursor-pointer rounded-lg px-3 py-2 text-sm text-ink-900 outline-none data-[highlighted]:bg-sand-100"
            >
              {item.label}
            </Dropdown.Item>
          ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

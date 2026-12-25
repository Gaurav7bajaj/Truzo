"use client";

import * as Checkbox from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";

export function CheckboxField({
  id,
  label,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  return (
    <label htmlFor={id} className="flex items-center gap-3 text-sm text-ink-900">
      <Checkbox.Root
        id={id}
        checked={checked}
        onCheckedChange={(value) => onCheckedChange?.(value === true)}
        className="grid size-5 place-items-center rounded-md border border-gold-500 bg-white data-[state=checked]:bg-pine-900 data-[state=checked]:text-ivory-50"
      >
        <Checkbox.Indicator>
          <Check className="size-3.5" />
        </Checkbox.Indicator>
      </Checkbox.Root>
      {label}
    </label>
  );
}

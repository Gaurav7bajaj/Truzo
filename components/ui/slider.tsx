"use client";

import * as Slider from "@radix-ui/react-slider";

export function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1,
  onValueChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onValueChange: (value: number) => void;
  format?: (value: number) => string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-pine-900">{label}</span>
        <span className="text-ink-500">{format ? format(value) : value}</span>
      </div>
      <Slider.Root
        className="relative flex h-5 w-full touch-none items-center"
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(next) => onValueChange(next[0] ?? min)}
      >
        <Slider.Track className="relative h-1 grow rounded-full bg-sand-100">
          <Slider.Range className="absolute h-full rounded-full bg-pine-900" />
        </Slider.Track>
        <Slider.Thumb
          aria-label={label}
          className="block size-5 rounded-full border-2 border-pine-900 bg-ivory-50"
        />
      </Slider.Root>
    </div>
  );
}

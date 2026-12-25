"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CITY_PILLS, type CityFilter } from "@/lib/cities";
import { cn } from "@/lib/utils";

export function Panel({
  id,
  children,
  className,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className="mx-auto w-full max-w-[1400px] scroll-mt-24 px-3 sm:px-4">
      <div className={cn("rounded-3xl bg-white p-5 shadow-sm md:p-10", className)}>{children}</div>
    </section>
  );
}

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="max-w-3xl">
      <h2 className="font-sans text-[2rem] font-bold leading-tight text-ink-900 md:text-4xl">{title}</h2>
      {subtitle ? <p className="mt-2 max-w-2xl text-base leading-6 text-ink-500 md:text-[17px]">{subtitle}</p> : null}
    </div>
  );
}

export function CityPills({ value, onChange }: { value: CityFilter; onChange: (city: CityFilter) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="City">
      {CITY_PILLS.map((pill) => {
        const active = pill.id === value;
        return (
          <button
            key={pill.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(pill.id)}
            className={cn(
              "h-11 shrink-0 rounded-xl px-4 text-sm font-semibold",
              active ? "bg-pine-900 text-white" : "border border-sand-100 bg-white text-ink-900",
            )}
          >
            {pill.label}
          </button>
        );
      })}
    </div>
  );
}

export function Rail({
  label,
  children,
  slideClassName,
  gapClassName = "gap-4",
}: {
  label: string;
  children: ReactNode;
  slideClassName?: string;
  gapClassName?: string;
}) {
  const slides = Children.toArray(children);
  const [ref, api] = useEmblaCarousel({ align: "start", containScroll: "trimSnaps", dragFree: false });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);
  const viewport = useRef<HTMLDivElement | null>(null);
  const setViewport = useCallback(
    (node: HTMLDivElement | null) => {
      viewport.current = node;
      ref(node);
    },
    [ref],
  );

  useEffect(() => {
    if (!api) return;
    const sync = () => {
      setCanPrev(api.canScrollPrev());
      setCanNext(api.canScrollNext());
    };
    sync();
    api.on("select", sync);
    api.on("reInit", sync);
    return () => {
      api.off("select", sync);
      api.off("reInit", sync);
    };
  }, [api]);

  useEffect(() => {
    const node = viewport.current;
    if (!api || !node) return;
    let locked = 0;
    const onWheel = (event: WheelEvent) => {
      const sideways = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!sideways) return;
      const delta = event.deltaX || event.deltaY;
      if (!delta) return;
      event.preventDefault();
      const now = Date.now();
      if (now - locked < 280) return;
      locked = now;
      if (delta > 0) api.scrollNext();
      else api.scrollPrev();
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [api]);

  return (
    <div className="relative min-w-0" role="region" aria-roledescription="carousel" aria-label={label}>
      <div
        className="overflow-hidden"
        ref={setViewport}
      >
        <div className={cn("flex", gapClassName)}>
          {slides.map((child, index) => (
            <div key={index} className={cn("min-w-0 flex-[0_0_86%] sm:flex-[0_0_340px]", slideClassName)}>
              {child}
            </div>
          ))}
        </div>
      </div>
      {canPrev || canNext ? (
      <>
      <button
        type="button"
        aria-label={`Previous ${label}`}
        disabled={!canPrev}
        onClick={() => api?.scrollPrev()}
        className="absolute -left-2 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white shadow-card disabled:opacity-40 md:-left-3"
      >
        <ChevronLeft className="size-5 text-ink" />
      </button>
      <button
        type="button"
        aria-label={`Next ${label}`}
        disabled={!canNext}
        onClick={() => api?.scrollNext()}
        className="absolute -right-2 top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white shadow-card disabled:opacity-40 md:-right-3"
      >
        <ChevronRight className="size-5 text-ink" />
      </button>
      </>
      ) : null}
    </div>
  );
}

function formatRemaining(iso: string | null, now: number): string {
  if (!iso) return "00:00:00";
  const diff = Math.max(0, new Date(iso).getTime() - now);
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

export function useCountdown(iso: string | null): string {
  const [label, setLabel] = useState("00:00:00");
  useEffect(() => {
    const update = () => setLabel(formatRemaining(iso, Date.now()));
    const timer = window.setInterval(update, 1000);
    const kick = window.setTimeout(update, 0);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(kick);
    };
  }, [iso]);
  return label;
}

export function Countdown({ iso, className }: { iso: string | null; className?: string }) {
  const label = useCountdown(iso);
  return <span className={className}>{label}</span>;
}

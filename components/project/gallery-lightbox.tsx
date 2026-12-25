"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useState } from "react";
import { Cover } from "@/components/home/cover";
import type { DetailMedia } from "@/lib/project-detail";

export function GalleryLightbox({
  media,
  index,
  onIndex,
  onClose,
}: {
  media: DetailMedia[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}) {
  const item = media[index];
  const [touchX, setTouchX] = useState<number | null>(null);
  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex flex-col bg-[rgba(23,20,14,.92)] text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Photo gallery"
      onTouchStart={(event) => setTouchX(event.changedTouches[0]?.clientX ?? null)}
      onTouchEnd={(event) => {
        const start = touchX;
        const end = event.changedTouches[0]?.clientX;
        if (start == null || end == null) return;
        if (end - start > 40) onIndex((index - 1 + media.length) % media.length);
        if (start - end > 40) onIndex((index + 1) % media.length);
      }}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-sm">
          {index + 1} / {media.length}
        </p>
        <button type="button" aria-label="Close gallery" onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-white/10">
          <X className="size-5" />
        </button>
      </div>
      <div className="relative mx-auto flex w-full max-w-5xl flex-1 items-center px-12">
        <button
          type="button"
          aria-label="Previous photo"
          onClick={() => onIndex((index - 1 + media.length) % media.length)}
          className="absolute left-2 grid size-11 place-items-center rounded-full bg-white/10"
        >
          <ChevronLeft />
        </button>
        <div className="relative mx-auto aspect-[16/10] w-full overflow-hidden rounded-[16px]">
          {item.type === "VIDEO" ? (
            <video src={item.url} controls className="h-full w-full object-contain" />
          ) : (
            <Cover src={item.url} alt={item.caption} sizes="90vw" />
          )}
        </div>
        <button
          type="button"
          aria-label="Next photo"
          onClick={() => onIndex((index + 1) % media.length)}
          className="absolute right-2 grid size-11 place-items-center rounded-full bg-white/10"
        >
          <ChevronRight />
        </button>
      </div>
      <p className="px-4 py-4 text-center text-sm text-white/80">{item.caption}</p>
    </div>
  );
}

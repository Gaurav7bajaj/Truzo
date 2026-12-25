"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Cover } from "@/components/home/cover";
import type { DetailMedia } from "@/lib/project-detail";
import { cn } from "@/lib/utils";

const Lightbox = dynamic(() => import("@/components/project/gallery-lightbox").then((mod) => mod.GalleryLightbox));

const TABS = [
  { id: "PHOTO", label: "Photos" },
  { id: "VIDEO", label: "Videos" },
  { id: "TOUR_360", label: "360° Tour" },
  { id: "PROGRESS", label: "Site Progress" },
] as const;

export function GalleryClient({
  media,
  name,
  hero,
}: {
  media: DetailMedia[];
  name: string;
  hero: ReactNode;
}) {
  const available = TABS.filter((tab) => media.some((item) => item.type === tab.id));
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>(available[0]?.id ?? "PHOTO");
  const items = useMemo(() => media.filter((item) => item.type === tab), [media, tab]);
  const photos = media.filter((item) => item.type === "PHOTO");
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const [heroActive, setHeroActive] = useState(true);
  const scroller = useRef<HTMLDivElement>(null);
  const current = items[0] ?? photos[0];
  const mobileItems = items.length ? items : photos;

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(null);
      if (event.key === "ArrowRight") setLightbox((value) => (value === null ? value : (value + 1) % media.length));
      if (event.key === "ArrowLeft") setLightbox((value) => (value === null ? value : (value - 1 + media.length) % media.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox, media.length]);

  function openAt(item: DetailMedia) {
    const index = media.findIndex((row) => row.id === item.id);
    setLightbox(index < 0 ? 0 : index);
  }

  function leaveHero() {
    setHeroActive(false);
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-[20px] bg-night">
        <div className="relative aspect-[4/3] md:aspect-[2/1]">
          {heroActive && tab === "PHOTO" && slide === 0 ? (
            <button type="button" className="absolute inset-0" onClick={() => current && openAt(current)} aria-label="Open gallery">
              {hero}
            </button>
          ) : (
            <>
              <div className="absolute inset-0 hidden md:block">
                {current?.type === "VIDEO" ? (
                  <video src={current.url} controls className="h-full w-full object-cover" />
                ) : (
                  <button type="button" className="absolute inset-0" onClick={() => current && openAt(current)} aria-label="Open gallery">
                    <Cover src={current?.url ?? "/media/fallback-home.svg"} alt={current?.caption ?? name} sizes="(min-width: 1024px) 820px, 100vw" />
                  </button>
                )}
              </div>
              <div
                ref={scroller}
                className="flex h-full snap-x snap-mandatory overflow-x-auto md:hidden"
                onScroll={(event) => {
                  const node = event.currentTarget;
                  const next = Math.round(node.scrollLeft / Math.max(node.clientWidth, 1));
                  setSlide(Math.min(Math.max(next, 0), mobileItems.length - 1));
                }}
              >
                {mobileItems.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    className="relative h-full w-full shrink-0 snap-center bg-night"
                    onClick={() => openAt(item)}
                    aria-label={item.caption}
                  >
                    {index === slide ? (
                      item.type === "VIDEO" ? (
                        <video src={item.url} className="h-full w-full object-cover" muted playsInline preload="none" />
                      ) : (
                        <Cover src={item.url} alt={item.caption} sizes="(max-width: 767px) 100vw, 820px" />
                      )
                    ) : null}
                  </button>
                ))}
              </div>
            </>
          )}
          <span className="absolute bottom-3 right-3 rounded-full bg-[rgba(23,20,14,.72)] px-3 py-1 text-xs font-semibold text-white md:hidden">
            {slide + 1} / {mobileItems.length}
          </span>
          <div className="absolute inset-x-0 bottom-3 flex justify-center md:hidden">
            <div className="flex items-center gap-1.5 rounded-full bg-[rgba(23,20,14,.55)] px-2 py-1.5">
              {mobileItems.slice(0, 8).map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Show photo ${index + 1}`}
                  className={cn("grid size-6 place-items-center rounded-full", index === slide ? "bg-white/20" : "")}
                  onClick={() => {
                    leaveHero();
                    setSlide(index);
                    requestAnimationFrame(() => {
                      scroller.current?.scrollTo({ left: index * (scroller.current?.clientWidth || 0), behavior: "smooth" });
                    });
                  }}
                >
                  <span className={cn("size-2 rounded-full", index === slide ? "bg-white" : "bg-white/50")} />
                </button>
              ))}
            </div>
          </div>
        </div>
        {available.length > 0 ? (
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            {available.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  leaveHero();
                  setTab(item.id);
                  setSlide(0);
                  scroller.current?.scrollTo({ left: 0 });
                }}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[12px] font-semibold",
                  tab === item.id ? "bg-white text-ink" : "bg-[rgba(23,20,14,.55)] text-white",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => setLightbox(0)}
          className="absolute bottom-3 right-3 hidden rounded-full bg-white px-4 py-2 text-[12px] font-bold uppercase tracking-[0.12em] text-ink md:inline-flex"
        >
          View all {photos.length} photos
        </button>
      </div>
      <div className="mt-3 hidden grid-cols-4 gap-3 md:grid">
        {photos.slice(0, 4).map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => openAt(photo)}
            className="relative aspect-[4/3] overflow-hidden rounded-[12px]"
          >
            <Cover src={photo.url} alt={photo.caption} sizes="180px" />
            {index === 3 && photos.length > 4 ? (
              <span className="absolute inset-0 grid place-items-center bg-[rgba(23,20,14,.55)] text-lg font-semibold text-white">
                +{photos.length - 4}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      {lightbox !== null ? (
        <Lightbox media={media} index={lightbox} onIndex={setLightbox} onClose={() => setLightbox(null)} />
      ) : null}
    </div>
  );
}

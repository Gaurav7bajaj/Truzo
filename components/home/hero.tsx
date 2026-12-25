"use client";

import useEmblaCarousel from "embla-carousel-react";
import { ChevronDown, ChevronLeft, ChevronRight, Search, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GlassIconButton } from "@/components/buyer/ui";
import { Cover } from "@/components/home/cover";
import { SearchOverlay } from "@/components/home/search-overlay";
import type { MarketCard } from "@/lib/catalogue";
import type { HomePayload } from "@/lib/home-data";

type HeroScene = { id: string; imageUrl: string; alt: string; videoUrl: string | null };

export function Hero({
  hero,
  suggestions,
  projects = [],
}: {
  hero: HomePayload["hero"];
  suggestions: HomePayload["suggestions"];
  projects?: MarketCard[];
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [active, setActive] = useState(0);
  const scenes: HeroScene[] = [
    { id: "hero", imageUrl: hero.posterUrl, alt: "A luxury estate and formal courtyard in daylight", videoUrl: hero.videoUrl },
    ...projects
      .filter((project) => project.imageUrl && project.imageUrl !== hero.posterUrl)
      .slice(0, 5)
      .map((project) => ({ id: project.slug, imageUrl: project.imageUrl, alt: project.imageAlt || project.name, videoUrl: null })),
  ];
  const [ref, api] = useEmblaCarousel({ align: "start", loop: scenes.length > 1, watchDrag: scenes.length > 1 });

  useEffect(() => {
    if (!api) return;
    const sync = () => setActive(api.selectedScrollSnap());
    sync();
    api.on("select", sync);
    api.on("reInit", sync);
    return () => {
      api.off("select", sync);
      api.off("reInit", sync);
    };
  }, [api]);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || active !== 0) {
      node.pause();
      return;
    }
    node.muted = muted;
    void node.play().catch(() => undefined);
  }, [hero.videoUrl, active, muted]);

  return (
    <section className="relative h-[100svh] min-h-[720px] max-h-[920px] overflow-hidden bg-night text-white" aria-roledescription="carousel" aria-label="Featured homes">
      <div className="absolute inset-0 overflow-hidden" ref={ref}>
        <div className="flex h-full">
          {scenes.map((scene, index) => (
            <div key={scene.id} className="relative h-full min-w-0 flex-[0_0_100%]">
              <Cover src={scene.imageUrl} alt={scene.alt} sizes="100vw" priority={index === 0} />
              {scene.videoUrl ? (
                <video
                  ref={videoRef}
                  className="absolute inset-0 h-full w-full object-cover"
                  poster={scene.imageUrl}
                  muted={muted}
                  playsInline
                  loop
                  autoPlay
                  preload="metadata"
                  aria-label={scene.alt}
                >
                  <source src={scene.videoUrl} type="video/mp4" />
                </video>
              ) : null}
            </div>
          ))}
        </div>
      </div>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(20,16,10,.35) 0%, transparent 22%, transparent 70%, rgba(20,16,10,.45) 100%)",
        }}
      />

      {scenes.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous featured home"
            onClick={() => api?.scrollPrev()}
            className="absolute left-4 top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-card md:left-8"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Next featured home"
            onClick={() => api?.scrollNext()}
            className="absolute right-4 top-1/2 z-10 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-card md:right-8"
          >
            <ChevronRight className="size-5" />
          </button>
        </>
      ) : null}

      <div className="pointer-events-none absolute bottom-[132px] left-6 max-w-[640px] md:left-12">
        <p className="text-[12px] font-semibold uppercase tracking-[0.34em] text-[#F1E4BC]">New homes · Delhi NCR</p>
        <h1 className="mt-4 font-display text-[40px] font-medium leading-[1.02] text-white md:text-[64px]">
          A home, <em className="italic text-[#F3D77A]">chosen with care.</em>
        </h1>
      </div>

      {active === 0 ? (
        <div className="absolute bottom-8 left-6 z-10 md:left-12">
          <GlassIconButton
            circle
            label={muted ? "Unmute film" : "Mute film"}
            onClick={() => {
              const next = !muted;
              setMuted(next);
              if (videoRef.current) videoRef.current.muted = next;
            }}
          >
            {muted ? <VolumeX className="size-5" strokeWidth={1.7} /> : <Volume2 className="size-5" strokeWidth={1.7} />}
          </GlassIconButton>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => document.getElementById("collections")?.scrollIntoView({ behavior: "smooth" })}
        className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-white"
      >
        <span className="grid size-[52px] place-items-center rounded-full bg-[rgba(23,20,14,.72)]">
          <ChevronDown className="size-5" strokeWidth={1.7} />
        </span>
        <span className="text-[12px] font-semibold uppercase tracking-[0.3em]">Scroll to explore</span>
      </button>

      <button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent("open-assist"))}
        className="absolute bottom-8 right-[108px] z-10 inline-flex h-12 items-center rounded-full bg-white px-5 text-[13px] font-bold text-ink md:right-[132px]"
      >
        Ask Truzo AI
      </button>
      <button
        type="button"
        aria-label="Search homes"
        onClick={() => setSearchOpen(true)}
        className="absolute bottom-8 right-6 grid size-[72px] place-items-center rounded-full bg-gold text-night shadow-[0_0_0_10px_rgba(201,162,39,.22)] md:right-12"
      >
        <Search className="size-6" strokeWidth={1.7} />
      </button>

      <SearchOverlay open={searchOpen} suggestions={suggestions} onClose={() => setSearchOpen(false)} />
    </section>
  );
}

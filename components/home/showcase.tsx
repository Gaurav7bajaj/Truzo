"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Cover } from "@/components/home/cover";
import { Rail } from "@/components/home/kit";
import type { HomePayload, HomeReel } from "@/lib/home-data";
import type { MarketCard } from "@/lib/catalogue";

type Scene = {
  id: string;
  videoUrl: string | null;
  posterUrl: string;
  eyebrow: string;
  title: string;
  href: string | null;
};

function ShowcaseVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) {
          node.pause();
          return;
        }
        void node.play().catch(() => undefined);
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [src]);

  return (
    <video
      ref={videoRef}
      className="h-full w-full object-cover"
      poster={poster}
      muted
      playsInline
      loop
      preload="none"
      aria-label={label}
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}

export function Showcase({
  showcase,
  reels = [],
  projects = [],
}: {
  showcase: HomePayload["showcase"];
  reels?: HomeReel[];
  projects?: MarketCard[];
}) {
  const scenes: Scene[] = [
    {
      id: "clubhouse",
      videoUrl: showcase.videoUrl,
      posterUrl: showcase.posterUrl,
      eyebrow: `Inside ${showcase.projectName}`,
      title: "A clubhouse that feels like a private resort",
      href: null,
    },
    ...reels.slice(0, 8).map((reel) => ({
      id: reel.id,
      videoUrl: reel.videoUrl,
      posterUrl: reel.posterUrl,
      eyebrow: `Inside ${reel.name}`,
      title: reel.headline || reel.highlight || reel.name,
      href: `/projects/${reel.slug}`,
    })),
  ];

  if (scenes.length < 3) {
    const used = new Set(scenes.map((scene) => scene.href));
    for (const project of projects) {
      if (scenes.length >= 6) break;
      const href = `/projects/${project.slug}`;
      if (used.has(href)) continue;
      used.add(href);
      scenes.push({
        id: project.slug,
        videoUrl: null,
        posterUrl: project.imageUrl,
        eyebrow: `${project.locality}, ${project.city}`,
        title: project.name,
        href,
      });
    }
  }

  return (
    <section id="showcase" className="site-wrap pb-[60px] pt-[90px] md:pt-[110px]">
      <Rail label="inside the homes" gapClassName="gap-6" slideClassName="flex-[0_0_88%] md:flex-[0_0_72%] xl:flex-[0_0_62%]">
        {scenes.map((scene) => {
          const body = (
            <div className="relative aspect-[16/7] overflow-hidden rounded-[24px] bg-night">
              {scene.videoUrl ? (
                <ShowcaseVideo src={scene.videoUrl} poster={scene.posterUrl} label={scene.eyebrow} />
              ) : (
                <Cover src={scene.posterUrl} alt={scene.title} sizes="(min-width: 1280px) 62vw, (min-width: 768px) 72vw, 88vw" />
              )}
              <div className="absolute bottom-5 left-5 max-w-md rounded-2xl bg-page/92 px-[26px] py-5 md:bottom-8 md:left-8">
                <p className="text-[12px] font-semibold uppercase tracking-[0.28em] text-gold-label">{scene.eyebrow}</p>
                <p className="mt-2 font-display text-[28px] font-medium leading-tight text-ink">
                  {scene.id === "clubhouse" ? (
                    <>
                      A clubhouse that feels like a <em className="italic text-gold-text">private resort</em>
                    </>
                  ) : (
                    scene.title
                  )}
                </p>
              </div>
            </div>
          );
          return scene.href ? (
            <Link key={scene.id} href={scene.href} className="block">
              {body}
            </Link>
          ) : (
            <div key={scene.id}>{body}</div>
          );
        })}
      </Rail>
    </section>
  );
}

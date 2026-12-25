"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProjectCard } from "@/components/buyer/project-card";
import { OutlinePill, SectionHeader } from "@/components/buyer/ui";
import { useBrowse } from "@/components/home/browse";
import { Cover } from "@/components/home/cover";
import { Rail } from "@/components/home/kit";
import { matchesCity } from "@/lib/cities";
import type { MarketCard } from "@/lib/catalogue";
import { formatIndianInteger, formatPriceSpaced } from "@/lib/format";
import type { HomeDeal, HomePayload } from "@/lib/home-data";

export function Collections({ items }: { items: HomePayload["collections"] }) {
  return (
    <section id="collections" className="site-wrap scroll-mt-24 pb-[60px] pt-[90px] md:pt-[110px]">
      <SectionHeader
        eyebrow="Curated collections"
        title="Homes for"
        italic="every chapter"
        subtitle="Four ways to begin, each curated by our local experts."
        action={<OutlinePill href="/homes">Browse all →</OutlinePill>}
      />
      <div className="mt-10">
        <Rail label="collections" gapClassName="gap-[22px]" slideClassName="flex-[0_0_82%] md:flex-[0_0_calc(46%-12px)] xl:flex-[0_0_calc(30%-15px)]">
          {items.map((item, index) => (
            <Link key={item.key} href={item.href} className="card-lift group relative block overflow-hidden rounded-[18px] shadow-card">
              <div className="relative aspect-[16/10]">
                <Cover
                  src={item.imageUrl}
                  alt={item.title}
                  sizes="(min-width: 1280px) 30vw, (min-width: 768px) 46vw, 82vw"
                  className="transition duration-500 group-hover:scale-105"
                  priority={index === 0}
                />
                <div className="photo-shade absolute inset-0" />
                <p className="absolute bottom-5 left-5 font-display text-[30px] font-medium text-white">{item.title}</p>
              </div>
            </Link>
          ))}
        </Rail>
      </div>
    </section>
  );
}

export function Featured({ projects, saved }: { projects: MarketCard[]; saved: string[] }) {
  const browse = useBrowse();
  const savedSet = new Set(saved);
  const needle = browse.query.trim().toLowerCase();
  const featured = projects.filter((project) => project.featured);
  const pool = (featured.length > 0 ? featured : projects).filter((project) => {
    if (!matchesCity(project, browse.city)) return false;
    if (browse.developer && project.developer !== browse.developer) return false;
    if (!needle) return true;
    return `${project.name} ${project.locality} ${project.developer} ${project.city}`.toLowerCase().includes(needle);
  });
  const filtered = Boolean(needle || browse.developer || (browse.city && browse.city !== "ALL"));
  const shown =
    pool.length > 3
      ? pool
      : pool.length > 0 && !filtered
        ? [...pool, ...projects.filter((project) => !pool.some((item) => item.slug === project.slug))].slice(0, 12)
        : pool.length > 0
          ? pool
          : featured;

  return (
    <section id="featured" className="site-wrap scroll-mt-24 pb-[60px] pt-[90px] md:pt-[110px]">
      <SectionHeader
        eyebrow="Handpicked"
        title="Featured"
        italic="projects"
        subtitle="RERA-registered homes from developers families already trust."
        action={<OutlinePill href="/homes">View all projects →</OutlinePill>}
      />
      <div className="mt-10">
        <Rail label="featured projects" gapClassName="gap-7" slideClassName="flex-[0_0_86%] md:flex-[0_0_calc(50%-14px)] xl:flex-[0_0_calc(33.333%-19px)]">
          {shown.map((project) => (
            <ProjectCard key={project.slug} data={project} saved={savedSet.has(project.slug)} />
          ))}
        </Rail>
      </div>
    </section>
  );
}

function spacedCountdown(iso: string | null, now: number): string {
  if (!iso) return "00 : 00 : 00";
  const diff = Math.max(0, new Date(iso).getTime() - now);
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(" : ");
}

function LiveCountdown({ iso }: { iso: string | null }) {
  const [label, setLabel] = useState("00 : 00 : 00");
  useEffect(() => {
    const update = () => setLabel(spacedCountdown(iso, Date.now()));
    const timer = window.setInterval(update, 1000);
    const kick = window.setTimeout(update, 0);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(kick);
    };
  }, [iso]);
  return <span className="font-semibold tabular-nums text-ink">{label}</span>;
}

export function Deals({ deals, nextDropAt }: { deals: HomeDeal[]; nextDropAt: string | null }) {
  const shown = deals.slice(0, 12);
  return (
    <section id="deals" className="site-wrap scroll-mt-24 pb-[60px] pt-[90px] md:pt-[110px]">
      <SectionHeader
        eyebrow="For a limited time"
        title="Deals"
        italic="for you"
        subtitle={
          <>
            Verified developer offers. This week&apos;s lightning deals close in <LiveCountdown iso={nextDropAt} />
          </>
        }
        action={<OutlinePill href="/">All {deals.length} deals →</OutlinePill>}
      />
      <div className="mt-10">
        <Rail label="deals" gapClassName="gap-7" slideClassName="flex-[0_0_86%] md:flex-[0_0_calc(50%-14px)] xl:flex-[0_0_calc(33.333%-19px)]">
        {shown.map((deal) => {
          const offered = deal.unitsOffered ?? 0;
          const used = offered > 0 ? Math.min(100, Math.round((deal.unitsClaimed / offered) * 100)) : 0;
          const eyebrow =
            deal.giftValue > 0 && deal.giftValue >= deal.referencePrice - deal.dealPrice
              ? `Gift worth ₹ ${formatIndianInteger(deal.giftValue)}`
              : `Save ₹ ${formatIndianInteger(deal.savings)}`;
          return (
            <Link
              key={deal.id}
              href={`/projects/${deal.slug}?offer=${encodeURIComponent(deal.id)}`}
              className="card-lift block h-full rounded-[20px] border border-deal-border bg-card p-7 shadow-card"
            >
              <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-gold-label">{eyebrow}</p>
              <h3 className="mt-3 font-display text-[30px] font-medium leading-tight text-ink">{deal.title}</h3>
              <p className="mt-1 text-[15px] text-muted-2">
                {deal.locality} · {deal.bhkLabel}
              </p>
              <p className="mt-5">
                <span className="font-display text-[34px] font-semibold text-ink">{formatPriceSpaced(deal.dealPrice)}</span>
                {deal.referencePrice > deal.dealPrice ? (
                  <span className="ml-3 text-[16px] text-[#8F887A] line-through">{formatPriceSpaced(deal.referencePrice)}</span>
                ) : null}
              </p>
              <div className="mt-5 h-[3px] overflow-hidden rounded-full bg-[#F1EBDC]">
                <div className="h-full bg-gold" style={{ width: `${used}%` }} />
              </div>
              <p className="mt-2 text-[13px] text-muted">
                {offered > 0 ? `${deal.unitsClaimed} of ${offered} units claimed` : "Limited units"}
              </p>
            </Link>
          );
        })}
        </Rail>
      </div>
    </section>
  );
}

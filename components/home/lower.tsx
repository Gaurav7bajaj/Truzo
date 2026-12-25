"use client";

import { MapPin } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SectionHeader } from "@/components/buyer/ui";
import { Cover } from "@/components/home/cover";
import { Rail } from "@/components/home/kit";
import { EmiControls } from "@/components/home/emi-controls";
import { formatIndianInteger } from "@/lib/format";
import type { HomeLocality, HomePayload } from "@/lib/home-data";

export function LoanTeaser({ banks }: { banks: HomePayload["banks"] }) {
  const lowest = banks.reduce((min, bank) => Math.min(min, bank.rateFrom), 8.1);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h2 className="font-display text-4xl font-medium text-ink">Estimate your EMI</h2>
        <p className="mt-2 text-[17px] text-muted">A reducing-balance read. The bank confirms the final figure.</p>
        <EmiControls />
      </div>
      <div className="rounded-[20px] border border-hairline bg-card p-6">
        <h3 className="font-display text-3xl font-medium text-ink">Compare {banks.length} banks</h3>
        <p className="mt-2 text-sm text-muted">Lowest rate from {lowest.toFixed(2)}%</p>
        <div className="mt-5 grid grid-cols-4 gap-3">
          {banks.slice(0, 8).map((bank) => (
            <div key={bank.name} className="flex aspect-square flex-col items-center justify-center rounded-2xl bg-page p-2 text-center">
              <div className="relative size-12">
                <Cover src={bank.logoUrl} alt="" sizes="80px" />
              </div>
              <span className="mt-1 line-clamp-2 text-[11px] font-semibold text-ink">{bank.name}</span>
            </div>
          ))}
        </div>
        <Link href="/login?callbackUrl=/account/loans" className="mt-6 inline-flex h-12 items-center rounded-full bg-gold px-6 text-[13px] font-bold uppercase tracking-[0.14em] text-night">
          Check eligibility
        </Link>
      </div>
    </div>
  );
}

export function Localities({ localities }: { localities: HomeLocality[] }) {
  const shown = localities.slice(0, 16);
  return (
    <section id="localities" className="site-wrap scroll-mt-24 pb-[60px] pt-[90px] md:pt-[110px]">
      <SectionHeader
        eyebrow="Top localities"
        title="Explore Delhi NCR"
        italic="by locality"
        subtitle="Areas worth exploring for your next home."
      />
      <div className="mt-10">
        <Rail label="localities" gapClassName="gap-[22px]" slideClassName="flex-[0_0_78%] sm:flex-[0_0_calc(46%-12px)] xl:flex-[0_0_calc(25%-17px)]">
        {shown.map((item) => (
          <Link key={item.slug} href={`/homes?locality=${item.slug}`} className="card-lift relative block aspect-square overflow-hidden rounded-[18px] shadow-card">
            <Cover src={item.imageUrl} alt={`${item.name}, ${item.city}`} sizes="(min-width: 1280px) 25vw, (min-width: 640px) 46vw, 78vw" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,16,10,.15),rgba(20,16,10,.75))]" />
            <MapPin className="absolute left-5 top-5 size-5 text-gold-on-dark" strokeWidth={1.7} />
            <div className="absolute inset-x-5 bottom-5 text-white">
              <p className="font-display text-[30px] font-medium leading-none">{item.name}</p>
              <p className="mt-2 text-[12px] font-bold uppercase tracking-[0.2em] text-gold-on-dark">
                {item.count} {item.count === 1 ? "project" : "projects"}
              </p>
              <p className="mt-1 text-[14px]">₹ {formatIndianInteger(item.avgPsf)} / sq ft avg</p>
            </div>
          </Link>
        ))}
        </Rail>
      </div>
    </section>
  );
}

function Stat({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setShown(value);
        return;
      }
      setShown(0);
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / 900);
        setShown(Math.round(value * progress));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return (
    <div ref={ref} className="border-r border-hairline-2 px-4 py-8 text-center">
      <p className="font-display text-[54px] font-medium leading-none text-gold-text">
        {shown.toLocaleString("en-IN")}
        {suffix}
      </p>
      <p className="mt-3 text-[15px] text-ink-soft">{label}</p>
    </div>
  );
}

export function Trust({ trust }: { trust: HomePayload["trust"] }) {
  return (
    <section id="trust" className="site-wrap scroll-mt-24 pb-[60px] pt-[90px] md:pt-[110px]">
      <SectionHeader align="center" eyebrow="The ApnaGhar way" title="Why families choose" italic="ApnaGhar" />
      <div className="mt-12 border-y border-hairline-2">
        <Rail label="trust figures" gapClassName="gap-0" slideClassName="flex-[0_0_72%] sm:flex-[0_0_46%] xl:flex-[0_0_30%]">
          <Stat value={trust.families} suffix="+" label="families moved in" />
          <Stat value={trust.projects} suffix="+" label="RERA-registered projects" />
          <Stat value={trust.experts} suffix="+" label="verified local experts" />
          <Stat value={trust.banks} suffix=" banks" label="to compare home loans" />
        </Rail>
      </div>
      <p className="mx-auto mt-10 max-w-[620px] text-center text-[17px] leading-7 text-muted">
        One named expert from your first visit to your keys, all-inclusive prices, and no calls from anyone you didn&apos;t ask to hear from.
      </p>
      <div className="mt-8 flex justify-center">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("open-enquiry"))}
          className="rounded-full bg-gold px-8 py-4 text-[13px] font-bold uppercase tracking-[0.16em] text-night"
        >
          Talk to an expert
        </button>
      </div>
    </section>
  );
}

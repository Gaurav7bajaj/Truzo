"use client";

import { ArrowRight, Check, Sparkles } from "lucide-react";
import { partnerPackages, partnerPackagesNote } from "@/content/partnerPackages";

export function PartnerPackages() {
  function focusLogin() {
    const card = document.getElementById("partner-login-card");
    if (card) {
      card.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    window.setTimeout(() => {
      const phoneInput = document.getElementById("partner-phone") as HTMLInputElement | null;
      phoneInput?.focus();
    }, 350);
  }

  return (
    <section aria-labelledby="partner-packages-heading" className="mt-12">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[12px] font-bold uppercase tracking-[0.22em] text-[#8A6A12]">
          Broker Deal Packages
        </p>
        <h2
          id="partner-packages-heading"
          className="mt-2 font-display text-[32px] font-semibold leading-[1.08] text-[#17140E] md:text-[44px]"
        >
          Exclusive deals at{" "}
          <em className="italic text-[#A9851C]">exclusive prices</em>
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#5C564B] md:text-base">
          Choose a Truzo broker package and hand-pick the exact deals you want from our exclusive
          project offers — every pack lets you select deals freely across projects.
        </p>
      </div>

      <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-3">
        {partnerPackages.map((pkg) => {
          const isFeatured = Boolean(pkg.featured);

          return (
            <article
              key={pkg.id}
              className={
                isFeatured
                  ? "relative flex flex-col justify-between rounded-[24px] border-t-4 border-[#C9A227] bg-[#17140E] p-7 text-white shadow-[0_24px_56px_rgba(23,20,14,0.18)] md:p-8"
                  : "relative flex flex-col justify-between rounded-[24px] border border-white/10 bg-[#17140E] p-7 text-white shadow-[0_20px_48px_rgba(23,20,14,0.14)] md:p-8"
              }
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-[28px] font-semibold leading-none text-white">
                    {pkg.name}
                  </h3>
                  <span
                    className={
                      isFeatured
                        ? "inline-flex items-center gap-1 rounded-full bg-[#C9A227] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#17140E]"
                        : "inline-flex items-center rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#E5C766]"
                    }
                  >
                    {isFeatured ? <Sparkles className="size-3" aria-hidden="true" /> : null}
                    {pkg.badge}
                  </span>
                </div>

                <div className="mt-6 flex items-baseline gap-3">
                  <span className="font-sans text-[40px] font-bold leading-none tracking-tight tabular-nums text-white md:text-[44px]">
                    {pkg.priceLabel}
                  </span>
                  <span className="rounded-full bg-white/10 px-3 py-1 font-sans text-xs font-semibold tabular-nums text-[#E5C766]">
                    {pkg.dealsCount} Exclusive Deals
                  </span>
                </div>
                <p className="mt-2 font-sans text-xs font-medium tabular-nums text-white/65">
                  {pkg.perDealLabel} · Pick any {pkg.dealsCount} deals from Truzo&apos;s catalog
                </p>

                <p className="mt-5 text-sm leading-6 text-white/80">{pkg.summary}</p>

                <ul className="mt-6 space-y-3 border-t border-white/10 pt-6 text-sm text-white/90">
                  {pkg.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 leading-5">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#C9A227]/20 text-[#E5C766]">
                        <Check className="size-3.5" aria-hidden="true" />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={focusLogin}
                className={
                  isFeatured
                    ? "mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#C9A227] px-5 text-sm font-bold text-[#17140E] transition hover:bg-[#D8B43C]"
                    : "mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#FBFAF7] px-5 text-sm font-semibold text-[#17140E] transition hover:bg-[#F3E8C4]"
                }
              >
                <span>{pkg.ctaLabel}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </article>
          );
        })}
      </div>

      <p className="mt-5 text-center text-xs leading-5 text-[#5C564B]">{partnerPackagesNote}</p>
    </section>
  );
}

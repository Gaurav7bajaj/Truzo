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
                  : pkg.id === "pro"
                    ? "relative flex flex-col justify-between rounded-[24px] border border-[#DFCE9D] bg-[#FBFAF7] p-7 text-[#17140E] shadow-[0_16px_40px_rgba(23,20,14,0.07)] md:p-8"
                    : "relative flex flex-col justify-between rounded-[24px] border border-[#E8E0CC] bg-white p-7 text-[#17140E] shadow-[0_16px_40px_rgba(23,20,14,0.06)] md:p-8"
              }
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3
                    className={
                      isFeatured
                        ? "font-display text-[28px] font-semibold leading-none text-white"
                        : "font-display text-[28px] font-semibold leading-none text-[#17140E]"
                    }
                  >
                    {pkg.name}
                  </h3>
                  <span
                    className={
                      isFeatured
                        ? "inline-flex items-center gap-1 rounded-full bg-[#C9A227] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#17140E]"
                        : "inline-flex items-center rounded-full bg-[#F3E8C4] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8A6A12]"
                    }
                  >
                    {isFeatured ? <Sparkles className="size-3" aria-hidden="true" /> : null}
                    {pkg.badge}
                  </span>
                </div>

                <div className="mt-6 flex items-baseline gap-3">
                  <span
                    className={
                      isFeatured
                        ? "font-display text-[52px] font-semibold leading-none tracking-tight text-white"
                        : "font-display text-[52px] font-semibold leading-none tracking-tight text-[#17140E]"
                    }
                  >
                    {pkg.priceLabel}
                  </span>
                  <span
                    className={
                      isFeatured
                        ? "rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#E5C766]"
                        : "rounded-full bg-[#F6F3EC] px-3 py-1 text-xs font-semibold text-[#8A6A12]"
                    }
                  >
                    {pkg.dealsCount} Exclusive Deals
                  </span>
                </div>
                <p
                  className={
                    isFeatured
                      ? "mt-2 text-xs font-medium text-white/65"
                      : "mt-2 text-xs font-medium text-[#5C564B]"
                  }
                >
                  {pkg.perDealLabel} · Pick any {pkg.dealsCount} deals from Truzo&apos;s catalog
                </p>

                <p
                  className={
                    isFeatured
                      ? "mt-5 text-sm leading-6 text-white/80"
                      : "mt-5 text-sm leading-6 text-[#5C564B]"
                  }
                >
                  {pkg.summary}
                </p>

                <ul
                  className={
                    isFeatured
                      ? "mt-6 space-y-3 border-t border-white/10 pt-6 text-sm text-white/90"
                      : "mt-6 space-y-3 border-t border-[#EDE7DA] pt-6 text-sm text-[#17140E]"
                  }
                >
                  {pkg.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 leading-5">
                      <span
                        className={
                          isFeatured
                            ? "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#C9A227]/20 text-[#E5C766]"
                            : "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[#F3E8C4] text-[#8A6A12]"
                        }
                      >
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
                    : "mt-8 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#17140E] px-5 text-sm font-semibold text-white transition hover:bg-[#2C271E]"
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

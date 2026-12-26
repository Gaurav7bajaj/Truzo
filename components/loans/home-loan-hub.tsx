"use client";

import Link from "next/link";
import { Calculator, ChevronRight, Landmark } from "lucide-react";
import { useMemo, useState } from "react";
import { RangeSlider } from "@/components/ui/slider";
import {
  LENDER_CATEGORIES,
  type HomeLoanLender,
  type LenderCategory,
} from "@/content/homeLoanLenders";
import { calculateEmi, roundRupee } from "@/lib/emi";
import { formatINR, formatIndianInteger } from "@/lib/format";
import { cn } from "@/lib/utils";

function formatRate(rate: number): string {
  return `${Number(rate.toFixed(2))}%`;
}

export function HomeLoanHub({
  lenders,
  monthLabel,
}: {
  lenders: HomeLoanLender[];
  monthLabel: string;
}) {
  const [amount, setAmount] = useState(80_00_000);
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(8.4);
  const [appliedLender, setAppliedLender] = useState<string | null>(null);
  const [category, setCategory] = useState<LenderCategory>("nationalized");
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const calculation = useMemo(() => calculateEmi(amount, rate, years), [amount, rate, years]);
  const monthlyEmi = roundRupee(calculation.emi);
  const totalInterest = roundRupee(calculation.totalInterest);
  const totalPayable = roundRupee(calculation.totalPayable);
  const principalShare = totalPayable > 0 ? Math.round((amount / totalPayable) * 100) : 50;

  const activeCategoryMeta =
    LENDER_CATEGORIES.find((item) => item.id === category) ?? LENDER_CATEGORIES[0];

  const visibleLenders = useMemo(
    () => lenders.filter((lender) => lender.category === category),
    [category, lenders],
  );

  function applyLenderRate(lender: HomeLoanLender) {
    setRate(lender.rateFrom);
    setAppliedLender(lender.name);
  }

  function openEnquiry() {
    window.dispatchEvent(new Event("open-enquiry"));
  }

  return (
    <div className="mt-10 lg:grid lg:grid-cols-[350px_minmax(0,1fr)] lg:items-start lg:gap-8">
      {/* Left Sticky EMI Calculator */}
      <aside
        aria-label="EMI calculator"
        className="mb-10 lg:sticky lg:top-[156px] lg:mb-0 lg:max-h-[calc(100vh-172px)] lg:overflow-y-auto"
      >
        <div className="rounded-[22px] border border-hairline-2 bg-white p-6 shadow-card">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-page text-gold-label">
              <Calculator className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-label">
                EMI calculator
              </p>
              <h2 className="font-display text-[26px] font-medium leading-tight text-ink">
                Estimate your EMI
              </h2>
            </div>
          </div>

          <p className="mt-2 text-xs leading-5 text-ink-soft">
            A reducing-balance read. Adjusting tenure also updates every bank&apos;s EMI per lakh on the right.
          </p>

          {appliedLender ? (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-gold/40 bg-page px-3 py-2 text-xs">
              <span className="truncate font-medium text-ink">
                Using <strong className="font-semibold">{appliedLender.replace(" Home Loan", "")}</strong> rate
              </span>
              <button
                type="button"
                onClick={() => setAppliedLender(null)}
                className="shrink-0 font-semibold text-gold-label hover:underline"
              >
                Reset
              </button>
            </div>
          ) : null}

          <div className="mt-5 space-y-5 font-sans tabular-nums">
            <RangeSlider
              label="Loan amount"
              min={5_00_000}
              max={10_00_00_000}
              step={1_00_000}
              value={amount}
              onValueChange={setAmount}
              format={formatINR}
            />
            <RangeSlider
              label="Tenure"
              min={5}
              max={30}
              value={years}
              onValueChange={setYears}
              format={(value) => `${value} years`}
            />
            <RangeSlider
              label="Interest rate"
              min={6.5}
              max={14}
              step={0.05}
              value={rate}
              onValueChange={(value) => {
                setRate(value);
                setAppliedLender(null);
              }}
              format={(value) => `${value.toFixed(2)}%`}
            />
          </div>

          <div className="mt-6 rounded-2xl border border-hairline bg-page p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-soft">
              Monthly EMI
            </p>
            <p className="mt-1 font-sans text-3xl font-bold tracking-tight tabular-nums text-ink">
              {formatINR(monthlyEmi)}
              <span className="ml-1 text-xs font-medium text-ink-soft">/ month</span>
            </p>

            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-hairline-2">
              <div
                className="h-full rounded-full bg-gold transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, principalShare))}%` }}
              />
            </div>

            <dl className="mt-4 space-y-2 text-xs font-sans tabular-nums">
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-ink-soft">
                  <span className="size-2 rounded-full bg-gold" aria-hidden="true" />
                  Principal amount
                </dt>
                <dd className="font-semibold text-ink">{formatINR(amount)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-ink-soft">
                  <span className="size-2 rounded-full bg-hairline-2" aria-hidden="true" />
                  Total interest
                </dt>
                <dd className="font-semibold text-ink">{formatINR(totalInterest)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-hairline pt-2">
                <dt className="font-semibold text-ink">Total payable</dt>
                <dd className="font-bold text-ink">{formatINR(totalPayable)}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <Link
              href="/login?callbackUrl=/account/loans"
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-gold px-6 text-[12px] font-bold uppercase tracking-[0.14em] text-night transition hover:brightness-95"
            >
              Check eligibility
            </Link>
            <button
              type="button"
              onClick={openEnquiry}
              className="inline-flex h-10 w-full items-center justify-center rounded-full border border-hairline-2 bg-white px-5 text-xs font-semibold text-ink transition hover:border-ink"
            >
              Talk to a loan advisor
            </button>
          </div>
        </div>
      </aside>

      {/* Right Lender Comparison Showcase */}
      <div className="min-w-0">
        <div
          role="tablist"
          aria-label="Lender category"
          className="flex flex-wrap items-center gap-2.5"
        >
          {LENDER_CATEGORIES.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.id)}
                className={cn(
                  "rounded-full border px-5 py-2.5 text-sm font-semibold transition",
                  active
                    ? "border-ink bg-ink text-white shadow-sm"
                    : "border-hairline-2 bg-white text-ink-soft hover:border-ink/40 hover:text-ink",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[28px] font-medium leading-tight text-ink md:text-[34px]">
            {activeCategoryMeta.heading}{" "}
            <span className="font-sans text-lg font-medium text-ink-soft md:text-xl">
              – {monthLabel}
            </span>
          </h2>
          <p className="text-xs font-medium text-ink-soft">
            EMI per lakh shown for <span className="font-semibold tabular-nums text-ink">{years} yrs</span>
          </p>
        </div>

        <div className="mt-5 space-y-4">
          {visibleLenders.map((lender) => {
            const emiPerLakhLow = roundRupee(calculateEmi(1_00_000, lender.rateFrom, years).emi);
            const emiPerLakhHigh = roundRupee(calculateEmi(1_00_000, lender.rateTo, years).emi);
            const isSelected = appliedLender === lender.name;
            const isExpanded = Boolean(expandedNotes[lender.slug]);

            return (
              <article
                key={lender.slug}
                className={cn(
                  "overflow-hidden rounded-[18px] border bg-white shadow-card transition",
                  isSelected
                    ? "border-ink ring-1 ring-ink/10"
                    : "border-hairline-2 hover:border-gold/70",
                )}
              >
                {/* Header strip matching screenshot with left color accent */}
                <div
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-page/65 px-5 py-4"
                  style={{ borderLeft: `4px solid ${lender.accentColor}` }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-hairline bg-white text-ink">
                      <Landmark className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => applyLenderRate(lender)}
                        title="Preview this bank's starting rate in the EMI calculator"
                        className="text-left text-[15px] font-semibold text-ink underline decoration-ink/35 underline-offset-4 transition hover:text-gold-label hover:decoration-gold-label md:text-base"
                      >
                        {lender.name}
                      </button>
                      {lender.truzoBenefit ? (
                        <p className="mt-0.5 text-[11px] font-semibold text-gold-label">
                          {lender.truzoBenefit}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => applyLenderRate(lender)}
                      className={cn(
                        "rounded-full border px-3.5 py-2 text-xs font-semibold transition",
                        isSelected
                          ? "border-gold bg-page text-gold-label"
                          : "border-hairline-2 bg-white text-ink-soft hover:border-ink hover:text-ink",
                      )}
                    >
                      {isSelected ? "Rate applied" : "Use rate"}
                    </button>
                    <button
                      type="button"
                      onClick={openEnquiry}
                      className="inline-flex items-center gap-1 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-gold hover:text-night"
                    >
                      Enquire Now
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* 5-column lender metrics */}
                <div className="grid grid-cols-2 gap-x-5 gap-y-4 px-5 py-5 font-sans sm:grid-cols-3 xl:grid-cols-5">
                  <div>
                    <p className="text-xs font-medium text-ink-soft">Interest Rate</p>
                    <p className="mt-1.5 text-sm font-semibold tabular-nums text-ink">
                      {formatRate(lender.rateFrom)} – {formatRate(lender.rateTo)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-ink-soft">Loan Amount</p>
                    <p className="mt-1.5 text-sm font-semibold tabular-nums text-ink">
                      {lender.loanAmountLabel}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-ink-soft">EMI Per Lakh</p>
                    <p className="mt-1.5 text-sm font-semibold tabular-nums text-ink">
                      ₹{formatIndianInteger(emiPerLakhLow)} – ₹{formatIndianInteger(emiPerLakhHigh)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-ink-soft">Processing Fees</p>
                    <p className="mt-1.5 text-sm font-medium leading-snug text-ink">
                      {lender.processingFees}
                    </p>
                  </div>

                  <div className="col-span-2 sm:col-span-2 xl:col-span-1">
                    <p className="text-xs font-medium text-ink-soft">Pre-Payment Charges</p>
                    <div className="mt-1.5 text-sm font-medium leading-snug text-ink">
                      {lender.prepaymentSummary === "NIL" ? (
                        <span>NIL</span>
                      ) : (
                        <ul className="list-disc pl-4 space-y-1 text-xs leading-5">
                          <li>{lender.prepaymentSummary}</li>
                          {isExpanded && lender.prepaymentDetails ? (
                            <li className="text-ink-soft">{lender.prepaymentDetails}</li>
                          ) : null}
                        </ul>
                      )}
                      {lender.prepaymentDetails ? (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedNotes((prev) => ({
                              ...prev,
                              [lender.slug]: !prev[lender.slug],
                            }))
                          }
                          className="mt-1 text-xs font-semibold text-gold-label hover:underline"
                        >
                          {isExpanded ? "less" : "... more"}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

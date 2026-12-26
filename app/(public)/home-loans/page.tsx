import type { Metadata } from "next";
import { HomeLoanHub } from "@/components/loans/home-loan-hub";
import { mergeDbBanksWithLenders } from "@/content/homeLoanLenders";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Home Loans" };

export default async function HomeLoansPage() {
  const banks = await prisma.bank.findMany({
    include: { rates: { orderBy: { effectiveFrom: "desc" }, take: 1 } },
    orderBy: { name: "asc" },
  });

  const lenders = mergeDbBanksWithLenders(
    banks.map((bank) => ({
      slug: bank.slug,
      name: bank.name,
      processingFeeLabel: bank.processingFeeLabel,
      maxTenureYears: bank.maxTenureYears,
      gapBenefit: bank.gapBenefit,
      rateFrom: bank.rates[0]?.rateFrom ?? null,
      rateTo: bank.rates[0]?.rateTo ?? null,
    })),
  );

  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <section className="mx-auto w-full max-w-[1400px] bg-page px-4 pb-24 pt-12 md:px-8 md:pt-16 lg:px-10">
      <p className="text-[12px] font-semibold uppercase tracking-[0.34em] text-gold-label">
        Home loans
      </p>
      <h1 className="mt-4 font-display text-[40px] font-medium leading-[1.06] text-ink md:text-[56px]">
        Compare the <em className="italic text-gold-text">monthly figure</em>
      </h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft md:text-base">
        Estimate your monthly EMI on the left and compare live home loan rates, loan limits, processing fees, and pre-payment terms across Nationalized Banks, Private Banks, and NBFCs.
      </p>

      <HomeLoanHub lenders={lenders} monthLabel={monthLabel} />
    </section>
  );
}

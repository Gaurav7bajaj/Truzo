import type { Metadata } from "next";
import { LoanTeaser } from "@/components/home/lower";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Home Loans" };

export default async function HomeLoansPage() {
  const banks = await prisma.bank.findMany({
    include: { rates: { orderBy: { effectiveFrom: "desc" }, take: 1 } },
    orderBy: { name: "asc" },
  });

  return (
    <section className="site-wrap bg-page pb-24 pt-16">
      <p className="text-[12px] font-semibold uppercase tracking-[0.34em] text-gold-label">Home loans</p>
      <h1 className="mt-4 font-display text-[40px] font-medium text-ink md:text-[60px]">
        Compare the <em className="italic text-gold-text">monthly figure</em>
      </h1>
      <div className="mt-10">
        <LoanTeaser
          banks={banks.map((bank) => ({
            name: bank.name,
            logoUrl: bank.logoUrl,
            rateFrom: bank.rates[0]?.rateFrom ?? 8.5,
          }))}
        />
      </div>
    </section>
  );
}

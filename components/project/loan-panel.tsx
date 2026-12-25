"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RangeSlider } from "@/components/ui/slider";
import { startProjectLoan } from "@/lib/project-actions";
import { calculateEmi, roundRupee } from "@/lib/emi";
import { formatINR, formatIndianInteger } from "@/lib/format";
import type { ProjectDetail } from "@/lib/project-detail";

export function LoanPanel({ project }: { project: ProjectDetail }) {
  const router = useRouter();
  const [amount, setAmount] = useState(Math.round(project.priceMin * 0.8));
  const [years, setYears] = useState(20);
  const [rate, setRate] = useState(project.banks[0]?.rateFrom ?? 8.4);
  const result = calculateEmi(amount, rate, years);
  const lowest = Math.min(...project.banks.map((bank) => roundRupee(calculateEmi(amount, bank.rateFrom, Math.min(years, bank.maxTenureYears)).emi)));
  const principalShare = result.totalPayable ? amount / result.totalPayable : 0.7;

  const rows = useMemo(
    () =>
      project.banks.map((bank) => ({
        ...bank,
        emi: roundRupee(calculateEmi(amount, bank.rateFrom, Math.min(years, bank.maxTenureYears)).emi),
      })),
    [amount, project.banks, years],
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <RangeSlider label="Loan amount" min={10_00_000} max={Math.max(project.priceMin, 50_00_000)} step={50_000} value={amount} onValueChange={setAmount} format={formatINR} />
        <div className="mt-5">
          <RangeSlider label="Tenure" min={5} max={30} value={years} onValueChange={setYears} format={(value) => `${value} years`} />
        </div>
        <div className="mt-5">
          <RangeSlider label="Interest" min={7} max={12} step={0.05} value={rate} onValueChange={setRate} format={(value) => `${value.toFixed(2)}%`} />
        </div>
        <div className="mt-6 flex items-center gap-6">
          <svg viewBox="0 0 42 42" className="size-28" aria-hidden>
            <circle cx="21" cy="21" r="15.9" fill="none" stroke="#EDE7DA" strokeWidth="6" />
            <circle
              cx="21"
              cy="21"
              r="15.9"
              fill="none"
              stroke="#C9A227"
              strokeWidth="6"
              strokeDasharray={`${principalShare * 100} ${100 - principalShare * 100}`}
              strokeDashoffset="25"
            />
          </svg>
          <div>
            <p className="text-sm text-muted">Monthly EMI</p>
            <p className="font-display text-4xl font-semibold text-gold-text">{formatINR(roundRupee(result.emi))}</p>
            <p className="mt-2 text-sm text-muted">Interest {formatINR(roundRupee(result.totalInterest))}</p>
            <p className="text-sm text-muted">Total payable {formatINR(roundRupee(result.totalPayable))}</p>
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead>
            <tr className="border-b border-hairline text-[12px] font-semibold uppercase tracking-[0.14em] text-gold-label">
              <th className="py-3 pr-3">Bank</th>
              <th className="whitespace-nowrap pr-3">Rate from</th>
              <th className="pr-3">Fee</th>
              <th className="whitespace-nowrap pr-3">Tenure</th>
              <th className="whitespace-nowrap">EMI</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((bank) => (
              <tr key={bank.name} className="border-b border-hairline">
                <td className="py-3 font-semibold text-ink">
                  {bank.name}
                  {bank.approved ? <span className="ml-2 text-xs font-semibold text-rera">Pre-approved</span> : null}
                  {bank.emi === lowest ? <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-bold text-night">Lowest EMI</span> : null}
                </td>
                <td className="whitespace-nowrap pr-3">{bank.rateFrom.toFixed(2)}%</td>
                <td className="pr-3">{bank.processingFeeLabel}</td>
                <td className="whitespace-nowrap pr-3">{bank.maxTenureYears} yrs</td>
                <td className="whitespace-nowrap">₹ {formatIndianInteger(bank.emi)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          className="mt-6 inline-flex h-14 items-center rounded-full bg-night px-8 text-[13px] font-bold uppercase tracking-[0.16em] text-white"
          onClick={async () => {
            const resultLoan = await startProjectLoan(project.slug);
            if (!resultLoan.ok) {
              router.push(`/login?callbackUrl=/projects/${project.slug}`);
              return;
            }
            router.push("/account/loans");
          }}
        >
          Check eligibility / Apply
        </button>
      </div>
    </div>
  );
}

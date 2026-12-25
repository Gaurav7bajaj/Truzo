"use client";

import { useState } from "react";
import { RangeSlider } from "@/components/ui/slider";
import { calculateEmi, roundRupee } from "@/lib/emi";
import { formatINR } from "@/lib/format";

export function EmiControls({
  principal = 80_00_000,
  tenure = 20,
  rate: initialRate = 8.4,
}: {
  principal?: number;
  tenure?: number;
  rate?: number;
}) {
  const [amount, setAmount] = useState(principal);
  const [years, setYears] = useState(tenure);
  const [rate, setRate] = useState(initialRate);
  const emi = roundRupee(calculateEmi(amount, rate, years).emi);
  return (
    <>
      <div className="mt-6 space-y-5">
        <RangeSlider label="Loan amount" min={Math.min(20_00_000, principal)} max={Math.max(5_00_00_000, principal)} step={1_00_000} value={amount} onValueChange={setAmount} format={formatINR} />
        <RangeSlider label="Tenure" min={5} max={30} value={years} onValueChange={setYears} format={(value) => `${value} years`} />
        <RangeSlider label="Interest" min={Math.min(7, initialRate)} max={Math.max(12, initialRate)} step={0.05} value={rate} onValueChange={setRate} format={(value) => `${value.toFixed(2)}%`} />
      </div>
      <p className="mt-6 text-sm text-muted">Monthly EMI</p>
      <p className="font-display text-5xl font-medium text-gold-text">{formatINR(emi)}</p>
    </>
  );
}

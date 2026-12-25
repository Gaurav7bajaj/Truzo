export type EmiResult = {
  emi: number;
  totalPayable: number;
  totalInterest: number;
  months: number;
};

export function calculateEmi(
  principal: number,
  annualRatePercent: number,
  tenureYears: number,
): EmiResult {
  if (principal <= 0 || tenureYears <= 0) {
    throw new Error("Principal and tenure must be positive");
  }
  const months = Math.round(tenureYears * 12);
  if (months <= 0) throw new Error("Tenure must cover at least one month");
  const monthlyRate = annualRatePercent / 12 / 100;
  if (monthlyRate === 0) {
    const emi = principal / months;
    return { emi, totalPayable: principal, totalInterest: 0, months };
  }
  const growth = (1 + monthlyRate) ** months;
  const emi = (principal * monthlyRate * growth) / (growth - 1);
  const totalPayable = emi * months;
  const totalInterest = totalPayable - principal;
  return { emi, totalPayable, totalInterest, months };
}

export function roundRupee(amount: number): number {
  return Math.round(amount);
}

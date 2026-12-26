export type LenderCategory = "nationalized" | "private" | "nbfc";

export type HomeLoanLender = {
  slug: string;
  name: string;
  category: LenderCategory;
  accentColor: string;
  rateFrom: number;
  rateTo: number;
  loanAmountLabel: string;
  processingFees: string;
  prepaymentSummary: string;
  prepaymentDetails?: string;
  truzoBenefit?: string;
  maxTenureYears: number;
};

export type DbBankSummary = {
  slug: string;
  name: string;
  processingFeeLabel: string;
  maxTenureYears: number;
  gapBenefit: string;
  rateFrom: number | null;
  rateTo: number | null;
};

export const LENDER_CATEGORIES: { id: LenderCategory; label: string; heading: string }[] = [
  { id: "nationalized", label: "Nationalized Bank", heading: "Top Nationalized Banks For Home Loan" },
  { id: "private", label: "Private Bank", heading: "Top Private Banks For Home Loan" },
  { id: "nbfc", label: "NBFC", heading: "Top NBFCs & Housing Finance Lenders" },
];

export const HOME_LOAN_LENDERS: HomeLoanLender[] = [
  // Nationalized Banks
  {
    slug: "sbi",
    name: "State Bank of India (SBI) Home Loan",
    category: "nationalized",
    accentColor: "#22409A",
    rateFrom: 8.1,
    rateTo: 9.65,
    loanAmountLabel: "₹5 L – ₹10 Cr",
    processingFees: "0.35% of the loan amount + GST",
    prepaymentSummary: "NIL",
    truzoBenefit: "Extra 0.05% off via Truzo",
    maxTenureYears: 30,
  },
  {
    slug: "punjab-sind",
    name: "Punjab & Sind Bank Home Loan",
    category: "nationalized",
    accentColor: "#93B5E1",
    rateFrom: 8.1,
    rateTo: 13.0,
    loanAmountLabel: "₹5 L – ₹5 Cr",
    processingFees: "Up to 1% of the loan amount",
    prepaymentSummary: "NIL",
    maxTenureYears: 30,
  },
  {
    slug: "canara-bank",
    name: "Canara Bank Home Loan",
    category: "nationalized",
    accentColor: "#E06D7A",
    rateFrom: 7.9,
    rateTo: 10.75,
    loanAmountLabel: "₹10 L – ₹50 L",
    processingFees: "Up to 1% of loan amount",
    prepaymentSummary: "NIL",
    maxTenureYears: 30,
  },
  {
    slug: "pnb",
    name: "Punjab National Bank Home Loan",
    category: "nationalized",
    accentColor: "#9AD9D3",
    rateFrom: 7.9,
    rateTo: 11.85,
    loanAmountLabel: "₹1 L – ₹5 Cr",
    processingFees: "Up to 1% of the loan amount",
    prepaymentSummary: "NIL",
    maxTenureYears: 30,
  },
  {
    slug: "bank-of-maharashtra",
    name: "Bank of Maharashtra Home Loan",
    category: "nationalized",
    accentColor: "#D95D77",
    rateFrom: 7.75,
    rateTo: 10.4,
    loanAmountLabel: "₹10 L – ₹2 Cr",
    processingFees: "Up to 1% of loan amount + GST",
    prepaymentSummary: "Documentation Charges - 0.20% of the loan amount + GST",
    maxTenureYears: 30,
  },
  {
    slug: "bob",
    name: "Bank of Baroda Home Loan",
    category: "nationalized",
    accentColor: "#89D6D0",
    rateFrom: 7.4,
    rateTo: 9.95,
    loanAmountLabel: "₹10 L – ₹10 Cr",
    processingFees: "Up to 1% of the loan amount",
    prepaymentSummary: "NIL",
    truzoBenefit: "Extra 0.05% off via Truzo",
    maxTenureYears: 30,
  },
  {
    slug: "bank-of-india",
    name: "Bank of India Home Loan",
    category: "nationalized",
    accentColor: "#DC6E7C",
    rateFrom: 7.35,
    rateTo: 12.55,
    loanAmountLabel: "₹5 L – ₹7.5 Cr",
    processingFees: "Up to 1% of loan amount + GST",
    prepaymentSummary: "On the floating rate of interest by the individual borrower: No charges.",
    prepaymentDetails:
      "Fixed-rate or non-individual loans may carry a foreclosure fee of up to 2% of the prepaid principal as per bank policy.",
    maxTenureYears: 30,
  },

  // Private Banks
  {
    slug: "hdfc",
    name: "HDFC Bank Home Loan",
    category: "private",
    accentColor: "#004C8F",
    rateFrom: 8.35,
    rateTo: 9.4,
    loanAmountLabel: "₹5 L – ₹15 Cr",
    processingFees: "0.50% or ₹3,000, whichever is higher",
    prepaymentSummary: "NIL on floating rate for individual borrowers",
    truzoBenefit: "Extra 0.10% off via Truzo",
    maxTenureYears: 30,
  },
  {
    slug: "icici",
    name: "ICICI Bank Home Loan",
    category: "private",
    accentColor: "#B02A30",
    rateFrom: 8.4,
    rateTo: 9.5,
    loanAmountLabel: "₹5 L – ₹15 Cr",
    processingFees: "0.50% of the loan amount + GST",
    prepaymentSummary: "NIL on floating rate for individual borrowers",
    truzoBenefit: "Processing fee capped for Truzo buyers",
    maxTenureYears: 30,
  },
  {
    slug: "axis",
    name: "Axis Bank Home Loan",
    category: "private",
    accentColor: "#971237",
    rateFrom: 8.45,
    rateTo: 9.65,
    loanAmountLabel: "₹3 L – ₹10 Cr",
    processingFees: "Up to 1% of the loan amount",
    prepaymentSummary: "NIL on floating rate",
    truzoBenefit: "Extra 0.10% off via Truzo",
    maxTenureYears: 30,
  },
  {
    slug: "kotak",
    name: "Kotak Mahindra Bank Home Loan",
    category: "private",
    accentColor: "#ED1C24",
    rateFrom: 8.5,
    rateTo: 9.55,
    loanAmountLabel: "₹10 L – ₹10 Cr",
    processingFees: "0.50% of the loan amount + GST",
    prepaymentSummary: "NIL on floating rate",
    truzoBenefit: "Digital sanction desk via Truzo",
    maxTenureYears: 25,
  },
  {
    slug: "idfc-first",
    name: "IDFC FIRST Bank Home Loan",
    category: "private",
    accentColor: "#9C1D26",
    rateFrom: 8.6,
    rateTo: 10.5,
    loanAmountLabel: "₹5 L – ₹10 Cr",
    processingFees: "Up to 1% of the loan amount + GST",
    prepaymentSummary: "NIL on floating rate for individual borrowers",
    maxTenureYears: 30,
  },

  // NBFCs
  {
    slug: "lic-hfl",
    name: "LIC Housing Finance Home Loan",
    category: "nbfc",
    accentColor: "#003366",
    rateFrom: 8.25,
    rateTo: 9.75,
    loanAmountLabel: "₹5 L – ₹15 Cr",
    processingFees: "0.25% of the loan amount + GST",
    prepaymentSummary: "NIL on floating rate for individual borrowers",
    truzoBenefit: "Higher LTV on ready homes",
    maxTenureYears: 30,
  },
  {
    slug: "pnb-housing",
    name: "PNB Housing Finance Home Loan",
    category: "nbfc",
    accentColor: "#F47920",
    rateFrom: 8.5,
    rateTo: 10.25,
    loanAmountLabel: "₹10 L – ₹10 Cr",
    processingFees: "0.50% of the loan amount + GST",
    prepaymentSummary: "NIL on floating rate for individual borrowers",
    truzoBenefit: "Extra 0.10% off via Truzo",
    maxTenureYears: 30,
  },
  {
    slug: "bajaj-housing",
    name: "Bajaj Housing Finance Home Loan",
    category: "nbfc",
    accentColor: "#0072BC",
    rateFrom: 8.45,
    rateTo: 10.5,
    loanAmountLabel: "₹10 L – ₹15 Cr",
    processingFees: "Up to 0.99% of loan amount + GST",
    prepaymentSummary: "NIL for individual floating-rate borrowers",
    maxTenureYears: 30,
  },
  {
    slug: "tata-capital",
    name: "Tata Capital Housing Finance Home Loan",
    category: "nbfc",
    accentColor: "#1F5EA8",
    rateFrom: 8.7,
    rateTo: 11.25,
    loanAmountLabel: "₹5 L – ₹5 Cr",
    processingFees: "Up to 0.50% of loan amount + GST",
    prepaymentSummary: "NIL on floating rate",
    maxTenureYears: 30,
  },
  {
    slug: "godrej-housing",
    name: "Godrej Housing Finance Home Loan",
    category: "nbfc",
    accentColor: "#2E7D32",
    rateFrom: 8.55,
    rateTo: 10.9,
    loanAmountLabel: "₹10 L – ₹15 Cr",
    processingFees: "Up to 1% of loan amount + GST",
    prepaymentSummary: "NIL for individual floating-rate borrowers",
    maxTenureYears: 30,
  },
];

export function mergeDbBanksWithLenders(dbBanks: DbBankSummary[]): HomeLoanLender[] {
  const bySlug = new Map(dbBanks.map((bank) => [bank.slug, bank]));
  return HOME_LOAN_LENDERS.map((lender) => {
    const db = bySlug.get(lender.slug);
    if (!db) return lender;
    return {
      ...lender,
      rateFrom: db.rateFrom ?? lender.rateFrom,
      rateTo: db.rateTo ?? lender.rateTo,
      processingFees: db.processingFeeLabel || lender.processingFees,
      maxTenureYears: db.maxTenureYears || lender.maxTenureYears,
      truzoBenefit: db.gapBenefit ? db.gapBenefit.replaceAll("GAP", "Truzo") : lender.truzoBenefit,
    };
  });
}

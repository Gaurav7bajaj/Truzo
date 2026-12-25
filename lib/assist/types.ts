export type AssistBrief = {
  bhk?: number[];
  cities?: string[];
  localities?: string[];
  budgetMax?: number;
  mustHaves?: string[];
  possessionBy?: string;
  downPaymentPct?: number;
  purpose?: "self-use" | "investment";
  familyNotes?: string;
  timeline?: string;
};

export type AssistContext = {
  dealId?: string;
  projectId?: string;
  articleSlug?: string;
  label?: string;
};

export type AssistStep = { text: string; status: "done" | "active" };

export type MatchCard = {
  projectId: string;
  dealId: string | null;
  slug: string;
  name: string;
  locality: string;
  city: string;
  imageUrl: string;
  imageAlt: string;
  score: number;
  reasons: string[];
  allInPrice: number;
  referencePrice: number | null;
  savings: number;
  endsAt: string | null;
  unitsLeft: number | null;
  bhkLabel: string;
  status: string;
  metroKm: number | null;
  schoolKm: number | null;
  possession: string;
  lat: number;
  lng: number;
};

export type ExpertCard = {
  id: string;
  name: string;
  photoUrl: string | null;
  rating: number;
  experienceYears: number;
  languages: string[];
  locality: string;
  bio: string;
  responseMinutesAvg: number;
};

export type ComparisonRow = {
  label: string;
  values: string[];
  winner: number | null;
};

export type PendingKind =
  | "bookSiteVisit"
  | "claimDeal"
  | "lockPrice"
  | "createEnquiry"
  | "requestCallback"
  | "startLoanApplication";

export type PendingCard = {
  kind: "pending";
  id: string;
  action: PendingKind;
  title: string;
  detail: string;
  confirmLabel: string;
  declineLabel: string;
  expert: ExpertCard | null;
  status: "PENDING" | "CONFIRMED" | "DECLINED" | "FAILED";
  result?: string;
};

export type AssistCard =
  | { kind: "brief"; brief: AssistBrief }
  | { kind: "matches"; homes: MatchCard[]; title: string }
  | {
      kind: "comparison";
      homes: { name: string; slug: string }[];
      rows: ComparisonRow[];
      take: string;
      footnote: string;
    }
  | {
      kind: "emi";
      price: number;
      downPct: number;
      rate: number;
      years: number;
      loanAmount: number;
      emi: number;
      totalInterest: number;
      banks: { name: string; rate: number; emi: number }[];
      note: string;
    }
  | {
      kind: "eligibility";
      income: number;
      existingEmi: number;
      age: number;
      employment: string;
      maxLoan: number;
      note: string;
    }
  | { kind: "map"; title: string; homes: MatchCard[] }
  | { kind: "project"; home: MatchCard; details: { label: string; value: string }[] }
  | { kind: "expert"; expert: ExpertCard }
  | {
      kind: "locality";
      locality: string;
      city: string;
      avgPsf: number | null;
      trend: string;
      deals: number;
      schools: string[];
      metros: string[];
    }
  | { kind: "favourite"; projectId: string; name: string; saved: boolean }
  | PendingCard
  | { kind: "visit"; visits: { name: string; when: string; mode: string; expert: string }[] }
  | { kind: "notice"; text: string; href?: string; hrefLabel?: string }
  | { kind: "chips"; options: string[] };

export type AssistMessageView = {
  id: string;
  role: "user" | "assistant";
  content: string;
  cards: AssistCard[];
  feedback: string | null;
  createdAt: string;
};

export type ConversationSummary = {
  id: string;
  title: string;
  updatedAt: string;
};

export type ConversationView = {
  id: string;
  title: string;
  brief: AssistBrief;
  shortlist: MatchCard[];
  steps: AssistStep[];
  messages: AssistMessageView[];
  shareToken: string | null;
  readOnly?: boolean;
};

export type StreamEvent =
  | { type: "meta"; conversationId: string; offline: boolean }
  | { type: "text"; delta: string }
  | { type: "step"; text: string }
  | { type: "card"; card: AssistCard }
  | { type: "state"; conversation: ConversationView }
  | { type: "error"; message: string; login?: boolean }
  | { type: "done" };

export const STARTER_PROMPTS = [
  "Ready 2 BHK in Noida under ₹80 L",
  "Best deals ending today in Delhi",
  "Am I eligible for a ₹1.5 Cr loan?",
  "Compare Golf Course Road vs Dwarka Expressway",
  "Homes with free Samsung gifts",
  "Explain stamp duty in Gurugram",
];

export const CONFIRM_TOOLS = [
  "bookSiteVisit",
  "claimDeal",
  "lockPrice",
  "createEnquiry",
  "requestCallback",
  "startLoanApplication",
] as const;

export function briefTitle(brief: AssistBrief): string {
  const parts: string[] = [];
  if (brief.bhk?.length) parts.push(`${brief.bhk.join("/")} BHK`);
  const places = [...(brief.localities ?? []), ...(brief.cities ?? [])];
  if (places.length) parts.push(places.slice(0, 2).join("/"));
  if (brief.budgetMax) {
    const cr = brief.budgetMax / 1_00_00_000;
    parts.push(cr >= 1 ? `≤ ₹${Number(cr.toFixed(2))} Cr` : `≤ ₹${Math.round(brief.budgetMax / 1_00_000)} L`);
  }
  if (brief.mustHaves?.some((item) => /metro/i.test(item)) && parts[0]) {
    parts[0] = `${parts[0]} near metro`;
  }
  return parts.length ? parts.join(", ") : "New search";
}

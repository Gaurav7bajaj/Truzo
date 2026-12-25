export type PartnerBenefit = {
  title: string;
  line: string;
  icon: "commission" | "exclusive" | "leads" | "paid" | "deals" | "crm" | "kit" | "manager" | "protect" | "free";
  tone: "terracotta" | "gold";
};

export const partnerBenefits: PartnerBenefit[] = [
  {
    title: "Earn higher commission",
    line: "Up to 2.5% on Truzo projects, shown upfront on every listing.",
    icon: "commission",
    tone: "terracotta",
  },
  {
    title: "Exclusive properties",
    line: "Inventory and units you won't find on other portals.",
    icon: "exclusive",
    tone: "terracotta",
  },
  {
    title: "Leads in your locality",
    line: "Pick pan-India, a city, or just North Delhi — leads come only from there.",
    icon: "leads",
    tone: "gold",
  },
  {
    title: "Paid within 7 days",
    line: "Commission straight to your bank within a week of the ATS.",
    icon: "paid",
    tone: "gold",
  },
  {
    title: "Live deals to pitch",
    line: "Price drops, lightning deals and Samsung gift bundles.",
    icon: "deals",
    tone: "gold",
  },
  {
    title: "Free partner CRM",
    line: "Hot, warm and cold leads, visits, targets and earnings in one app.",
    icon: "crm",
    tone: "gold",
  },
  {
    title: "Ready marketing kit",
    line: "Brochures, price sheets, videos and floor plans for every project.",
    icon: "kit",
    tone: "gold",
  },
  {
    title: "Dedicated manager",
    line: "A Truzo relationship manager to help you close faster.",
    icon: "manager",
    tone: "gold",
  },
  {
    title: "Your clients protected",
    line: "Buyers are credited to the first partner who registers them.",
    icon: "protect",
    tone: "gold",
  },
  {
    title: "Zero joining fee",
    line: "No sign-up cost and no fee per lead.",
    icon: "free",
    tone: "gold",
  },
];

export const partnerBenefitNote = "Commission rates vary by project and are shown before you pitch.";

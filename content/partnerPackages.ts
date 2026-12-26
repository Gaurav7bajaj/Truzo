export type PartnerPackage = {
  id: "starter" | "growth" | "pro";
  name: string;
  badge: string;
  price: number;
  priceLabel: string;
  dealsCount: number;
  perDealLabel: string;
  summary: string;
  features: string[];
  ctaLabel: string;
  featured?: boolean;
};

export const partnerPackages: PartnerPackage[] = [
  {
    id: "starter",
    name: "Starter Pack",
    badge: "Best to start",
    price: 750,
    priceLabel: "₹750",
    dealsCount: 3,
    perDealLabel: "₹250 per deal",
    summary:
      "Unlock any 3 exclusive Truzo deals at exclusive project prices. Ideal for testing high-converting offers with active buyers.",
    features: [
      "Choose any 3 exclusive deals from our live catalog",
      "Exclusive broker-only prices across verified projects",
      "Full freedom to pick deals matching your buyer enquiries",
      "Direct access to project price sheets & marketing kits",
    ],
    ctaLabel: "Choose 3-Deal Pack",
  },
  {
    id: "growth",
    name: "Growth Pack",
    badge: "Most popular",
    price: 1500,
    priceLabel: "₹1,500",
    dealsCount: 6,
    perDealLabel: "₹250 per deal",
    summary:
      "Hand-pick 6 exclusive deals across multiple projects and localities so you always have an exclusive price ready to pitch.",
    features: [
      "Choose any 6 exclusive deals from all available projects",
      "Exclusive broker-only prices on high-demand inventory",
      "Mix & match deals across localities, budgets & builders",
      "Ready brochures, floor plans & buyer-protected registration",
    ],
    ctaLabel: "Choose 6-Deal Pack",
    featured: true,
  },
  {
    id: "pro",
    name: "Agency Pack",
    badge: "High volume",
    price: 4500,
    priceLabel: "₹4,500",
    dealsCount: 18,
    perDealLabel: "₹250 per deal",
    summary:
      "Built for active channel partners and teams closing across multiple micro-markets with 18 selectable exclusive project deals.",
    features: [
      "Choose any 18 exclusive deals whenever your buyers need them",
      "Exclusive broker-only prices across luxury, ready & new launches",
      "Pick deals freely across our entire multi-city project catalog",
      "Dedicated partner desk support & fast-track commission tracking",
    ],
    ctaLabel: "Choose 18-Deal Pack",
  },
];

export const partnerPackagesNote =
  "Sign in or register for free first, then pick your preferred pack and choose whichever exclusive project deals suit your buyers.";

export const blogCategories = [
  { slug: "buying-guides", name: "Buying guides", description: "Step-by-step help for choosing, costing and closing a home." },
  { slug: "home-loans", name: "Home loans", description: "How EMIs, rates and bank offers actually work." },
  { slug: "rera-legal", name: "RERA & legal", description: "Registration checks and the paperwork that protects a buyer." },
  { slug: "market-insights", name: "Market insights", description: "How to compare cities and corridors without the brochure noise." },
  { slug: "locality-guides", name: "Locality guides", description: "What daily life and the surrounding infrastructure look like." },
  { slug: "deals-explained", name: "Deals explained", description: "What the labels on a Truzo offer mean in rupees." },
  { slug: "vastu-interiors", name: "Vastu & interiors", description: "Layout choices for modern apartments." },
  { slug: "nri-corner", name: "NRI corner", description: "Buying an Indian home while living abroad." },
] as const;

export type BlogCategory = (typeof blogCategories)[number];

export function categoryBySlug(slug: string) {
  return blogCategories.find((category) => category.slug === slug);
}

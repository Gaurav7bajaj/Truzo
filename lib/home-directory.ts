import { prisma } from "@/lib/db";

export type DirectoryLocality = {
  name: string;
  city: string;
  projects: string[];
};

export type DirectoryDeveloper = {
  slug: string;
  name: string;
  mark: string;
  color: string;
  localities: DirectoryLocality[];
};

export type DirectoryBank = {
  slug: string;
  name: string;
  mark: string;
  color: string;
  logoUrl: string;
  rateFrom: number | null;
  rateTo: number | null;
  feeLabel: string;
  tenureYears: number;
  ltvPercent: number;
  benefit: string;
  developers: string[];
};

const BANK_MARKS: Record<string, { mark: string; color: string }> = {
  sbi: { mark: "SBI", color: "#22409A" },
  hdfc: { mark: "HDFC", color: "#004C8F" },
  icici: { mark: "ICICI", color: "#B02A30" },
  axis: { mark: "Axis", color: "#971237" },
  kotak: { mark: "Kotak", color: "#B51218" },
  bob: { mark: "Baroda", color: "#C2410C" },
  "lic-hfl": { mark: "LIC", color: "#003366" },
  "pnb-housing": { mark: "PNB", color: "#B45309" },
};

export const FEATURED_DEVELOPERS: DirectoryDeveloper[] = [
  {
    slug: "dlf",
    name: "DLF",
    mark: "DLF",
    color: "#1B3A4B",
    localities: [
      { name: "Golf Course Road", city: "Gurugram", projects: ["DLF The Camellias", "DLF The Aralias", "DLF The Magnolias"] },
      { name: "Golf Course Extension Road", city: "Gurugram", projects: ["DLF The Ultima", "DLF Privana South", "DLF Privana West"] },
      { name: "DLF Phase 5", city: "Gurugram", projects: ["DLF The Crest", "DLF Park Place"] },
    ],
  },
  {
    slug: "m3m",
    name: "M3M",
    mark: "M3M",
    color: "#8A6A12",
    localities: [
      { name: "Golf Course Extension Road", city: "Gurugram", projects: ["M3M Golfestate", "M3M Merlin", "M3M Capital"] },
      { name: "Sector 65", city: "Gurugram", projects: ["M3M Heights", "M3M Skywalk"] },
      { name: "Dwarka Expressway", city: "Gurugram", projects: ["M3M Crown", "M3M Soulitude"] },
    ],
  },
  {
    slug: "signature-global",
    name: "Signature Global",
    mark: "Signature",
    color: "#24382F",
    localities: [
      { name: "Sohna", city: "Gurugram", projects: ["Signature Global City", "Signature Global Titanium"] },
      { name: "Dwarka Expressway", city: "Gurugram", projects: ["Signature Global Daxin", "Signature Global Proxima"] },
      { name: "Sector 37D", city: "Gurugram", projects: ["Signature Global Park", "Signature Global Synera"] },
    ],
  },
  {
    slug: "vtp",
    name: "VTP Realty",
    mark: "VTP",
    color: "#9A3F1E",
    localities: [
      { name: "Kharadi", city: "Pune", projects: ["VTP Leonara", "VTP Bellissimo"] },
      { name: "Hinjewadi", city: "Pune", projects: ["VTP Altamira", "VTP Beaumonde"] },
      { name: "Baner", city: "Pune", projects: ["VTP Pegasus", "VTP Blue Waters"] },
    ],
  },
  {
    slug: "godrej",
    name: "Godrej Properties",
    mark: "Godrej",
    color: "#1F4D3A",
    localities: [
      { name: "Golf Course Road", city: "Gurugram", projects: ["Godrej Summit", "Godrej Oasis"] },
      { name: "Sector 150", city: "Noida", projects: ["Godrej Tropical Isle", "Godrej Palm Retreat"] },
      { name: "Vikhroli", city: "Mumbai", projects: ["Godrej Trees", "Godrej Emerald"] },
    ],
  },
  {
    slug: "sobha",
    name: "Sobha",
    mark: "SOBHA",
    color: "#3A332C",
    localities: [
      { name: "Golf Course Extension Road", city: "Gurugram", projects: ["Sobha City", "Sobha International City"] },
      { name: "Dwarka Expressway", city: "Gurugram", projects: ["Sobha Aranya", "Sobha Altus"] },
      { name: "Whitefield", city: "Bengaluru", projects: ["Sobha Dream Acres", "Sobha Royal Pavilion"] },
    ],
  },
  {
    slug: "prestige",
    name: "Prestige",
    mark: "Prestige",
    color: "#1E3A5F",
    localities: [
      { name: "Whitefield", city: "Bengaluru", projects: ["Prestige Lakeside Habitat", "Prestige Shantiniketan"] },
      { name: "Hebbal", city: "Bengaluru", projects: ["Prestige Jindal City", "Prestige Misty Waters"] },
      { name: "Sector 150", city: "Noida", projects: ["Prestige City Noida"] },
    ],
  },
  {
    slug: "lodha",
    name: "Lodha",
    mark: "LODHA",
    color: "#4A3B2A",
    localities: [
      { name: "Worli", city: "Mumbai", projects: ["Lodha World Towers", "Lodha Altamount"] },
      { name: "Thane", city: "Mumbai", projects: ["Lodha Amara", "Lodha Splendora"] },
      { name: "Palava", city: "Mumbai", projects: ["Lodha Palava City"] },
    ],
  },
  {
    slug: "brigade",
    name: "Brigade",
    mark: "Brigade",
    color: "#5C4632",
    localities: [
      { name: "Whitefield", city: "Bengaluru", projects: ["Brigade Cornerstone Utopia", "Brigade Woods"] },
      { name: "Hebbal", city: "Bengaluru", projects: ["Brigade Eldorado", "Brigade Northridge"] },
      { name: "Devanahalli", city: "Bengaluru", projects: ["Brigade Orchards"] },
    ],
  },
  {
    slug: "emaar",
    name: "Emaar",
    mark: "EMAAR",
    color: "#0F2A2E",
    localities: [
      { name: "Golf Course Extension Road", city: "Gurugram", projects: ["Emaar Palm Hills", "Emaar Palm Gardens"] },
      { name: "Sector 62", city: "Gurugram", projects: ["Emaar Emerald Hills", "Emaar Digi Homes"] },
      { name: "Mohali", city: "Mohali", projects: ["Emaar Mohali Hills"] },
    ],
  },
];

export async function loadHomeDirectory(): Promise<{ developers: DirectoryDeveloper[]; banks: DirectoryBank[] }> {
  const banks = await prisma.bank.findMany({
    orderBy: { name: "asc" },
    include: {
      rates: { orderBy: { effectiveFrom: "desc" }, take: 1 },
      approvals: { select: { project: { select: { developer: { select: { name: true } } } } } },
    },
  });

  return {
    developers: FEATURED_DEVELOPERS,
    banks: banks.map((bank) => ({
      slug: bank.slug,
      name: bank.name,
      mark: BANK_MARKS[bank.slug]?.mark ?? bank.name,
      color: BANK_MARKS[bank.slug]?.color ?? "#17140E",
      logoUrl: bank.logoUrl,
      rateFrom: bank.rates[0]?.rateFrom ?? null,
      rateTo: bank.rates[0]?.rateTo ?? null,
      feeLabel: bank.processingFeeLabel,
      tenureYears: bank.maxTenureYears,
      ltvPercent: bank.maxLtvPercent,
      benefit: bank.gapBenefit,
      developers: [...new Set(bank.approvals.map((approval) => approval.project.developer.name))].sort(),
    })),
  };
}

export type HomeDirectory = Awaited<ReturnType<typeof loadHomeDirectory>>;

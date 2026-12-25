export function possessionLabelFor(status: "NEW_LAUNCH" | "UNDER_CONSTRUCTION" | "READY_TO_MOVE", possessionDate: Date): string {
  if (status === "READY_TO_MOVE") return "Immediate";
  return possessionDate.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function taglineFor(name: string, locality: string, notes: string[], signature?: string | null): string {
  if (signature) return signature;
  const note = notes[0];
  if (note) return note;
  return `Homes in ${locality}`;
}

export function descriptionParagraphs(input: {
  name: string;
  developer: string;
  locality: string;
  city: string;
  status: "NEW_LAUNCH" | "UNDER_CONSTRUCTION" | "READY_TO_MOVE";
  possessionLabel: string;
  notes: string[];
  towers: number;
  totalUnits: number;
}): string {
  const statusLine =
    input.status === "READY_TO_MOVE"
      ? "The homes are ready to move, with keys and registry discussed against the occupancy papers."
      : `Possession is planned for ${input.possessionLabel}.`;
  const first = `${input.name} by ${input.developer} sits in ${input.locality}, ${input.city}. ${statusLine} ${input.notes[0] ?? "The layout is planned around daily use rather than a show flat."}`;
  const secondNote = input.notes[1] ?? "The club, parking and services are listed on the price sheet rather than folded into a single headline number.";
  const second = `${input.towers} towers hold ${input.totalUnits} homes. ${secondNote.replace(/\.?$/, ".")} Carpet, built-up and super area are shown separately so you can compare like with like.`;
  const third = `The price list keeps the base amount apart from preferential location, floor rise, parking, club, GST and an estimate of stamp duty and registration. Confirm the all-inclusive figure with your ApnaGhar expert before you book. This page uses illustration data for the demo catalogue.`;
  return [first, second, third].join("\n\n");
}

export function localityHighlights(locality: string, city: string, metro: string, hospital: string, school: string, mall: string): string[] {
  return [
    `${metro} is the station buyers name first`,
    `${hospital} covers most specialist visits`,
    `${school} is the school run families already use`,
    `${mall} is the weekend market, not a destination mall`,
    `${locality} sits inside ${city}, with daily needs on foot`,
    "Evening traffic is heavier on the arterial road than inside the colony",
    "Auto and cab supply is steady through the day",
    "Parks and clinics sit closer than the airport",
  ];
}

export function extraFaqs(projectName: string, locality: string): { question: string; answer: string; order: number }[] {
  return [
    {
      question: `Can I visit ${projectName} this week?`,
      answer: `Yes. Book a site visit from this page and the ${locality} expert will confirm a slot.`,
      order: 7,
    },
    {
      question: "Are the prices on this page final?",
      answer: "They are indicative. Floor, facing and the live cost sheet can change the all-inclusive figure.",
      order: 8,
    },
  ];
}

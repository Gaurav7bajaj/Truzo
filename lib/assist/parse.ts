import type { AssistBrief } from "@/lib/assist/types";

export type Language = "en" | "hi" | "hinglish";

export function detectLanguage(text: string): Language {
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  if (/\b(hai|chahiye|mujhe|mein|ke paas|wala|wali|karo|batao|ghar|paas|kitna|kaise)\b/i.test(text)) return "hi";
  return "en";
}

export function parseAmount(text: string): number | null {
  const match = text.toLowerCase().match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(cr|crore|crores|l|lac|lakh|lakhs|lacs)\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (unit.startsWith("c")) return Math.round(value * 1_00_00_000);
  return Math.round(value * 1_00_000);
}

const CITIES: [RegExp, string][] = [
  [/\b(gurugram|gurgaon)\b|गुड़गांव|गुरुग्राम/i, "Gurugram"],
  [/\bnoida\b|नोएडा/i, "Noida"],
  [/\bdelhi\b|दिल्ली/i, "Delhi"],
  [/\bghaziabad\b|गाज़ियाबाद|गाजियाबाद/i, "Ghaziabad"],
  [/\bfaridabad\b/i, "Faridabad"],
];

const LOCALITIES: [RegExp, string][] = [
  [/dwarka expressway|द्वारका एक्सप्रेसवे/i, "Dwarka Expressway"],
  [/golf course road|golf course/i, "Golf Course Road"],
  [/sohna road/i, "Sohna Road"],
  [/sector\s*150/i, "Sector 150"],
  [/dwarka(?!\s*expressway)/i, "Dwarka"],
  [/rohini/i, "Rohini"],
  [/vaishali/i, "Vaishali"],
  [/noida extension/i, "Noida Extension"],
  [/sector\s*79/i, "Sector 79"],
];

export function parseBrief(text: string, current: AssistBrief): AssistBrief {
  const next: AssistBrief = { ...current };
  const bhks = [...text.matchAll(/(\d)\s*(?:bhk|बीएचके)/gi)].map((match) => Number(match[1]));
  if (bhks.length) next.bhk = [...new Set(bhks)];
  const cities = CITIES.filter(([pattern]) => pattern.test(text)).map(([, city]) => city);
  const localities = LOCALITIES.filter(([pattern]) => pattern.test(text)).map(([, locality]) => locality);
  if (cities.length) next.cities = cities;
  if (localities.length) next.localities = localities;
  const amount = parseAmount(text);
  if (amount && /(under|below|upto|up to|within|budget|se kam|tak|≤|<=|under)/i.test(text) || (amount && !/loan|emi|income/i.test(text))) {
    if (amount) next.budgetMax = amount;
  }
  const down = text.match(/(\d{1,2})\s*%\s*(down|downpayment|down payment)/i);
  if (down) next.downPaymentPct = Number(down[1]);
  const must = new Set(next.mustHaves ?? []);
  if (/metro|मेट्रो/i.test(text)) must.add("metro");
  if (/school|स्कूल/i.test(text)) must.add("school");
  if (/gym/i.test(text)) must.add("gym");
  if (/pet/i.test(text)) must.add("pet-friendly");
  if (must.size) next.mustHaves = [...must];
  if (/ready[\s-]*to[\s-]*move|ready\b/i.test(text)) next.possessionBy = new Date().toISOString().slice(0, 10);
  if (/invest/i.test(text)) next.purpose = "investment";
  if (/self[\s-]*use|rehne|live in/i.test(text)) next.purpose = "self-use";
  return next;
}

export function missingNeeds(brief: AssistBrief) {
  const missing: string[] = [];
  if (!brief.budgetMax) missing.push("budget");
  if (!brief.cities?.length && !brief.localities?.length) missing.push("city");
  if (!brief.bhk?.length) missing.push("bhk");
  return missing;
}

export function isAbusive(text: string) {
  return /\b(fuck|shit|bitch|asshole|bastard|chutiya|madarchod)\b/i.test(text);
}

export function isUnrelated(text: string) {
  return /\b(weather|cricket score|recipe|joke|write (a )?code|homework|movie)\b/i.test(text) && !/home|bhk|deal|loan|flat|property|ghar/i.test(text);
}

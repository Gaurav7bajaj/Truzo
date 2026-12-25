const CRORE = 1_00_00_000;
const LAKH = 1_00_000;
const TEN_LAKH = 10_00_000;

function trimScaled(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, "");
}

/** Indian digit grouping: 245000 → 2,45,000 */
export function formatIndianInteger(value: number): string {
  const negative = value < 0;
  const digits = Math.abs(Math.round(value)).toString();
  if (digits.length <= 3) return `${negative ? "-" : ""}${digits}`;
  const head = digits.slice(0, -3);
  const tail = digits.slice(-3);
  const groupedHead = head.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}${groupedHead},${tail}`;
}

/**
 * Compact Indian currency.
 * 8500000 → ₹85 L, 12500000 → ₹1.25 Cr, 245000 → ₹2,45,000
 */
export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return "₹—";
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  if (abs >= CRORE) return `${sign}₹${trimScaled(abs / CRORE)} Cr`;
  if (abs >= TEN_LAKH) return `${sign}₹${trimScaled(abs / LAKH)} L`;
  return `${sign}₹${formatIndianInteger(abs)}`;
}

export function formatPriceOnwards(amount: number): string {
  return `${formatINR(amount)} Onwards`;
}

/** Card price with a space after the rupee sign: ₹ 55.08 L */
export function formatPriceSpaced(amount: number): string {
  return formatINR(amount).replace("₹", "₹ ");
}

/** Detail-page price: ₹ 93.1 Lakh, ₹ 1.25 Crore */
export function formatProjectPrice(amount: number): string {
  if (!Number.isFinite(amount)) return "₹ —";
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  if (abs >= CRORE) return `${sign}₹ ${trimScaled(abs / CRORE)} Crore`;
  if (abs >= LAKH) return `${sign}₹ ${trimScaled(abs / LAKH)} Lakh`;
  return `${sign}₹ ${formatIndianInteger(abs)}`;
}

/** Compact deal amounts: ₹70.8 L, ₹1.07 Cr, ₹7 L, ₹3.5 L */
export function formatDealPrice(amount: number): string {
  if (!Number.isFinite(amount)) return "₹—";
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  if (abs >= CRORE) return `${sign}₹${trimScaled(abs / CRORE)} Cr`;
  if (abs >= LAKH) return `${sign}₹${trimScaled(abs / LAKH)} L`;
  return `${sign}₹${formatIndianInteger(abs)}`;
}

export function formatDealSavings(amount: number): string {
  return `–${formatDealPrice(amount).replace("-", "")}`;
}

export function spokenDealPrice(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= CRORE) return `₹${trimScaled(abs / CRORE)} crore`;
  if (abs >= LAKH) return `₹${trimScaled(abs / LAKH)} lakh`;
  return `₹${formatIndianInteger(abs)}`;
}

export function formatArea(sqft: number): string {
  return `${formatIndianInteger(sqft)} sq.ft.`;
}

export function formatAreaRange(min: number, max: number): string {
  if (min === max) return formatArea(min);
  return `${formatIndianInteger(min)}–${formatIndianInteger(max)} sq.ft.`;
}

export function formatBhkList(bhks: number[]): string {
  const unique = [...new Set(bhks)].sort((a, b) => a - b);
  if (unique.length === 0) return "BHK on request";
  return `${unique.join(", ")} BHK`;
}

export function formatPhone(e164: string): string {
  const digits = e164.replace(/\D/g, "");
  const local = digits.slice(-10);
  if (local.length !== 10) return e164;
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

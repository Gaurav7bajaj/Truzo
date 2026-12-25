import type { PriceKind } from "@prisma/client";

export type PricePart = {
  label: string;
  amount: number;
  kind: PriceKind;
};

export function componentValue(part: PricePart, superArea: number, basePrice: number): number {
  if (part.kind === "FIXED") return Math.round(part.amount);
  if (part.kind === "PER_SQFT") return Math.round(part.amount * superArea);
  return Math.round((part.amount / 100) * basePrice);
}

export function allInclusive(basePrice: number, superArea: number, parts: PricePart[]): number {
  return parts.reduce((sum, part) => sum + componentValue(part, superArea, basePrice), basePrice);
}

export function bookingAmount(basePrice: number): number {
  return Math.round(basePrice * 0.1);
}

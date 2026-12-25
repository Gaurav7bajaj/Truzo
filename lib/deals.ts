import { z } from "zod";

export const dealTypes = [
  "PRICE_DROP",
  "LIGHTNING",
  "EARLY_BIRD",
  "CHARGES_WAIVED",
  "STAMP_DUTY_COVERED",
  "GIFT_BUNDLE",
  "BANK_OFFER",
  "FESTIVE",
] as const;

export type DealTypeName = (typeof dealTypes)[number];

export const dealStatuses = ["DRAFT", "SCHEDULED", "LIVE", "PAUSED", "ENDED"] as const;
export type DealStatusName = (typeof dealStatuses)[number];

export const dealWriteSchema = z
  .object({
    referencePrice: z.number().int().positive(),
    dealPrice: z.number().int().positive(),
    startsAt: z.date(),
    endsAt: z.date(),
    waivedCharges: z.number().int().min(0).default(0),
    giftValue: z.number().int().min(0).default(0),
  })
  .refine((deal) => deal.dealPrice <= deal.referencePrice, {
    message: "Deal price cannot exceed the reference price",
    path: ["dealPrice"],
  })
  .refine((deal) => deal.endsAt > deal.startsAt, {
    message: "Deal must end after it starts",
    path: ["endsAt"],
  });

export type DealWriteInput = z.infer<typeof dealWriteSchema>;

export function nextDealStatus(
  deal: { status: DealStatusName; startsAt: Date; endsAt: Date },
  now: Date,
): DealStatusName {
  if (deal.status === "DRAFT") return "DRAFT";
  if (now.getTime() >= deal.endsAt.getTime()) return "ENDED";
  if (deal.status === "PAUSED") return "PAUSED";
  if (now.getTime() < deal.startsAt.getTime()) return "SCHEDULED";
  return "LIVE";
}

/** Deal price minus waived charges minus gift value. Can be negative; callers may clamp for display. */
export function effectiveValue(input: {
  dealPrice: number;
  waivedCharges: number;
  giftValue: number;
}): number {
  return input.dealPrice - input.waivedCharges - input.giftValue;
}

export type DealMeter = "GREAT" | "GOOD" | "FAIR";

/** Price per sq.ft. versus the locality average. */
export function dealMeter(dealPricePerSqft: number, localityAveragePerSqft: number): DealMeter {
  if (localityAveragePerSqft <= 0) return "FAIR";
  const ratio = dealPricePerSqft / localityAveragePerSqft;
  if (ratio <= 0.9) return "GREAT";
  if (ratio <= 1) return "GOOD";
  return "FAIR";
}

export function savingsAmount(referencePrice: number, dealPrice: number): number {
  return Math.max(0, referencePrice - dealPrice);
}

export function savingsPercent(referencePrice: number, dealPrice: number): number {
  if (referencePrice <= 0) return 0;
  return ((referencePrice - dealPrice) / referencePrice) * 100;
}

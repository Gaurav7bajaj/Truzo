import { DEAL_TYPE_TAG, type DealListing } from "@/lib/deal-board";
import { formatDealPrice, formatDealSavings, spokenDealPrice } from "@/lib/format";

export function savingsTag(deal: DealListing): string {
  if (deal.type === "GIFT_BUNDLE" || (deal.giftValue > 0 && deal.referencePrice === deal.dealPrice && deal.waivedCharges === 0)) {
    return `+${formatDealPrice(deal.giftValue)} gifts`;
  }
  if (deal.type === "BANK_OFFER" && deal.savings === 0) return "Bank offer";
  const drop = Math.max(0, deal.referencePrice - deal.dealPrice);
  const amount = drop || deal.waivedCharges || deal.giftValue || deal.savings;
  return amount > 0 ? formatDealSavings(amount) : DEAL_TYPE_TAG[deal.type];
}

export function typeTag(deal: DealListing): string {
  return DEAL_TYPE_TAG[deal.type];
}

export function cardMeta(deal: DealListing, countdown: string): { text: string; urgent: boolean } {
  const left = deal.unitsOffered === null ? null : Math.max(0, deal.unitsOffered - deal.unitsClaimed);
  if (deal.type === "LIGHTNING") {
    return {
      text: left === null ? `Ends ${countdown}` : `Ends ${countdown} · ${left} left`,
      urgent: true,
    };
  }
  if (deal.type === "STAMP_DUTY_COVERED") return { text: "Stamp duty covered", urgent: false };
  if (deal.type === "CHARGES_WAIVED") return { text: deal.title.replace(/ waived$/i, " waived") || "Charges waived", urgent: false };
  if (deal.type === "EARLY_BIRD") return { text: left === null ? "Launch price" : `${left} units left`, urgent: false };
  if (deal.type === "GIFT_BUNDLE") return { text: deal.gifts[0] ? deal.gifts[0].split(" ").slice(0, 2).join(" ") : "Gift bundle", urgent: false };
  if (deal.type === "BANK_OFFER") return { text: deal.title, urgent: false };
  if (left !== null) return { text: `${left} units left`, urgent: false };
  return { text: "Limited units", urgent: false };
}

export function dealAriaLabel(deal: DealListing): string {
  const save =
    deal.type === "GIFT_BUNDLE"
      ? `gifts worth ${spokenDealPrice(deal.giftValue)}`
      : deal.savings > 0
        ? `save ${spokenDealPrice(Math.max(deal.referencePrice - deal.dealPrice, deal.waivedCharges, deal.savings))}`
        : DEAL_TYPE_TAG[deal.type].toLowerCase();
  return `${deal.projectName}, ${deal.locality} ${deal.city}, ${spokenDealPrice(deal.dealPrice)}, ${save}`;
}

export function budgetBand(budgetMax: number | null): { label: string; max: number; link: string } {
  if (budgetMax !== null && budgetMax <= 75_00_000) {
    return { label: "Under ₹75 Lakh", max: 75_00_000, link: "See more under ₹75 L →" };
  }
  if (budgetMax !== null && budgetMax <= 1_00_00_000) {
    return { label: "Under ₹1 Cr", max: 1_00_00_000, link: "See more under ₹1 Cr →" };
  }
  if (budgetMax !== null && budgetMax <= 2_00_00_000) {
    return { label: "Under ₹2 Cr", max: 2_00_00_000, link: "See more under ₹2 Cr →" };
  }
  return { label: "Under ₹75 Lakh", max: 75_00_000, link: "See more under ₹75 L →" };
}

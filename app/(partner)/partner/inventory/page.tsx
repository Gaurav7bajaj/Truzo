import { InventoryBoard } from "@/components/partner/inventory-board";
import { loadInventory } from "@/lib/partner-data";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

export default async function PartnerInventoryPage() {
  const { broker } = await requirePartner();
  const cards = await loadInventory(broker.id);
  return <InventoryBoard cards={cards} partnerCode={broker.partnerCode ?? "TRZ-P-0042"} />;
}

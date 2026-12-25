import { LockNudge } from "@/components/deals/lock-nudge";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { loadLockNudge } from "@/lib/heatmap";

export async function LockNudgeHost() {
  const buyerId = await buyerIdFromSession();
  const nudge = await loadLockNudge(buyerId);
  if (!nudge) return null;
  return <LockNudge project={nudge.project} endsAt={nudge.endsAt} locked={nudge.locked} />;
}

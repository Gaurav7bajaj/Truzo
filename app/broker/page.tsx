import { redirect } from "next/navigation";
import { requireRole } from "@/lib/authz";

export const dynamic = "force-dynamic";

export default async function BrokerPage() {
  await requireRole("BROKER");
  redirect("/partner/dashboard");
}

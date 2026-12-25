import type { Metadata } from "next";
import { PartnerShell } from "@/components/partner/shell";
import { loadShell } from "@/lib/partner-data";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function PartnerPortalLayout({ children }: { children: React.ReactNode }) {
  const { broker } = await requirePartner();
  const data = await loadShell(broker.id);
  return <PartnerShell data={data}>{children}</PartnerShell>;
}

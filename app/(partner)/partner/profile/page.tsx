import { ProfileBoard } from "@/components/partner/profile-board";
import { prisma } from "@/lib/db";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

export default async function PartnerProfilePage() {
  const { broker } = await requirePartner();
  const docs = await prisma.kycDocument.findMany({ where: { brokerId: broker.id } });
  return (
    <ProfileBoard
      profile={{
        name: broker.user.name,
        phone: broker.user.phone ?? "",
        email: broker.user.email ?? "",
        agency: broker.agency ?? "",
        officeAddress: broker.officeAddress ?? "",
        experienceYears: broker.experienceYears,
        languages: Array.isArray(broker.languages) ? (broker.languages as string[]).join(", ") : "",
        reraAgentNo: broker.reraAgentNo,
        reraState: broker.reraState ?? "",
        panMasked: broker.panMasked ?? "",
        aadhaarMasked: broker.aadhaarMasked ?? "",
        bank: broker.bankAccount ? `${broker.bankAccount.bankName} ·· ${broker.bankAccount.last4}` : "Not added",
      }}
      docs={docs.map((doc) => ({
        id: doc.id,
        kind: doc.kind,
        status: doc.status,
        rejectReason: doc.rejectReason,
      }))}
    />
  );
}

import Link from "next/link";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

export default async function PartnerOnboardingPage() {
  const { broker } = await requirePartner();
  return (
    <section className="max-w-xl rounded-[20px] bg-white p-6">
      <h2 className="font-display text-3xl">Finish your partner KYC</h2>
      <p className="mt-3 text-sm leading-6 text-[#5C564B]">
        {broker.kycComplete
          ? "Your KYC is verified. You can receive leads in your chosen areas."
          : "Upload PAN, masked Aadhaar, your RERA certificate and a cancelled cheque. Leads start after Truzo verifies them."}
      </p>
      <Link href="/partner/profile" className="mt-5 inline-flex rounded-full bg-[#17140E] px-4 py-2 text-sm font-bold text-white">
        Open Profile & KYC
      </Link>
    </section>
  );
}

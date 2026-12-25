import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy & Terms" };

export default function PrivacyPage() {
  return (
    <section className="site-wrap bg-page pb-24 pt-16">
      <p className="text-[12px] font-semibold uppercase tracking-[0.34em] text-gold-label">Privacy & terms</p>
      <h1 className="mt-4 font-display text-[40px] font-medium text-ink md:text-[60px]">
        How we hold <em className="italic text-gold-text">your details</em>
      </h1>
      <div className="mt-6 max-w-2xl space-y-4 text-[17px] leading-7 text-muted">
        <p>We use your name and phone number to arrange a conversation about a home you asked about. We do not sell that information.</p>
        <p>Project photographs are artist&apos;s impressions. Prices can change, and the developer confirms the final figure.</p>
        <p>Listings on this site cover published homes across Delhi NCR.</p>
      </div>
    </section>
  );
}

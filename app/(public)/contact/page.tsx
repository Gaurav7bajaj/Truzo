import type { Metadata } from "next";
import { DESK_TEL, DESK_WHATSAPP } from "@/lib/contact";
import { formatPhone } from "@/lib/format";
import { DESK_PHONE } from "@/lib/contact";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <section className="site-wrap bg-page pb-24 pt-16">
      <p className="text-[12px] font-semibold uppercase tracking-[0.34em] text-gold-label">Contact</p>
      <h1 className="mt-4 font-display text-[40px] font-medium text-ink md:text-[60px]">
        Speak with the <em className="italic text-gold-text">desk</em>
      </h1>
      <p className="mt-6 max-w-xl text-[17px] leading-7 text-muted">
        Call or write on WhatsApp. An expert replies during the day, and only about the home you asked about.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href={DESK_TEL} className="rounded-full bg-gold px-6 py-3 text-[13px] font-bold uppercase tracking-[0.14em] text-night">
          Call {formatPhone(DESK_PHONE)}
        </a>
        <a href={DESK_WHATSAPP} className="rounded-full border border-gold-line px-6 py-3 text-[13px] font-bold uppercase tracking-[0.14em] text-gold-label">
          WhatsApp
        </a>
      </div>
    </section>
  );
}

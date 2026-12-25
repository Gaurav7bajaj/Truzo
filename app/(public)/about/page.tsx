import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <section className="site-wrap bg-page pb-24 pt-16">
      <p className="text-[12px] font-semibold uppercase tracking-[0.34em] text-gold-label">About</p>
      <h1 className="mt-4 max-w-3xl font-display text-[40px] font-medium leading-[1.02] text-ink md:text-[60px]">
        A quieter way to <em className="italic text-gold-text">choose a home</em>
      </h1>
      <p className="mt-6 max-w-2xl text-[17px] leading-7 text-muted">
        ApnaGhar helps families across Delhi NCR compare RERA-registered projects with one named expert, from the first visit through to the keys.
      </p>
    </section>
  );
}

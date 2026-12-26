import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@/auth";
import { BenefitIcon } from "@/components/partner/benefit-icon";
import { PartnerLoginForm } from "@/components/partner/partner-login-form";
import { PartnerPackages } from "@/components/partner/partner-packages";
import { partnerBenefitNote, partnerBenefits } from "@/content/partnerBenefits";
import { prisma } from "@/lib/db";
import { resolvePartnerForSession } from "@/lib/partner-session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Truzo Partners — Login or join as a broker" },
  description:
    "Join Truzo Partners to earn higher commission, exclusive properties, locality leads, payment within 7 days, a free CRM, marketing kits and a dedicated manager. Zero joining fee.",
};

export default async function PartnerLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const session = await auth();
  if (session?.user.role === "BROKER") {
    const broker = await resolvePartnerForSession(session.user);
    if (broker && (session.user.sessionVersion ?? 0) === broker.sessionVersion) {
      redirect(broker.kycComplete ? "/partner/dashboard" : "/partner/onboarding");
    }
  }

  const [{ notice }, partnerCount, testimonial] = await Promise.all([
    searchParams,
    prisma.broker.count(),
    prisma.testimonial.findFirst({
      where: { audience: "PARTNER" },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return (
    <main className="bg-[#F6F3EC] pb-16 pt-10 text-[#17140E]">
      <div className="mx-auto max-w-[1180px] px-5 md:px-8">
        <header className="mx-auto max-w-3xl text-center">
          <p className="text-[12px] font-bold uppercase tracking-[0.22em] text-[#8A6A12]">Truzo Partners</p>
          <h1 className="mt-3 font-display text-[40px] font-semibold leading-[1.05] text-[#17140E] md:text-[56px]">
            Grow your real-estate business <em className="italic text-[#A9851C]">with Truzo</em>
          </h1>
          <p className="mt-4 text-sm leading-6 text-[#5C564B] md:text-base">
            For brokers and channel partners across Delhi NCR, Mumbai, Pune, Bengaluru, Hyderabad and Chennai.
          </p>
        </header>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <section className="order-2 rounded-[20px] bg-white p-5 shadow-[0_16px_40px_rgba(23,20,14,0.06)] md:p-7 lg:order-1">
            <h2 className="font-display text-[28px] font-semibold leading-tight text-[#17140E] md:text-[32px]">
              Join <strong className="font-semibold">{partnerCount.toLocaleString("en-IN")} partners</strong> to earn more and{" "}
              <em className="italic text-[#A9851C]">close deals faster</em>
            </h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {partnerBenefits.map((benefit) => (
                <li key={benefit.title} className="flex gap-3 rounded-2xl bg-[#FBFAF7] p-3">
                  <span
                    className={
                      benefit.tone === "terracotta"
                        ? "grid size-10 shrink-0 place-items-center rounded-xl bg-[#F6E4DC] text-[#9A3F1E]"
                        : "grid size-10 shrink-0 place-items-center rounded-xl bg-[#F3E8C4] text-[#8A6A12]"
                    }
                  >
                    <BenefitIcon icon={benefit.icon} />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-[#17140E]">{benefit.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-[#5C564B]">{benefit.line}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs leading-5 text-[#5C564B]">{partnerBenefitNote}</p>
          </section>

          <div id="partner-login-card" className="order-1 scroll-mt-24 lg:order-2">
            <PartnerLoginForm notice={notice} />
            <p className="mt-4 text-center text-xs leading-5 text-[#5C564B]">
              By continuing you agree to the Truzo partner terms and privacy policy.
            </p>
            <p className="mt-2 text-center text-sm text-[#17140E]">
              Looking to buy a home?{" "}
              <Link href="/login" className="font-semibold text-[#8A6A12] underline-offset-2 hover:underline">
                Login as customer
              </Link>
            </p>
          </div>
        </div>

        <PartnerPackages />

        {testimonial ? (
          <figure className="mt-8 rounded-[20px] bg-[#17140E] p-6 text-white md:p-8">
            <figcaption className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#E5C766]">What partners say</figcaption>
            <blockquote className="mt-4 font-display text-2xl leading-snug md:text-[32px]">“{testimonial.quote}”</blockquote>
            <div className="mt-5 flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-full bg-[#C9A227] text-sm font-bold text-[#17140E]">
                {testimonial.name.slice(0, 1)}
              </span>
              <div>
                <p className="text-sm font-semibold">{testimonial.name}</p>
                <p className="text-xs text-white/75">
                  {testimonial.agency ?? testimonial.role}
                  {testimonial.isSample ? " · Sample" : ""}
                </p>
              </div>
            </div>
          </figure>
        ) : null}
      </div>
    </main>
  );
}

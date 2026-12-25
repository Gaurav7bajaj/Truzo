import type { Metadata } from "next";
import { requireRole } from "@/lib/authz";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const user = await requireRole("ADMIN");
  const [projects, deals, leads, loans] = await Promise.all([
    prisma.project.count(),
    prisma.deal.count({ where: { status: "LIVE" } }),
    prisma.lead.count(),
    prisma.loanApplication.count(),
  ]);

  return (
    <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-sm text-pine-700">Admin</p>
      <h1 className="mt-2 font-display text-5xl text-pine-900">{user.name}</h1>
      <dl className="mt-8 grid grid-cols-2 gap-3">
        {[
          ["Projects", projects],
          ["Live deals", deals],
          ["Leads", leads],
          ["Loan files", loans],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl bg-sand-100 px-4 py-5">
            <dt className="text-sm text-ink-500">{label}</dt>
            <dd className="font-display text-4xl text-pine-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

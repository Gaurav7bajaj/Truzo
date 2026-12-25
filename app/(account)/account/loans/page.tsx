import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/lib/authz";
import { prisma } from "@/lib/db";
import { formatINR } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Loans" };

export default async function LoansPage() {
  const user = await requireRole("BUYER");
  const loans = await prisma.loanApplication.findMany({
    where: { buyerId: user.id },
    include: { project: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section>
      <h1 className="font-sans text-[2rem] font-bold text-ink-900">Loans</h1>
      {loans.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No loan file yet"
            body="Estimate an EMI on the home loans page. A submitted file will be listed here with its status."
            action={
              <Link href="/home-loans" className="inline-flex h-11 items-center rounded-xl bg-pine-900 px-4 text-sm font-semibold text-white">
                Estimate EMI
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-sand-100">
          {loans.map((loan) => (
            <li key={loan.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-semibold text-ink-900">{loan.project.name}</p>
                <p className="text-sm text-ink-500">
                  {formatINR(loan.loanAmount)} · {loan.tenureYears} years
                </p>
              </div>
              <p className="text-sm text-pine-700">{loan.status}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

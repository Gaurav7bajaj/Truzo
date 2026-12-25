import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/lib/authz";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Site visits" };

export default async function VisitsPage() {
  const user = await requireRole("BUYER");
  const visits = await prisma.siteVisit.findMany({
    where: { lead: { buyerId: user.id } },
    include: { lead: { include: { project: true } } },
    orderBy: { slotStart: "desc" },
  });

  return (
    <section>
      <h1 className="font-sans text-[2rem] font-bold text-ink-900">Site visits</h1>
      {visits.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No visits booked"
            body="A site visit appears here once an expert confirms a slot with you."
            action={
              <Link href="/#featured" className="inline-flex h-11 items-center rounded-xl bg-pine-900 px-4 text-sm font-semibold text-white">
                Browse homes
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-sand-100">
          {visits.map((visit) => (
            <li key={visit.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-semibold text-ink-900">{visit.lead.project.name}</p>
                <p className="text-sm text-ink-500">
                  {visit.slotStart.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} · {visit.mode}
                </p>
              </div>
              <p className="text-sm text-pine-700">{visit.status}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

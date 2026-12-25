import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/lib/authz";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Enquiries" };

export default async function EnquiriesPage() {
  const user = await requireRole("BUYER");
  const leads = await prisma.lead.findMany({
    where: { buyerId: user.id },
    include: { project: true, broker: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section>
      <h1 className="font-sans text-[2rem] font-bold text-ink-900">Enquiries</h1>
      {leads.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No enquiries yet"
            body="When you ask about a home, the expert and the project will be listed here."
            action={
              <Link href="/#featured" className="inline-flex h-11 items-center rounded-xl bg-pine-900 px-4 text-sm font-semibold text-white">
                Find a home
              </Link>
            }
          />
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-sand-100">
          {leads.map((lead) => (
            <li key={lead.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-semibold text-ink-900">{lead.project.name}</p>
                <p className="text-sm text-ink-500">With {lead.broker.user.name}</p>
              </div>
              <p className="text-sm text-pine-700">{lead.stage.replaceAll("_", " ")}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

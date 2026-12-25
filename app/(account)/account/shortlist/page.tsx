import type { Metadata } from "next";
import Link from "next/link";
import { Cover } from "@/components/home/cover";
import { EmptyState } from "@/components/ui/empty-state";
import { requireRole } from "@/lib/authz";
import { prisma } from "@/lib/db";
import { formatPriceOnwards } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shortlist" };

export default async function ShortlistPage() {
  const user = await requireRole("BUYER");
  const rows = await prisma.shortlist.findMany({
    where: { userId: user.id },
    include: {
      project: {
        include: {
          developer: true,
          territory: true,
          media: { where: { type: "PHOTO" }, orderBy: { order: "asc" }, take: 1 },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section>
      <h1 className="font-sans text-[2rem] font-bold text-ink-900">Shortlist</h1>
      {rows.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No homes saved yet"
            body="Tap the heart on a project and it will wait here."
            action={
              <Link href="/#featured" className="inline-flex h-11 items-center rounded-xl bg-pine-900 px-4 text-sm font-semibold text-white">
                Browse homes
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {rows.map((row) => {
            const cover = row.project.media[0];
            return (
              <article key={row.id} className="overflow-hidden rounded-2xl ring-1 ring-sand-100">
                <div className="relative aspect-[16/10]">
                  <Cover src={cover?.url ?? "/media/fallback-home.svg"} alt={row.project.name} sizes="400px" />
                </div>
                <div className="p-4">
                  <h2 className="font-display text-2xl text-pine-900">{row.project.name}</h2>
                  <p className="text-sm text-ink-500">{row.project.developer.name}</p>
                  <p className="text-sm">
                    {row.project.territory.locality}, {row.project.territory.city}
                  </p>
                  <p className="mt-1 font-display text-2xl text-pine-900">{formatPriceOnwards(row.project.priceMin)}</p>
                  <Link href={`/projects/${row.project.slug}`} className="mt-3 inline-flex h-11 items-center rounded-xl bg-pine-900 px-4 text-sm font-semibold text-white">
                    View details
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

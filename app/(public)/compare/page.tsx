import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatAreaRange, formatBhkList, formatProjectPrice } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Compare homes" };

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ slugs?: string }>;
}) {
  const { slugs } = await searchParams;
  const list = (slugs ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);

  const projects = list.length
    ? await prisma.project.findMany({
        where: { slug: { in: list }, publishState: "PUBLISHED" },
        include: { developer: true, territory: true, configurations: true, rera: true },
      })
    : [];
  const ordered = list.map((slug) => projects.find((project) => project.slug === slug)).filter((project) => Boolean(project));

  return (
    <section className="mx-auto w-full max-w-[1320px] px-5 py-10 md:px-12">
      <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-gold-label">Compare</p>
      <h1 className="mt-3 font-display text-[40px] font-medium text-ink">Side by side</h1>
      {ordered.length === 0 ? (
        <p className="mt-6 text-muted">Choose homes from a project page to compare them here.</p>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-hairline">
                <th className="py-3 text-gold-label"> </th>
                {ordered.map((project) => (
                  <th key={project!.id} className="py-3 font-display text-2xl font-medium text-ink">
                    <Link href={`/projects/${project!.slug}`}>{project!.name}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <CompareRow label="Locality" values={ordered.map((project) => `${project!.territory.locality}, ${project!.territory.city}`)} />
              <CompareRow label="Developer" values={ordered.map((project) => project!.developer.name)} />
              <CompareRow label="Price" values={ordered.map((project) => `${formatProjectPrice(project!.priceMin)} onwards`)} />
              <CompareRow
                label="Configuration"
                values={ordered.map((project) => formatBhkList(project!.configurations.map((item) => item.bhk)))}
              />
              <CompareRow
                label="Size"
                values={ordered.map((project) => {
                  const areas = project!.configurations.map((item) => item.carpetArea);
                  return formatAreaRange(Math.min(...areas), Math.max(...areas));
                })}
              />
              <CompareRow label="RERA" values={ordered.map((project) => project!.rera?.reraNumber ?? "—")} />
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function CompareRow({ label, values }: { label: string; values: string[] }) {
  return (
    <tr className="border-b border-hairline">
      <th className="py-3 pr-4 font-semibold text-muted">{label}</th>
      {values.map((value, index) => (
        <td key={`${label}-${index}`} className="py-3 text-ink">
          {value}
        </td>
      ))}
    </tr>
  );
}

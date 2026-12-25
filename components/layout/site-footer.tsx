import Link from "next/link";
import { DemoPill } from "@/components/layout/demo-pill";
import { prisma } from "@/lib/db";

type FooterLocality = { label: string; count: number };

async function footerContent(): Promise<{
  localities: FooterLocality[];
  disclaimer: string;
  rera: string;
}> {
  const disclaimer =
    "Images are artist's impressions. Prices subject to change.";
  try {
    const [territories, settings] = await Promise.all([
      prisma.territory.findMany({
        where: { projects: { some: { publishState: "PUBLISHED" } } },
        include: { _count: { select: { projects: true } } },
      }),
      prisma.setting.findMany({ where: { key: { in: ["footer.disclaimer", "footer.reraSample"] } } }),
    ]);
    const byKey = new Map(settings.map((setting) => [setting.key, setting.value]));
    const storedDisclaimer = byKey.get("footer.disclaimer");
    const storedRera = byKey.get("footer.reraSample");
    return {
      localities: territories
        .sort((a, b) => b._count.projects - a._count.projects)
        .slice(0, 6)
        .map((territory) => ({
          label: `${territory.locality}, ${territory.city}`,
          count: territory._count.projects,
        })),
      disclaimer: typeof storedDisclaimer === "string" ? storedDisclaimer : disclaimer,
      rera: typeof storedRera === "string" ? storedRera : "DLRERA2026A0001",
    };
  } catch {
    return { localities: [], disclaimer, rera: "DLRERA2026A0001" };
  }
}

export async function SiteFooter() {
  const content = await footerContent();

  return (
    <footer className="bg-pine-900 text-ivory-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-display text-3xl">GAP</p>
          <p className="mt-3 max-w-xs text-sm leading-6 text-gold-300">{content.disclaimer}</p>
          <DemoPill />
        </div>
        <div>
          <p className="text-xs tracking-[0.18em] text-gold-300">QUICK LINKS</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/">Home</Link></li>
            <li><Link href="/design">Design system</Link></li>
            <li><Link href="/login">Login</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs tracking-[0.18em] text-gold-300">POPULAR LOCALITIES</p>
          {content.localities.length === 0 ? (
            <p className="mt-3 text-sm text-gold-300">Seed the database to list localities.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {content.localities.map((locality) => (
                <li key={locality.label}>
                  {locality.label}
                  <span className="text-gold-300"> · {locality.count}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-gold-300">Sample RERA agent {content.rera}</p>
        </div>
      </div>
    </footer>
  );
}

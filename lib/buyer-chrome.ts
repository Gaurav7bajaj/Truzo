import { prisma } from "@/lib/db";
import type { HomePayload } from "@/lib/home-data";

export async function loadBuyerChrome() {
  const [projects, developers] = await Promise.all([
    prisma.project.findMany({
      where: { publishState: "PUBLISHED" },
      orderBy: { priceMin: "asc" },
      select: {
        name: true,
        slug: true,
        territory: { select: { slug: true, locality: true, city: true, zone: true } },
      },
    }),
    prisma.developer.findMany({
      orderBy: { name: "asc" },
      select: { name: true, _count: { select: { projects: true } } },
    }),
  ]);
  const places = [...new Map(projects.map(({ territory }) => [territory.slug, territory])).values()];
  const suggestions: HomePayload["suggestions"] = [
    ...places.map(({ locality, city, zone, slug }) => ({
      kind: "Locality" as const, label: locality, hint: city, href: `/homes?locality=${slug}`, city, zone,
    })),
    ...projects.map(({ name, slug, territory: { locality, city, zone } }) => ({
      kind: "Project" as const, label: name, hint: `${locality}, ${city}`, href: `/projects/${slug}`, city, zone,
    })),
    ...developers.map(({ name, _count }) => ({
      kind: "Developer" as const, label: name, hint: `${_count.projects} projects`,
      href: `/homes?developer=${encodeURIComponent(name)}`, city: "", zone: "",
    })),
  ];
  return {
    suggestions,
    localities: [...new Set(places.map((place) => place.locality))].sort(),
  };
}

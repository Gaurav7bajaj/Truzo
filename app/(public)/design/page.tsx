import type { Metadata } from "next";
import { DesignKit } from "@/components/design/design-kit";
import { prisma } from "@/lib/db";
import { toProjectCard, type ProjectCardData } from "@/lib/project-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Design system",
  description: "Buttons, badges, cards, forms, and the quiet-luxury palette for Truzo.",
};

export default async function DesignPage() {
  let cards: ProjectCardData[] = [];
  try {
    const projects = await prisma.project.findMany({
      where: { featured: true, publishState: "PUBLISHED" },
      include: {
        developer: true,
        territory: true,
        configurations: true,
        media: { where: { type: "PHOTO" }, orderBy: { order: "asc" }, take: 1 },
        deals: { where: { status: "LIVE" }, take: 1 },
      },
    });
    projects.sort((a, b) => b.deals.length - a.deals.length || b.priceMin - a.priceMin);
    cards = projects.slice(0, 3).map(toProjectCard);
  } catch {
    cards = [];
  }

  const serverNow = Date.now();
  const dealEndsAt = new Date(serverNow + 5 * 3600_000 + 42 * 60_000 + 10_000).toISOString();

  return (
    <div className="bg-ivory-50">
      <DesignKit cards={cards} serverNow={serverNow} dealEndsAt={dealEndsAt} />
    </div>
  );
}

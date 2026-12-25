import { ProjectCard } from "@/components/buyer/project-card";
import { SectionHeader } from "@/components/buyer/ui";
import type { MarketCard } from "@/lib/catalogue";

export function CatalogueGrid({
  eyebrow,
  title,
  italic,
  subtitle,
  projects,
  saved,
}: {
  eyebrow: string;
  title: string;
  italic: string;
  subtitle: string;
  projects: MarketCard[];
  saved: string[];
}) {
  const savedSet = new Set(saved);
  return (
    <section className="site-wrap bg-page pb-24 pt-16">
      <SectionHeader eyebrow={eyebrow} title={title} italic={italic} subtitle={subtitle} />
      {projects.length === 0 ? (
        <p className="mt-10 text-[17px] text-muted">No homes match this search. Try another locality or budget.</p>
      ) : (
        <div className="mt-10 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.slug} data={project} saved={savedSet.has(project.slug)} />
          ))}
        </div>
      )}
    </section>
  );
}

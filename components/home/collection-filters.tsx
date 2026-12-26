"use client";

import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import { type ReactNode, useMemo, useRef, useState } from "react";
import { ProjectCard } from "@/components/buyer/project-card";
import type { MarketCard } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

type HomeTypeFilter = MarketCard["homeType"];
type BudgetFilter = "under-50" | "50-100" | "100-300" | "300-plus";

const TYPE_OPTIONS: { value: HomeTypeFilter; label: string }[] = [
  { value: "apartment", label: "Apartments" },
  { value: "villa", label: "Villas" },
  { value: "builder-floor", label: "Builder floors" },
  { value: "penthouse", label: "Penthouses" },
];

const BUDGET_OPTIONS: { value: BudgetFilter; label: string; min: number; max: number }[] = [
  { value: "under-50", label: "Under ₹50 L", min: 0, max: 50_00_000 },
  { value: "50-100", label: "₹50 L–1 Cr", min: 50_00_000, max: 1_00_00_000 },
  { value: "100-300", label: "₹1–3 Cr", min: 1_00_00_000, max: 3_00_00_000 },
  { value: "300-plus", label: "₹3 Cr+", min: 3_00_00_000, max: Number.POSITIVE_INFINITY },
];

const PAGE_SIZE = 12;

export function CollectionFilters({
  projects,
  saved,
  children,
}: {
  projects: MarketCard[];
  saved: string[];
  children: ReactNode;
}) {
  const [selectedType, setSelectedType] = useState<HomeTypeFilter | null>(null);
  const [selectedBudget, setSelectedBudget] = useState<BudgetFilter | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const contentRef = useRef<HTMLDivElement>(null);

  const savedSet = useMemo(() => new Set(saved), [saved]);
  const hasFilter = selectedType !== null || selectedBudget !== null;

  const filtered = useMemo(() => {
    if (!hasFilter) return [];
    const budget = BUDGET_OPTIONS.find((item) => item.value === selectedBudget) ?? null;
    return projects.filter((project) => {
      if (selectedType && project.homeType !== selectedType) return false;
      if (budget && (project.priceMin < budget.min || project.priceMin >= budget.max)) return false;
      return true;
    });
  }, [hasFilter, projects, selectedBudget, selectedType]);

  const typeCounts = useMemo(() => {
    const budget = BUDGET_OPTIONS.find((item) => item.value === selectedBudget) ?? null;
    const counts: Record<HomeTypeFilter, number> = {
      apartment: 0,
      villa: 0,
      "builder-floor": 0,
      penthouse: 0,
    };
    for (const project of projects) {
      if (budget && (project.priceMin < budget.min || project.priceMin >= budget.max)) continue;
      counts[project.homeType] += 1;
    }
    return counts;
  }, [projects, selectedBudget]);

  const budgetCounts = useMemo(() => {
    const counts: Record<BudgetFilter, number> = {
      "under-50": 0,
      "50-100": 0,
      "100-300": 0,
      "300-plus": 0,
    };
    for (const project of projects) {
      if (selectedType && project.homeType !== selectedType) continue;
      for (const option of BUDGET_OPTIONS) {
        if (project.priceMin >= option.min && project.priceMin < option.max) {
          counts[option.value] += 1;
          break;
        }
      }
    }
    return counts;
  }, [projects, selectedType]);

  const catalogueHref = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedType) params.set("type", selectedType);
    if (selectedBudget) params.set("budget", selectedBudget);
    const qs = params.toString();
    return qs ? `/homes?${qs}` : "/homes";
  }, [selectedBudget, selectedType]);

  const activeSummary = useMemo(() => {
    const parts: string[] = [];
    const typeLabel = TYPE_OPTIONS.find((item) => item.value === selectedType)?.label;
    const budgetLabel = BUDGET_OPTIONS.find((item) => item.value === selectedBudget)?.label;
    if (typeLabel) parts.push(typeLabel);
    if (budgetLabel) parts.push(budgetLabel);
    return parts.join(" · ");
  }, [selectedBudget, selectedType]);

  function scrollResultsIntoView() {
    const node = contentRef.current;
    if (!node) return;
    const top = node.getBoundingClientRect().top;
    if (top < 80 || top > window.innerHeight * 0.65) {
      node.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function toggleType(value: HomeTypeFilter) {
    const next = selectedType === value ? null : value;
    setSelectedType(next);
    setVisibleCount(PAGE_SIZE);
    if (next !== null || selectedBudget !== null) {
      scrollResultsIntoView();
    }
  }

  function toggleBudget(value: BudgetFilter) {
    const next = selectedBudget === value ? null : value;
    setSelectedBudget(next);
    setVisibleCount(PAGE_SIZE);
    if (next !== null || selectedType !== null) {
      scrollResultsIntoView();
    }
  }

  function clearAll() {
    setSelectedType(null);
    setSelectedBudget(null);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pb-16 pt-10 md:px-8 md:pt-14 lg:grid lg:grid-cols-[264px_minmax(0,1fr)] lg:items-start lg:gap-10 lg:px-10">
      <aside
        aria-label="Filter homes"
        className="mb-10 lg:sticky lg:top-[92px] lg:mb-0 lg:max-h-[calc(100vh-112px)] lg:overflow-y-auto"
      >
        <div className="rounded-[20px] border border-hairline-2 bg-white p-4 shadow-card">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-page text-gold-label">
                <SlidersHorizontal className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-label">
                  Browse homes
                </p>
                <p className="text-xs text-ink-soft">Filter as you scroll</p>
              </div>
            </div>

            {hasFilter ? (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1 rounded-full border border-hairline-2 bg-page px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:border-ink"
              >
                <X className="size-3" aria-hidden="true" />
                Clear
              </button>
            ) : null}
          </div>

          <div className="mt-3.5 border-t border-hairline pt-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-label">
              By type
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5 lg:flex lg:flex-col lg:gap-1.5">
              {TYPE_OPTIONS.map((option) => {
                const active = selectedType === option.value;
                const count = typeCounts[option.value];
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleType(option.value)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[13px] font-semibold transition",
                      active
                        ? "border-ink bg-ink text-white"
                        : "border-hairline-2 bg-page text-ink hover:border-gold hover:bg-white",
                    )}
                  >
                    <span>{option.label}</span>
                    <span
                      className={cn(
                        "text-[11px] font-medium tabular-nums",
                        active ? "text-white/75" : "text-ink-soft",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3.5 border-t border-hairline pt-3.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-label">
              By budget
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5 lg:flex lg:flex-col lg:gap-1.5">
              {BUDGET_OPTIONS.map((option) => {
                const active = selectedBudget === option.value;
                const count = budgetCounts[option.value];
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleBudget(option.value)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[13px] font-semibold tabular-nums transition",
                      active
                        ? "border-ink bg-ink text-white"
                        : "border-hairline-2 bg-page text-ink hover:border-gold hover:bg-white",
                    )}
                  >
                    <span>{option.label}</span>
                    <span
                      className={cn(
                        "text-[11px] font-medium tabular-nums",
                        active ? "text-white/75" : "text-ink-soft",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {hasFilter ? (
            <div className="mt-3.5 border-t border-hairline pt-3.5">
              <p className="text-xs font-semibold text-ink">
                <span className="tabular-nums text-gold-label">
                  {filtered.length.toLocaleString("en-IN")}
                </span>{" "}
                matching {filtered.length === 1 ? "home" : "homes"}
              </p>
              <Link
                href={catalogueHref}
                className="mt-2 inline-flex text-xs font-semibold text-gold-label underline-offset-4 hover:underline"
              >
                Open full catalogue →
              </Link>
            </div>
          ) : null}
        </div>
      </aside>

      <div ref={contentRef} className="min-w-0 scroll-mt-24">
        {hasFilter ? (
          <section aria-label="Filtered homes">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline-2 pb-6">
              <div>
                <p className="flex items-center gap-3 text-[12px] font-bold uppercase tracking-[0.22em] text-gold-label">
                  <span className="inline-block h-px w-8 bg-gold" aria-hidden="true" />
                  Filtered homes
                </p>
                <h2 className="mt-3 font-display text-[36px] font-medium leading-[1.06] text-ink md:text-[46px]">
                  {activeSummary}
                </h2>
                <p className="mt-2 text-sm text-ink-soft">
                  Showing{" "}
                  <span className="font-semibold tabular-nums text-ink">
                    {filtered.length.toLocaleString("en-IN")}
                  </span>{" "}
                  matching {filtered.length === 1 ? "home" : "homes"} across Delhi NCR.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-1.5 rounded-full border border-hairline-2 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:border-ink"
                >
                  <X className="size-3.5" aria-hidden="true" />
                  Clear filters
                </button>
                <Link
                  href={catalogueHref}
                  className="inline-flex items-center rounded-full border border-ink bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-ink/90"
                >
                  Open full catalogue →
                </Link>
              </div>
            </div>

            {filtered.length > 0 ? (
              <>
                <div className="mt-8 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {filtered.slice(0, visibleCount).map((project) => (
                    <ProjectCard
                      key={project.slug}
                      data={project}
                      saved={savedSet.has(project.slug)}
                    />
                  ))}
                </div>

                {filtered.length > visibleCount ? (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((current) => current + PAGE_SIZE)}
                      className="inline-flex items-center justify-center rounded-full border border-ink bg-white px-6 py-3 text-sm font-semibold text-ink transition hover:bg-ink hover:text-white"
                    >
                      Show more homes ({Math.min(PAGE_SIZE, filtered.length - visibleCount)} more)
                    </button>
                    <Link
                      href={catalogueHref}
                      className="inline-flex items-center justify-center rounded-full border border-hairline-2 bg-page px-6 py-3 text-sm font-semibold text-ink transition hover:border-ink"
                    >
                      View all {filtered.length.toLocaleString("en-IN")} in catalogue →
                    </Link>
                  </div>
                ) : null}
              </>
            ) : (
              <div className="mt-8 rounded-[20px] border border-hairline-2 bg-white p-10 text-center">
                <p className="font-display text-2xl text-ink">No homes match this combination yet</p>
                <p className="mt-2 text-sm text-ink-soft">
                  Try another option in the left sidebar or clear your filters to see all collections.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-5 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Reset filters
                </button>
              </div>
            )}
          </section>
        ) : (
          <div className="[&>section.site-wrap]:!max-w-none [&>section.site-wrap]:!px-0 [&>section:first-child]:!pt-0">
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

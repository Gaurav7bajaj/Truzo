"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { toast } from "sonner";
import { useBuyer } from "@/components/deals/favourites";

export function ReadingListProvider({ initial, children }: { initial: string[]; children: ReactNode }) {
  const buyer = useBuyer();
  const savedRef = useRef(new Set(initial));
  const inflight = useRef(new Set<string>());
  const buyerRef = useRef(buyer);
  useEffect(() => {
    buyerRef.current = buyer;
  });

  useEffect(() => {
    const paint = () => {
      document.querySelectorAll<HTMLButtonElement>("[data-bookmark]").forEach((button) => {
        const slug = button.dataset.bookmark ?? "";
        const saved = savedRef.current.has(slug);
        button.setAttribute("aria-pressed", saved ? "true" : "false");
        const title = button.dataset.title ?? "article";
        button.setAttribute("aria-label", saved ? `Remove ${title} from reading list` : `Save ${title} to reading list`);
        const path = button.querySelector("path");
        if (path) path.setAttribute("fill", saved ? "#C9A227" : "none");
      });
    };
    paint();

    const onClick = (event: MouseEvent) => {
      const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("[data-bookmark]");
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      const slug = button.dataset.bookmark ?? "";
      const current = buyerRef.current;
      const wasSignedIn = current.signedIn;
      current.requireLogin(() => {
        if (inflight.current.has(slug)) return;
        inflight.current.add(slug);
        const run = async () => {
          if (!wasSignedIn) {
            const existing = await fetch("/api/blog/saved", { credentials: "same-origin" });
            if (existing.ok) {
              const payload = (await existing.json()) as { slugs?: string[] };
              savedRef.current = new Set(payload.slugs ?? []);
            }
          }
          const willSave = !savedRef.current.has(slug);
          const next = new Set(savedRef.current);
          if (willSave) next.add(slug);
          else next.delete(slug);
          savedRef.current = next;
          paint();
          try {
            const response = await fetch("/api/blog/saved", {
              method: willSave ? "POST" : "DELETE",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ slug }),
            });
            if (!response.ok) {
              const payload = (await response.json().catch(() => null)) as { error?: string } | null;
              throw new Error(payload?.error ?? "Could not update your reading list.");
            }
            toast.success(willSave ? "Saved to your reading list." : "Removed from your reading list.");
          } catch (error) {
            const copy = new Set(savedRef.current);
            if (willSave) copy.delete(slug);
            else copy.add(slug);
            savedRef.current = copy;
            paint();
            toast.error(error instanceof Error ? error.message : "Could not update your reading list.");
          } finally {
            inflight.current.delete(slug);
          }
        };
        void run();
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return <>{children}</>;
}

"use client";

import { MessageCircle, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { MarketCard } from "@/lib/catalogue";

export function Assistant({ projects }: { projects: MarketCard[] }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("open-assistant", onOpen);
    return () => window.removeEventListener("open-assistant", onOpen);
  }, []);

  const matches = useMemo(() => answer(projects, text), [projects, text]);

  return (
    <>
      <button
        id="assistant"
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-30 grid size-14 place-items-center rounded-full bg-pine-900 text-white shadow-md ring-4 ring-gold-300/70"
        aria-label="Open ApnaGhar assistant"
      >
        <MessageCircle className="size-6" />
      </button>
      {open ? (
        <div className="fixed bottom-24 right-4 z-30 w-[min(24rem,calc(100%-2rem))] rounded-3xl bg-white p-4 shadow-md ring-1 ring-sand-100">
          <div className="flex items-center justify-between">
            <p className="font-display text-2xl text-pine-900">Ask ApnaGhar</p>
            <button type="button" aria-label="Close assistant" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-full hover:bg-sand-100">
              <X className="size-4" />
            </button>
          </div>
          <p className="mt-1 text-sm text-ink-500">Try “3 BHK in Gurugram under 2 Cr”.</p>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
            }}
          >
            <label className="sr-only" htmlFor="assistant-q">
              Question
            </label>
            <input
              id="assistant-q"
              value={text}
              onChange={(event) => setText(event.target.value)}
              className="h-11 flex-1 rounded-xl border border-sand-100 px-3 text-sm outline-none"
              placeholder="City, BHK, budget"
            />
          </form>
          <ul className="mt-3 max-h-64 space-y-2 overflow-auto">
            {matches.map((project) => (
              <li key={project.slug}>
                <Link href={`/projects/${project.slug}`} className="block rounded-xl bg-sand-100 px-3 py-2 text-sm">
                  <span className="font-semibold text-ink-900">{project.name}</span>
                  <span className="block text-ink-500">
                    {project.locality} · {project.priceLabel}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}

function answer(projects: MarketCard[], text: string): MarketCard[] {
  const query = text.toLowerCase();
  const bhk = query.match(/(\d)\s*bhk/)?.[1];
  const crore = query.match(/(\d+(?:\.\d+)?)\s*cr/);
  const lakh = query.match(/(\d+(?:\.\d+)?)\s*l(?:akh)?/);
  const cap = crore ? Number(crore[1]) * 1_00_00_000 : lakh ? Number(lakh[1]) * 1_00_000 : null;
  const filtered = projects.filter((project) => {
    if (bhk && !project.bhkLabel.includes(bhk)) return false;
    if (cap && project.priceMin > cap) return false;
    if (query.includes("gurugram") && project.city !== "Gurugram") return false;
    if (query.includes("delhi") && !query.includes("noida") && project.city !== "Delhi") return false;
    if (query.includes("noida") && !query.includes("greater") && !(project.city === "Noida" && project.zone !== "Noida Extension" && project.zone !== "Greater Noida West")) return false;
    if (query.includes("ghaziabad") && project.city !== "Ghaziabad") return false;
    if (query.includes("greater noida") && project.zone !== "Noida Extension" && project.zone !== "Greater Noida West") return false;
    return true;
  });
  return (filtered.length > 0 ? filtered : projects).slice(0, 4);
}

"use client";

import { Heart } from "lucide-react";
import Image from "next/image";
import { StatusBadge } from "@/components/ui/badge";
import type { ProjectCardData } from "@/lib/project-view";
import { cn } from "@/lib/utils";

export function ProjectCard({
  data,
  saved = false,
  compared = false,
  onSave,
  onCompare,
}: {
  data: ProjectCardData;
  saved?: boolean;
  compared?: boolean;
  onSave?: () => void;
  onCompare?: () => void;
}) {
  return (
    <article className="group overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-gold-500/30">
      <div className="relative aspect-[16/10] overflow-hidden bg-sand-100">
        {data.imageUrl.endsWith(".svg") ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.imageUrl} alt={data.imageAlt} className="h-full w-full object-cover" />
        ) : (
          <Image
            src={data.imageUrl}
            alt={data.imageAlt}
            fill
            sizes="(min-width: 1024px) 33vw, 100vw"
            className="object-cover motion-safe:transition motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]"
          />
        )}
        <div className="absolute left-3 top-3">
          <StatusBadge status={data.status} />
        </div>
        {data.hasDeal ? (
          <span className="absolute bottom-3 left-3 rounded-full bg-terracotta-700 px-2.5 py-1 text-xs font-semibold text-ivory-50">
            Deal
          </span>
        ) : null}
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${data.name} from shortlist` : `Shortlist ${data.name}`}
          onClick={onSave}
          className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-ivory-50/95 text-pine-900"
        >
          <Heart className={cn("size-4", saved && "fill-terracotta-700 text-terracotta-700")} />
        </button>
      </div>
      <div className="space-y-1.5 p-4">
        <h3 className="font-display text-2xl leading-tight text-pine-900">{data.name}</h3>
        <p className="text-sm text-ink-500">{data.developer}</p>
        <p className="text-sm text-ink-900">
          {data.locality}, {data.city}
        </p>
        <p className="text-sm text-ink-500">
          {data.bhkLabel} · {data.areaLabel}
        </p>
        <p className="font-display text-xl text-pine-900">{data.priceLabel}</p>
        <label className="flex items-center gap-2 pt-1 text-sm text-ink-900">
          <input
            type="checkbox"
            checked={compared}
            onChange={onCompare}
            className="size-4 accent-pine-900"
          />
          Compare
        </label>
      </div>
    </article>
  );
}

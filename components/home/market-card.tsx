"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Cover } from "@/components/home/cover";
import { StatusBadge } from "@/components/ui/badge";
import { toggleShortlist } from "@/lib/shortlist-action";
import type { MarketCard } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

export function MarketProjectCard({
  data,
  saved,
  onEnquire,
}: {
  data: MarketCard;
  saved: boolean;
  onEnquire: (card: MarketCard) => void;
}) {
  const router = useRouter();
  const [hearted, setHearted] = useState(saved);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-sand-100 transition hover:-translate-y-1 hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden bg-sand-100">
        <Cover
          src={data.imageUrl}
          alt={data.imageAlt}
          sizes="(min-width: 1024px) 340px, 86vw"
          className="transition duration-500 group-hover:scale-105"
        />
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
          aria-pressed={hearted}
          aria-label={hearted ? `Remove ${data.name} from shortlist` : `Shortlist ${data.name}`}
          onClick={async () => {
            const result = await toggleShortlist(data.slug);
            if (!result.ok) {
              router.push("/login?callbackUrl=/account/shortlist");
              return;
            }
            setHearted(result.saved);
          }}
          className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-white/95 text-pine-900"
        >
          <Heart className={cn("size-4", hearted && "fill-terracotta-700 text-terracotta-700")} />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="font-display text-[1.7rem] leading-tight text-pine-900">{data.name}</h3>
        <p className="text-sm text-ink-500">{data.developer}</p>
        <p className="text-sm text-ink-900">
          {data.locality}, {data.city}
        </p>
        <p className="text-sm text-ink-500">
          {data.bhkLabel} · {data.areaLabel}
        </p>
        <p className="font-display text-2xl text-pine-900">{data.priceLabel}</p>
        <div className="mt-auto flex gap-2 pt-3">
          <Link href={`/projects/${data.slug}`} className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-pine-900 text-sm font-semibold text-ivory-50">
            View details
          </Link>
          <button
            type="button"
            onClick={() => onEnquire(data)}
            className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-gold-500 text-sm font-semibold text-pine-900"
          >
            Enquire
          </button>
        </div>
      </div>
    </article>
  );
}

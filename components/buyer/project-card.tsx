"use client";

import { Heart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { GoldPill } from "@/components/buyer/ui";
import { Cover } from "@/components/home/cover";
import type { MarketCard } from "@/lib/catalogue";
import { formatPriceSpaced } from "@/lib/format";
import { toggleShortlist } from "@/lib/shortlist-action";
import { cn } from "@/lib/utils";

function pillLabel(card: MarketCard): string {
  if (card.luxury) return "Luxury";
  if (card.status === "READY_TO_MOVE") return "Ready to Move";
  if (card.status === "NEW_LAUNCH") return "New Launch";
  return "Growing";
}

export function ProjectCard({ data, saved }: { data: MarketCard; saved: boolean }) {
  const router = useRouter();
  const [hearted, setHearted] = useState(saved);

  return (
    <article className="card-lift overflow-hidden rounded-[20px] bg-card shadow-card">
      <div className="relative aspect-[3/2] overflow-hidden">
        <Link href={`/projects/${data.slug}`} className="absolute inset-0" aria-label={`View ${data.name}`}>
          <Cover src={data.imageUrl} alt={data.imageAlt} sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw" />
        </Link>
        <div className="absolute left-4 top-4">
          <GoldPill>{pillLabel(data)}</GoldPill>
        </div>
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
          className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-[rgba(23,20,14,.72)] text-white"
        >
          <Heart className={cn("size-4", hearted && "fill-gold text-gold")} strokeWidth={1.7} />
        </button>
      </div>
      <div className="px-7 py-[26px]">
        <h3 className="font-display text-[32px] font-medium leading-tight text-ink">
          <Link href={`/projects/${data.slug}`}>{data.name}</Link>
        </h3>
        <p className="mt-1 text-[15px] text-muted-2">
          {data.locality}, {data.city}
        </p>
        <p className="mt-1 text-[15px] text-ink-soft">
          {data.bhkLabel} · {data.areaLabel}
        </p>
        <div className="mt-5 flex items-end justify-between gap-4 border-t border-hairline pt-4">
          <p>
            <span className="font-display text-[30px] font-semibold text-gold-text">{formatPriceSpaced(data.priceMin)}</span>
            <span className="ml-2 text-[16px] text-ink-soft">Onwards</span>
          </p>
          <Link href={`/projects/${data.slug}`} className="text-[13px] font-bold uppercase tracking-[0.16em] text-ink">
            View →
          </Link>
        </div>
      </div>
    </article>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatINR } from "@/lib/format";
import type { MatchCard } from "@/lib/assist/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shared shortlist",
  robots: { index: false, follow: false },
};

export default async function SharedShortlist({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const conversation = await prisma.assistConversation.findUnique({ where: { shareToken: token } });
  if (!conversation) notFound();
  const homes = (Array.isArray(conversation.shortlist) ? conversation.shortlist : []) as unknown as MatchCard[];
  return (
    <main className="mx-auto max-w-[900px] px-5 py-12">
      <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-[#8A6A12]">Shared shortlist · read only</p>
      <h1 className="mt-2 font-display text-4xl text-ink">{conversation.title}</h1>
      <ul className="mt-8 grid gap-4">
        {homes.map((home) => (
          <li key={home.projectId}>
            <Link href={`/projects/${home.slug}`} className="flex items-center gap-4 rounded-[18px] border border-[#EFE7D2] bg-white p-4">
              <img src={home.imageUrl} alt={home.imageAlt} className="size-16 rounded-xl object-cover" />
              <span>
                <span className="block font-display text-2xl">{home.name}</span>
                <span className="text-sm text-[#6D6556]">{home.locality}, {home.city} · {formatINR(home.allInPrice)} all-in · {home.score}% match</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {homes.length === 0 ? <p className="mt-6">This shortlist is empty.</p> : null}
    </main>
  );
}

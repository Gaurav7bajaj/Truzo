"use client";

import { useMemo, useState } from "react";

type Card = {
  projectId: string;
  name: string;
  slug: string;
  locality: string;
  city: string;
  zone: string;
  image: string | null;
  dealTag: string;
  dealType: string;
  price: number;
  priceLabel: string;
  commissionRate: number;
  earningLabel: string;
  bhk: number[];
  inArea: boolean;
  sharePath: string;
};

export function InventoryBoard({ cards, partnerCode }: { cards: Card[]; partnerCode: string }) {
  const [city, setCity] = useState("ALL");
  const [budget, setBudget] = useState("ALL");
  const [bhk, setBhk] = useState("ALL");
  const [dealType, setDealType] = useState("ALL");
  const [commission, setCommission] = useState("ALL");

  const cities = [...new Set(cards.map((card) => card.city))];
  const rows = useMemo(() => {
    return cards.filter((card) => {
      if (city !== "ALL" && card.city !== city && card.locality !== city && card.zone !== city) return false;
      if (budget === "UNDER_1" && card.price > 1_00_00_000) return false;
      if (budget === "1_2" && (card.price < 1_00_00_000 || card.price > 2_00_00_000)) return false;
      if (budget === "ABOVE_2" && card.price < 2_00_00_000) return false;
      if (bhk !== "ALL" && !card.bhk.includes(Number(bhk))) return false;
      if (dealType !== "ALL" && card.dealType !== dealType) return false;
      if (commission === "2" && card.commissionRate < 2) return false;
      return true;
    });
  }, [cards, city, budget, bhk, dealType, commission]);

  function share(card: Card) {
    const url = `${window.location.origin}${card.sharePath}`;
    const text = `${card.name} in ${card.locality} · ${card.priceLabel}. Referred by partner ${partnerCode}. ${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2 text-sm">
        <label>
          City / area
          <select className="ml-2 rounded-xl border border-[#E8E0CC] bg-white px-2 py-1" value={city} onChange={(event) => setCity(event.target.value)}>
            <option value="ALL">All</option>
            {cities.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Budget
          <select className="ml-2 rounded-xl border border-[#E8E0CC] bg-white px-2 py-1" value={budget} onChange={(event) => setBudget(event.target.value)}>
            <option value="ALL">Any</option>
            <option value="UNDER_1">Under ₹1 Cr</option>
            <option value="1_2">₹1–2 Cr</option>
            <option value="ABOVE_2">Above ₹2 Cr</option>
          </select>
        </label>
        <label>
          BHK
          <select className="ml-2 rounded-xl border border-[#E8E0CC] bg-white px-2 py-1" value={bhk} onChange={(event) => setBhk(event.target.value)}>
            <option value="ALL">Any</option>
            <option>2</option>
            <option>3</option>
            <option>4</option>
          </select>
        </label>
        <label>
          Deal type
          <select className="ml-2 rounded-xl border border-[#E8E0CC] bg-white px-2 py-1" value={dealType} onChange={(event) => setDealType(event.target.value)}>
            <option value="ALL">Any</option>
            {[...new Set(cards.map((card) => card.dealType))].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label>
          Commission
          <select className="ml-2 rounded-xl border border-[#E8E0CC] bg-white px-2 py-1" value={commission} onChange={(event) => setCommission(event.target.value)}>
            <option value="ALL">Any</option>
            <option value="2">2% and above</option>
          </select>
        </label>
      </div>
      <div className="partner-cards mt-4 grid gap-4 md:grid-cols-2">
        {rows.slice(0, 12).map((card) => (
          <article key={card.projectId} className="overflow-hidden rounded-[20px] bg-white">
            {card.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={card.image} alt={card.name} className="h-40 w-full object-cover" />
            ) : (
              <div className="h-40 bg-[#F6F3EC]" />
            )}
            <div className="p-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#8A6A12]">
                {card.dealTag}
                {card.inArea ? " · Your lead area" : ""}
              </p>
              <h2 className="mt-1 font-display text-2xl">{card.name}</h2>
              <p className="text-sm text-[#5C564B]">
                {card.locality} · {card.priceLabel}
              </p>
              <p className="mt-2 text-sm font-semibold">
                {card.commissionRate}% · ≈ {card.earningLabel}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="rounded-full bg-[#17140E] px-3 py-2 text-xs font-bold text-white" onClick={() => share(card)}>
                  Share on WhatsApp
                </button>
                <a href={`/api/partner/inventory/${card.projectId}/kit`} className="rounded-full border border-[#E8E0CC] px-3 py-2 text-xs font-bold">
                  Brochure & price
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

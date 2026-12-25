"use client";

import { BarChart3, Building2, IndianRupee, Lightbulb, Map, Receipt } from "lucide-react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Cover } from "@/components/home/cover";
import { CityPills, Panel, Rail, SectionTitle } from "@/components/home/kit";
import { useSectionCity } from "@/components/home/browse";
import { formatINR } from "@/lib/format";
import type { InsightCard } from "@/lib/home-data";

const order = ["HEATMAP", "TREND", "DISTRIBUTION", "REGISTRATIONS"] as const;

export function Insights({ cards }: { cards: InsightCard[] }) {
  const { city, setCity } = useSectionCity();
  const selected = city === "ALL" ? "Gurugram" : city;
  const visible = order
    .map((kind) => cards.find((card) => card.city === selected && card.kind === kind))
    .filter((card): card is InsightCard => Boolean(card));

  return (
    <Panel>
      <SectionTitle
        title="Property price insights in Delhi NCR"
        subtitle="Price reads for the city you are browsing."
      />
      <div className="mt-6">
        <CityPills value={city} onChange={setCity} />
      </div>
      <div className="mt-6">
        <Rail label="price insights" slideClassName="sm:flex-[0_0_340px]">
          {visible.map((card) => (
            <InsightTile key={`${card.city}-${card.kind}`} card={card} />
          ))}
        </Rail>
      </div>
      <Link href="/#insights" className="mt-6 inline-flex text-sm font-semibold text-pine-700">
        Price insights for {selected} →
      </Link>
    </Panel>
  );
}

function InsightTile({ card }: { card: InsightCard }) {
  const tint =
    card.kind === "HEATMAP"
      ? "bg-sage-400/25"
      : card.kind === "TREND"
        ? "bg-pine-700/10"
        : card.kind === "DISTRIBUTION"
          ? "bg-gold-300/40"
          : "bg-terracotta-500/15";

  return (
    <article className="flex h-[480px] flex-col overflow-hidden rounded-3xl border border-sand-100 bg-white">
      <div className={`flex items-center justify-between px-4 py-3 ${tint}`}>
        <h3 className="font-sans text-lg font-bold text-ink-900">{card.title}</h3>
        <span className="grid size-10 place-items-center rounded-full bg-white text-pine-900 shadow-sm" aria-hidden>
          <BarChart3 className="size-4" />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        {card.kind === "HEATMAP" ? <Heatmap card={card} /> : null}
        {card.kind === "TREND" ? <Trend card={card} /> : null}
        {card.kind === "DISTRIBUTION" ? <Distribution card={card} /> : null}
        {card.kind === "REGISTRATIONS" ? <Registrations card={card} /> : null}
        <p className="mt-auto flex gap-2 rounded-2xl bg-sand-100 px-3 py-3 text-sm text-ink-900">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-gold-500" />
          {card.callout}
        </p>
      </div>
    </article>
  );
}

function Heatmap({ card }: { card: Extract<InsightCard, { kind: "HEATMAP" }> }) {
  return (
    <div className="relative mb-3 h-52 overflow-hidden rounded-2xl">
      <Cover src={card.image} alt={`${card.city} price map`} sizes="340px" />
      {card.places.slice(0, 5).map((place) => (
        <span
          key={place.name}
          className="absolute rounded-full bg-pine-900/80 px-2 py-1 text-[10px] font-semibold text-white"
          style={{ top: `${place.top}%`, left: `${place.left}%` }}
        >
          {place.name}
        </span>
      ))}
      <span className="absolute bottom-3 left-3 text-sm font-semibold text-white">Explore now →</span>
    </div>
  );
}

function Trend({ card }: { card: Extract<InsightCard, { kind: "TREND" }> }) {
  return (
    <div className="mb-3 h-52">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={card.points}>
          <CartesianGrid stroke="#EFE8DC" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6B6B66" }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#6B6B66" }} axisLine={false} tickLine={false} width={36} />
          <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}/sq.ft.`, "Average"]} />
          <Line type="monotone" dataKey="psf" stroke="#B8945A" strokeWidth={3} dot={{ r: 4, fill: "#B8945A" }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function Distribution({ card }: { card: Extract<InsightCard, { kind: "DISTRIBUTION" }> }) {
  return (
    <div className="mb-3 h-52">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={card.bars}>
          <CartesianGrid stroke="#EFE8DC" vertical={false} />
          <XAxis dataKey="band" tick={{ fontSize: 10, fill: "#6B6B66" }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(value) => [Number(value).toLocaleString("en-IN"), "Listings"]} />
          <Bar dataKey="count" fill="#1E4A4F" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Registrations({ card }: { card: Extract<InsightCard, { kind: "REGISTRATIONS" }> }) {
  const rows = [
    { icon: Receipt, label: "Sales transactions", value: card.transactions.toLocaleString("en-IN") },
    { icon: IndianRupee, label: "Gross sales value", value: `₹${card.grossCr.toLocaleString("en-IN")} Cr` },
    { icon: Building2, label: "Registered rate", value: `${formatINR(card.rate)}/sq.ft.` },
  ];
  return (
    <div className="mb-3 space-y-3">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center gap-3 rounded-2xl bg-sand-100 px-3 py-3">
          <row.icon className="size-5 text-terracotta-700" />
          <div>
            <p className="text-xs text-ink-500">{row.label}</p>
            <p className="font-display text-2xl text-pine-900">{row.value}</p>
          </div>
        </div>
      ))}
      <p className="flex items-center gap-1 text-[11px] text-ink-500">
        <Map className="size-3" />
        {card.note}
      </p>
    </div>
  );
}

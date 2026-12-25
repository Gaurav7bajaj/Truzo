"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "@/components/assist/assist.module.css";
import { useAssist } from "@/components/assist/provider";
import { formatINR } from "@/lib/format";
import type { AssistBrief, AssistCard, MatchCard } from "@/lib/assist/types";

function countdown(iso: string | null) {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Ended";
  const hours = Math.floor(ms / 3600_000);
  const minutes = Math.floor((ms % 3600_000) / 60_000);
  return hours >= 24 ? `${Math.floor(hours / 24)}d ${hours % 24}h left` : `${hours}h ${minutes}m left`;
}

export function AssistCards({ cards }: { cards: AssistCard[] }) {
  return (
    <div className="grid gap-2">
      {cards.map((card, index) => (
        <Card key={`${card.kind}-${index}`} card={card} />
      ))}
    </div>
  );
}

function Card({ card }: { card: AssistCard }) {
  const assist = useAssist();
  if (card.kind === "brief") return <BriefChips brief={card.brief} />;
  if (card.kind === "chips") {
    return (
      <div className={styles.chips}>
        {card.options.map((option) => (
          <button key={option} type="button" className={styles.chip} onClick={() => void assist.send(option)}>
            {option}
          </button>
        ))}
      </div>
    );
  }
  if (card.kind === "matches") {
    return (
      <div>
        <p className={styles.kicker}>{card.title}</p>
        <div className={`${styles.cards} mt-2`}>
          {card.homes.map((home) => (
            <Match key={home.projectId} home={home} />
          ))}
        </div>
        <button
          type="button"
          className={`${styles.primary} mt-2`}
          disabled={assist.busy}
          onClick={() => void assist.send(`Book visits for these ${card.homes.length} homes this Saturday: ${card.homes.map((home) => home.name).join(", ")}.`)}
        >
          Book visits
        </button>
      </div>
    );
  }
  if (card.kind === "comparison") {
    return (
      <div className={styles.card}>
        <div className="overflow-x-auto">
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Compare</th>
                {card.homes.map((home) => (
                  <th key={home.slug} scope="col">
                    <Link href={`/projects/${home.slug}`}>{home.name}</Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {card.rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {row.values.map((value, index) => (
                    <td key={index} className={row.winner === index ? styles.winner : undefined}>
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.cardBody}>
          <p className="text-sm">{card.take}</p>
          <p className={styles.muted}>{card.footnote}</p>
        </div>
      </div>
    );
  }
  if (card.kind === "emi") {
    return (
      <div className={`${styles.card} ${styles.cardBody}`}>
        <p className={styles.kicker}>EMI estimate</p>
        <p className={`${styles.cardName} mt-1`}>{formatINR(card.emi)} / month</p>
        <p className={styles.muted}>
          All-in {formatINR(card.price)} · {card.downPct}% down · {card.rate}% · {card.years} years
        </p>
        <ul className="mt-2 grid gap-1 text-sm">
          {card.banks.map((bank) => (
            <li key={bank.name}>
              {bank.name}: {bank.rate}% · {formatINR(bank.emi)} / month
            </li>
          ))}
        </ul>
        <p className={`${styles.muted} mt-2`}>{card.note}</p>
      </div>
    );
  }
  if (card.kind === "eligibility") {
    return (
      <div className={`${styles.card} ${styles.cardBody}`}>
        <p className={styles.kicker}>Eligibility estimate</p>
        <p className={`${styles.cardName} mt-1`}>Up to {formatINR(card.maxLoan)}</p>
        <p className={styles.muted}>
          Income {formatINR(card.income)} · existing EMI {formatINR(card.existingEmi)} · age {card.age} · {card.employment}
        </p>
        <p className={`${styles.muted} mt-2`}>{card.note}</p>
      </div>
    );
  }
  if (card.kind === "map") {
    return (
      <div className={styles.card}>
        <div className={styles.cardBody}>
          <p className={styles.kicker}>{card.title}</p>
          <MapCard homes={card.homes} />
        </div>
      </div>
    );
  }
  if (card.kind === "project") {
    return (
      <div className={`${styles.card} ${styles.cardBody}`}>
        <p className={styles.cardName}>{card.home.name}</p>
        <p className={styles.muted}>{card.home.locality}, {card.home.city}</p>
        <dl className="mt-2 grid gap-1 text-sm">
          {card.details.map((item) => (
            <div key={item.label}>
              <dt className="inline font-semibold">{item.label}: </dt>
              <dd className="inline">{item.value}</dd>
            </div>
          ))}
        </dl>
        <Link className="mt-2 inline-block text-sm font-semibold text-[#8A6A12]" href={`/projects/${card.home.slug}`}>
          View project →
        </Link>
      </div>
    );
  }
  if (card.kind === "expert") {
    return (
      <div className={`${styles.card} ${styles.cardBody} flex items-center gap-3`}>
        {card.expert.photoUrl ? <img src={card.expert.photoUrl} alt="" className="size-12 rounded-full object-cover" /> : <span className={styles.avatar}>{card.expert.name.slice(0, 1)}</span>}
        <div>
          <p className="font-semibold">{card.expert.name}</p>
          <p className={styles.muted}>Truzo expert · {card.expert.locality} · {card.expert.rating.toFixed(1)} ★</p>
          <p className="mt-1 text-sm">{card.expert.bio}</p>
        </div>
      </div>
    );
  }
  if (card.kind === "locality") {
    return (
      <div className={`${styles.card} ${styles.cardBody}`}>
        <p className={styles.cardName}>{card.locality}</p>
        <p className="text-sm">{card.avgPsf ? `Avg ₹${card.avgPsf.toLocaleString("en-IN")} / sq ft` : "Average price not on file"} · {card.deals} live deals</p>
        <p className={styles.muted}>{card.trend}</p>
        <p className="mt-1 text-sm">Schools: {card.schools.join(", ") || "Not on file"}</p>
        <p className="text-sm">Metro: {card.metros.join(", ") || "Not on file"}</p>
      </div>
    );
  }
  if (card.kind === "favourite") {
    return (
      <div className={`${styles.card} ${styles.cardBody} flex items-center justify-between gap-3`}>
        <p className="text-sm">{card.saved ? `Saved ${card.name} to Favourites.` : `${card.name} is off your favourites.`}</p>
        {card.saved ? (
          <button type="button" className={styles.ghost} onClick={() => void assist.undoFavourite(card.projectId)}>
            Undo
          </button>
        ) : null}
      </div>
    );
  }
  if (card.kind === "pending") {
    return (
      <div className={styles.pending}>
        <div className="flex items-start gap-3">
          {card.expert?.photoUrl ? <img src={card.expert.photoUrl} alt="" className="size-10 rounded-full object-cover" /> : <span className={styles.avatar}>{card.expert?.name.slice(0, 1) ?? "T"}</span>}
          <div>
            <p className="font-semibold">{card.title}</p>
            <p className="mt-1 text-sm">{card.detail}</p>
          </div>
        </div>
        {card.status === "PENDING" ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={styles.primary} onClick={() => void assist.confirm(card.id, "confirm")}>
              {card.confirmLabel}
            </button>
            <button type="button" className={styles.ghost} onClick={() => void assist.confirm(card.id, "decline")}>
              {card.declineLabel}
            </button>
          </div>
        ) : (
          <p className="mt-2 text-sm font-semibold">{card.result ?? (card.status === "CONFIRMED" ? "Confirmed" : "Not now")}</p>
        )}
      </div>
    );
  }
  if (card.kind === "visit") {
    return (
      <div className={`${styles.card} ${styles.cardBody}`}>
        <p className={styles.kicker}>Site visit booked</p>
        <ul className="mt-2 grid gap-1 text-sm">
          {card.visits.map((visit) => (
            <li key={`${visit.name}-${visit.when}`}>
              {visit.name} · {new Date(visit.when).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {visit.expert}
            </li>
          ))}
        </ul>
        <Link className="mt-2 inline-block text-sm font-semibold text-[#8A6A12]" href="/account/visits">
          See in My Truzo →
        </Link>
      </div>
    );
  }
  if (card.kind === "notice") {
    return (
      <div className={`${styles.card} ${styles.cardBody}`}>
        <p className="text-sm">{card.text}</p>
        {card.href ? (
          <Link className="mt-2 inline-block text-sm font-semibold text-[#8A6A12]" href={card.href}>
            {card.hrefLabel ?? "Open"} →
          </Link>
        ) : null}
      </div>
    );
  }
  return null;
}

function Match({ home }: { home: MatchCard }) {
  const href = home.dealId ? `/projects/${home.slug}?offer=${encodeURIComponent(home.dealId)}` : `/projects/${home.slug}`;
  const left = countdown(home.endsAt);
  return (
    <Link href={href} className={styles.card}>
      <div className={styles.cardMedia}>
        <img src={home.imageUrl} alt={home.imageAlt} />
        <span className={styles.badge}>{home.score}% match</span>
        {home.savings > 0 ? <span className={styles.saveTag}>Save {formatINR(home.savings)}</span> : null}
      </div>
      <div className={styles.cardBody}>
        <p className={styles.cardName}>{home.name}</p>
        <p className={styles.muted}>{home.locality}, {home.city}</p>
        <p className="mt-1 text-sm">
          <span className={styles.price}>{formatINR(home.allInPrice)}</span>
          {home.referencePrice && home.referencePrice > home.allInPrice ? <span className={styles.strike}>{formatINR(home.referencePrice)}</span> : null}
        </p>
        <p className="mt-1 text-xs">{home.reasons[0] ?? home.bhkLabel}</p>
        {left ? <p className={`${styles.urgent} mt-1`}>{left}{home.unitsLeft != null ? ` · ${home.unitsLeft} left` : ""}</p> : null}
      </div>
    </Link>
  );
}

function BriefChips({ brief }: { brief: AssistBrief }) {
  const assist = useAssist();
  const [editing, setEditing] = useState<string | null>(null);
  const chips: { key: keyof AssistBrief; label: string; value: string }[] = [];
  if (brief.bhk?.length) chips.push({ key: "bhk", label: "BHK", value: `${brief.bhk.join("/")} BHK` });
  if (brief.cities?.length) chips.push({ key: "cities", label: "City", value: brief.cities.join(", ") });
  if (brief.localities?.length) chips.push({ key: "localities", label: "Area", value: brief.localities.join(", ") });
  if (brief.budgetMax) chips.push({ key: "budgetMax", label: "Budget", value: `≤ ${formatINR(brief.budgetMax)}` });
  if (brief.downPaymentPct != null) chips.push({ key: "downPaymentPct", label: "Down", value: `${brief.downPaymentPct}% down` });
  if (brief.mustHaves?.length) chips.push({ key: "mustHaves", label: "Must-haves", value: brief.mustHaves.join(", ") });
  if (brief.purpose) chips.push({ key: "purpose", label: "Purpose", value: brief.purpose });
  if (!chips.length) return null;
  return (
    <div className={styles.chips} aria-label="Your brief">
      {chips.map((chip) =>
        editing === chip.key ? (
          <form
            key={chip.key}
            className="flex gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              const raw = String(form.get("value") ?? "");
              const next: AssistBrief = { ...brief };
              if (chip.key === "bhk") next.bhk = raw.split(/[,\s/]+/).map(Number).filter(Boolean);
              if (chip.key === "cities") next.cities = raw.split(",").map((item) => item.trim()).filter(Boolean);
              if (chip.key === "localities") next.localities = raw.split(",").map((item) => item.trim()).filter(Boolean);
              if (chip.key === "budgetMax") next.budgetMax = Number(raw) || undefined;
              if (chip.key === "downPaymentPct") next.downPaymentPct = Number(raw) || undefined;
              if (chip.key === "mustHaves") next.mustHaves = raw.split(",").map((item) => item.trim()).filter(Boolean);
              if (chip.key === "purpose") next.purpose = raw === "investment" ? "investment" : "self-use";
              void assist.updateBrief(next);
              setEditing(null);
            }}
          >
            <input
              name="value"
              aria-label={`Edit ${chip.label}`}
              defaultValue={chip.key === "budgetMax" ? String(brief.budgetMax ?? "") : chip.key === "bhk" ? (brief.bhk ?? []).join(", ") : chip.key === "downPaymentPct" ? String(brief.downPaymentPct ?? "") : chip.value}
              className="h-8 w-36 rounded-full border border-[#C9A227] px-3 text-xs"
              autoFocus
            />
            <button type="submit" className={styles.goldChip}>Save</button>
          </form>
        ) : (
          <button key={chip.key} type="button" className={styles.goldChip} onClick={() => setEditing(chip.key)}>
            {chip.value}
          </button>
        ),
      )}
    </div>
  );
}

function MapCard({ homes }: { homes: MatchCard[] }) {
  const lats = homes.map((home) => home.lat);
  const lngs = homes.map((home) => home.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  return (
    <svg viewBox="0 0 280 120" className="mt-2 w-full rounded-xl bg-[#F6F3EC]" role="img" aria-label="Map of shortlisted homes">
      <rect x="0" y="0" width="280" height="120" fill="#F6F3EC" />
      {homes.map((home) => {
        const x = 20 + ((home.lng - minLng) / Math.max(0.01, maxLng - minLng)) * 240;
        const y = 20 + (1 - (home.lat - minLat) / Math.max(0.01, maxLat - minLat)) * 80;
        return (
          <g key={home.projectId}>
            <circle cx={x} cy={y} r="7" fill="#17140E" />
            <text x={x + 10} y={y + 4} fontSize="10" fill="#17140E">{home.name}</text>
          </g>
        );
      })}
    </svg>
  );
}

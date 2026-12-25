"use client";

import { createContext, useContext, type ReactNode } from "react";
import { CompactDeal } from "@/components/blog/deal-bits";
import { railKey, type DealFilter } from "@/lib/blog-filter";
import type { BlogDeal } from "@/lib/blog-deals";
import styles from "@/components/blog/blog.module.css";

export type RailDeals = Record<string, BlogDeal[]>;

const RailContext = createContext<RailDeals>({});


export function RailProvider({ deals, children }: { deals: RailDeals; children: ReactNode }) {
  return <RailContext.Provider value={deals}>{children}</RailContext.Provider>;
}

export function Callout({ type = "tip", children }: { type?: "tip" | "warning"; children: ReactNode }) {
  const warning = type === "warning";
  return (
    <aside className={warning ? styles.calloutWarning : styles.calloutTip}>
      <p>{warning ? "Watch out" : "Truzo tip"}</p>
      <div>{children}</div>
    </aside>
  );
}

export function DealRail({ filter }: { filter: DealFilter }) {
  const deals = useContext(RailContext)[railKey(filter)] ?? [];
  return (
    <div className={styles.rail}>
      <p className={styles.railTitle}>Live deals on this topic</p>
      {deals.length ? (
        <div className={styles.railTrack}>
          {deals.map((deal) => (
            <CompactDeal key={deal.id} deal={deal} />
          ))}
        </div>
      ) : (
        <p className={styles.railEmpty}>No live deals match this topic right now.</p>
      )}
    </div>
  );
}

const stampRates: Record<string, { place: string; rows: [string, string][] }> = {
  UP: {
    place: "Uttar Pradesh (Noida)",
    rows: [
      ["Stamp duty, worked example", "7% of the higher of agreement value and circle-rate value"],
      ["Women buyers, worked example", "A concession may apply; confirm the current rate"],
      ["Registration, worked example", "1% of the value used for duty"],
    ],
  },
  DL: {
    place: "Delhi",
    rows: [
      ["Stamp duty, worked example", "6% of the higher of agreement value and circle-rate value"],
      ["Women buyers, worked example", "A lower rate may apply; confirm the current rate"],
      ["Registration, worked example", "1% of the value used for duty"],
    ],
  },
  HR: {
    place: "Haryana (Gurugram)",
    rows: [
      ["Stamp duty, worked example", "7% of the higher of agreement value and circle-rate value"],
      ["Women buyers, worked example", "A concession may apply; confirm the current rate"],
      ["Registration, worked example", "Charged as the state schedule states"],
    ],
  },
};

export function StampDutyTable({ state = "UP" }: { state?: string }) {
  const key = state.toUpperCase();
  const table = stampRates[key] ?? stampRates.UP;
  return (
    <div className={styles.tableWrap}>
      <table>
        <caption>Stamp duty and registration · {table.place}</caption>
        <thead>
          <tr>
            <th scope="col">Charge</th>
            <th scope="col">Illustrative rate</th>
          </tr>
        </thead>
        <tbody>
          {table.rows.map(([item, rate]) => (
            <tr key={item}>
              <td>{item}</td>
              <td>{rate}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.tableNote}>Worked example only. Confirm the current rate with the sub-registrar before you register.</p>
    </div>
  );
}

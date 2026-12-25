"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatINR } from "@/lib/format";

type Earnings = {
  earned: number;
  paidMonth: number;
  due: number;
  target: number;
  rows: Array<{
    id: string;
    clientName: string;
    projectName: string;
    saleValue: number;
    ratePercent: number;
    amount: number;
    status: string;
    paidAt: string | null;
    utr: string | null;
  }>;
};

export function EarningsBoard({ data }: { data: Earnings }) {
  const router = useRouter();
  const [target, setTarget] = useState(String(Math.round(data.target / 100000)));

  async function saveTarget() {
    await fetch("/api/partner/earnings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthlyTargetLakh: Number(target) }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-[20px] bg-[#17140E] p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#E5C766]">Earned this year</p>
          <p className="mt-3 font-display text-4xl">{formatINR(data.earned)}</p>
        </article>
        <article className="rounded-[20px] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8A6A12]">Paid this month</p>
          <p className="mt-3 font-display text-4xl">{formatINR(data.paidMonth)}</p>
        </article>
        <article className="rounded-[20px] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8A6A12]">Due after ATS</p>
          <p className="mt-3 font-display text-4xl">{formatINR(data.due)}</p>
        </article>
      </section>
      <section className="rounded-[20px] bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-2xl">Commission statement</h2>
          <a href="/api/partner/earnings?format=csv" className="text-sm font-bold text-[#8A6A12]">
            Download CSV
          </a>
        </div>
        <label className="mt-3 block text-sm">
          Monthly target (₹ lakh)
          <input className="ml-2 rounded-xl border border-[#E8E0CC] px-2 py-1" value={target} onChange={(event) => setTarget(event.target.value)} />
          <button type="button" className="ml-2 rounded-full bg-[#17140E] px-3 py-1 text-xs font-bold text-white" onClick={() => void saveTarget()}>
            Save target
          </button>
        </label>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-[720px] w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-[0.12em] text-[#8A6A12]">
                <th className="py-2">Client</th>
                <th>Project</th>
                <th>Sale value</th>
                <th>Rate</th>
                <th>Commission</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.id} className="border-t border-[#EDE7DA]">
                  <td className="py-3">{row.clientName}</td>
                  <td>{row.projectName}</td>
                  <td>{formatINR(row.saleValue)}</td>
                  <td>{row.ratePercent}%</td>
                  <td>{formatINR(row.amount)}</td>
                  <td>
                    {row.status === "PAID"
                      ? `Paid ${row.paidAt ? new Date(row.paidAt).toLocaleDateString("en-IN") : ""} · ${row.utr ?? ""}`
                      : row.status === "DUE_AFTER_ATS"
                        ? "Due after ATS"
                        : "Expected"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

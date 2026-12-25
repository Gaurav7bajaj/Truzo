"use client";

import { useEffect, useState } from "react";

type Detail = {
  id: string;
  clientName: string;
  maskedPhone: string;
  projectName: string;
  temperature: string;
  stage: string;
  nextStep: string;
  notes: string | null;
  reminderAt: string | null;
  callHref: string;
  whatsappHref: string;
  documents: Record<string, string>;
  timeline: Array<{ id: string; label: string; at: string }>;
};

const STAGES = ["NEW", "CONTACTED", "VISIT_SCHEDULED", "VISIT_DONE", "NEGOTIATION", "TOKEN", "LOAN", "BOOKED", "LOST"];

export function LeadDrawer({ leadId, onClose }: { leadId: string; onClose: () => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [notes, setNotes] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/partner/leads/${leadId}`)
      .then((response) => response.json())
      .then((payload: Detail) => {
        setDetail(payload);
        setNotes(payload.notes ?? "");
      })
      .catch(() => setMessage("Could not open this lead."));
  }, [leadId]);

  async function patch(body: Record<string, string>) {
    const response = await fetch(`/api/partner/leads/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = await response.json();
    if (payload.lead) setDetail(payload.lead);
    setMessage(payload.message ?? null);
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/30" role="dialog" aria-modal="true" aria-label="Lead details">
      <button type="button" className="flex-1" aria-label="Close lead" onClick={onClose} />
      <aside className="h-full w-full max-w-md overflow-y-auto bg-[#FBFAF7] p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-3xl">{detail?.clientName ?? "Lead"}</h2>
            <p className="text-sm text-[#5C564B]">{detail?.maskedPhone}</p>
          </div>
          <button type="button" onClick={onClose} className="text-sm font-bold">
            Close
          </button>
        </div>
        {detail ? (
          <div className="mt-4 space-y-4 text-sm">
            <p>{detail.projectName} · {detail.temperature} · {detail.stage}</p>
            <div className="flex gap-2">
              <a href={detail.callHref} className="rounded-full bg-[#17140E] px-3 py-2 text-xs font-bold text-white">
                Masked call
              </a>
              <a href={detail.whatsappHref} className="rounded-full border border-[#E8E0CC] px-3 py-2 text-xs font-bold">
                WhatsApp relay
              </a>
            </div>
            <section>
              <h3 className="font-bold">Timeline</h3>
              <ol className="mt-2 space-y-2">
                {detail.timeline.map((item) => (
                  <li key={item.id}>
                    {item.label} · {new Date(item.at).toLocaleString("en-IN")}
                  </li>
                ))}
              </ol>
            </section>
            <label className="block">
              Notes
              <textarea className="mt-1 w-full rounded-xl border border-[#E8E0CC] p-2" value={notes} onChange={(event) => setNotes(event.target.value)} />
            </label>
            <button type="button" className="rounded-full bg-[#17140E] px-3 py-2 text-xs font-bold text-white" onClick={() => patch({ notes })}>
              Save note
            </button>
            <label className="block">
              Stage
              <select className="mt-1 w-full rounded-xl border border-[#E8E0CC] p-2" defaultValue={detail.stage} onChange={(event) => patch({ stage: event.target.value, lostReason: reason })}>
                {STAGES.map((stage) => (
                  <option key={stage}>{stage}</option>
                ))}
              </select>
            </label>
            <label className="block">
              Temperature override reason
              <input className="mt-1 w-full rounded-xl border border-[#E8E0CC] p-2" value={reason} onChange={(event) => setReason(event.target.value)} />
            </label>
            <div className="flex gap-2">
              {(["HOT", "WARM", "COLD"] as const).map((temperature) => (
                <button key={temperature} type="button" className="rounded-full border border-[#E8E0CC] px-3 py-1 text-xs font-bold" onClick={() => patch({ temperature, temperatureReason: reason || "Broker override" })}>
                  {temperature}
                </button>
              ))}
            </div>
            <button type="button" className="rounded-full border border-[#E8E0CC] px-3 py-2 text-xs font-bold" onClick={() => patch({ action: "checklist" })}>
              Send document checklist
            </button>
            <button type="button" className="ml-2 rounded-full border border-[#E8E0CC] px-3 py-2 text-xs font-bold" onClick={() => patch({ action: "share" })}>
              Share a home
            </button>
            {message ? <p className="text-[#2F6B3A]">{message}</p> : null}
          </div>
        ) : (
          <p className="mt-6 text-sm">Loading lead…</p>
        )}
      </aside>
    </div>
  );
}

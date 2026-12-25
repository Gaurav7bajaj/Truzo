"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Visit = {
  id: string;
  leadId: string;
  client: string;
  project: string;
  address: string;
  lat: number;
  lng: number;
  slotStart: string;
  mode: string;
  pickup: boolean;
  status: string;
  callHref: string;
};

const STATUS: Record<string, string> = {
  CONFIRMED: "Confirmed",
  REQUESTED: "Awaiting client",
  RESCHEDULED: "Reschedule asked",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function VisitsBoard({
  visits,
  leads,
}: {
  visits: Visit[];
  leads: Array<{ id: string; name: string; project: string }>;
}) {
  const router = useRouter();
  const [view, setView] = useState<"week" | "month">("week");
  const [open, setOpen] = useState(false);
  const [feedbackId, setFeedbackId] = useState<string | null>(null);
  const [interest, setInterest] = useState("Warm");
  const [objections, setObjections] = useState("");
  const [nextStep, setNextStep] = useState("");
  const [leadId, setLeadId] = useState(leads[0]?.id ?? "");
  const [slot, setSlot] = useState("");
  const [mode, setMode] = useState("IN_PERSON");
  const [pickup, setPickup] = useState(false);

  const visible = useMemo(() => {
    const now = new Date();
    const end = new Date(now);
    end.setDate(end.getDate() + (view === "week" ? 7 : 31));
    return visits.filter((visit) => {
      const when = new Date(visit.slotStart);
      return when >= new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1) && when <= end;
    });
  }, [visits, view]);

  async function schedule() {
    await fetch("/api/partner/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, slotStart: slot, mode, pickup }),
    });
    setOpen(false);
    router.refresh();
  }

  async function saveFeedback() {
    if (!feedbackId) return;
    await fetch(`/api/partner/visits/${feedbackId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interest, objections, nextStep }),
    });
    setFeedbackId(null);
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={`rounded-full px-3 py-1 text-sm font-bold ${view === "week" ? "bg-[#17140E] text-white" : "bg-white"}`} onClick={() => setView("week")}>
          Week
        </button>
        <button type="button" className={`rounded-full px-3 py-1 text-sm font-bold ${view === "month" ? "bg-[#17140E] text-white" : "bg-white"}`} onClick={() => setView("month")}>
          Month
        </button>
        <button type="button" className="ml-auto rounded-full bg-[#17140E] px-4 py-2 text-sm font-bold text-white" onClick={() => setOpen(true)}>
          + Schedule a visit
        </button>
      </div>
      <p className="mt-3 text-sm text-[#5C564B]">Reminders go out 24 hours and 2 hours before each visit, in the app and by SMS or WhatsApp.</p>
      <ul className="mt-4 space-y-3">
        {visible.map((visit) => {
          const when = new Date(visit.slotStart);
          return (
            <li key={visit.id} className="flex flex-wrap items-center gap-4 rounded-[20px] bg-white p-4">
              <div className="grid size-14 place-items-center rounded-2xl bg-[#F6F3EC] text-center">
                <span className="text-xs font-bold uppercase text-[#8A6A12]">{when.toLocaleString("en-IN", { month: "short" })}</span>
                <span className="font-display text-2xl leading-none">{when.getDate()}</span>
              </div>
              <div className="min-w-[180px] flex-1">
                <p className="font-semibold">
                  {when.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} · {visit.client}
                </p>
                <p className="text-sm text-[#5C564B]">
                  {visit.project} · {visit.mode === "VIDEO" ? "Video" : "In person"}
                  {visit.pickup ? " · Pick-up" : ""}
                </p>
                <p className="text-xs font-bold text-[#8A6A12]">{STATUS[visit.status] ?? visit.status}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href={visit.callHref} className="rounded-full border border-[#E8E0CC] px-3 py-1 text-xs font-bold">
                  Call
                </a>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${visit.lat},${visit.lng}`}
                  className="rounded-full border border-[#E8E0CC] px-3 py-1 text-xs font-bold"
                  target="_blank"
                  rel="noreferrer"
                >
                  Directions
                </a>
                <button type="button" className="rounded-full bg-[#17140E] px-3 py-1 text-xs font-bold text-white" onClick={() => setFeedbackId(visit.id)}>
                  Log feedback
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      {open ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-4" role="dialog" aria-label="Schedule a visit">
          <form
            className="w-full max-w-md space-y-3 rounded-[20px] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              void schedule();
            }}
          >
            <h2 className="font-display text-2xl">Schedule a visit</h2>
            <label className="block text-sm">
              Lead
              <select className="mt-1 w-full rounded-xl border border-[#E8E0CC] p-2" value={leadId} onChange={(event) => setLeadId(event.target.value)}>
                {leads.map((lead) => (
                  <option key={lead.id} value={lead.id}>
                    {lead.name} · {lead.project}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              Slot
              <input required type="datetime-local" className="mt-1 w-full rounded-xl border border-[#E8E0CC] p-2" value={slot} onChange={(event) => setSlot(event.target.value)} />
            </label>
            <label className="block text-sm">
              Mode
              <select className="mt-1 w-full rounded-xl border border-[#E8E0CC] p-2" value={mode} onChange={(event) => setMode(event.target.value)}>
                <option value="IN_PERSON">In person</option>
                <option value="VIDEO">Video</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={pickup} onChange={(event) => setPickup(event.target.checked)} />
              Arrange pick-up
            </label>
            <div className="flex gap-2">
              <button type="submit" className="rounded-full bg-[#17140E] px-4 py-2 text-sm font-bold text-white">
                Save visit
              </button>
              <button type="button" className="rounded-full border border-[#E8E0CC] px-4 py-2 text-sm" onClick={() => setOpen(false)}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {feedbackId ? (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/30 p-4" role="dialog" aria-label="Visit feedback">
          <form
            className="w-full max-w-md space-y-3 rounded-[20px] bg-white p-5"
            onSubmit={(event) => {
              event.preventDefault();
              void saveFeedback();
            }}
          >
            <h2 className="font-display text-2xl">Log feedback</h2>
            <label className="block text-sm">
              Interest level
              <select className="mt-1 w-full rounded-xl border border-[#E8E0CC] p-2" value={interest} onChange={(event) => setInterest(event.target.value)}>
                <option>Hot</option>
                <option>Warm</option>
                <option>Cold</option>
              </select>
            </label>
            <label className="block text-sm">
              Objections
              <textarea className="mt-1 w-full rounded-xl border border-[#E8E0CC] p-2" value={objections} onChange={(event) => setObjections(event.target.value)} />
            </label>
            <label className="block text-sm">
              Next step
              <input className="mt-1 w-full rounded-xl border border-[#E8E0CC] p-2" value={nextStep} onChange={(event) => setNextStep(event.target.value)} />
            </label>
            <button type="submit" className="rounded-full bg-[#17140E] px-4 py-2 text-sm font-bold text-white">
              Save feedback
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

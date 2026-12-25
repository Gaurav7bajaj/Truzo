"use client";

import { Mail, MessageCircle, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { DESK_WHATSAPP } from "@/lib/contact";
import { saveEnquiry } from "@/lib/enquiry-action";

const budgets = ["Under ₹50 L", "₹50 L–1 Cr", "₹1–3 Cr", "₹3 Cr+"];
const times = ["Morning", "Afternoon", "Evening"];

export function EnquireChrome({ localities }: { localities: string[] }) {
  const [open, setOpen] = useState(false);
  const [prefill, setPrefill] = useState<{ locality?: string; projectSlug?: string }>({});
  const pathname = usePathname();

  useEffect(() => {
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ locality?: string; projectSlug?: string }>).detail;
      setPrefill(detail ?? {});
      setOpen(true);
    };
    window.addEventListener("open-enquiry", onOpen);
    return () => window.removeEventListener("open-enquiry", onOpen);
  }, []);

  const onProject = pathname.startsWith("/projects/");

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`fixed bottom-8 z-40 hidden items-center gap-3 rounded-full bg-gold-soft px-[30px] py-[18px] text-[13px] font-bold uppercase tracking-[0.18em] text-night shadow-card md:inline-flex ${onProject ? "left-8" : "right-8"}`}
      >
        <Mail className="size-4" strokeWidth={1.7} />
        Enquire now
      </button>
      <div className="hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-gold-soft text-[13px] font-bold uppercase tracking-[0.18em] text-night"
        >
          <Mail className="size-4" strokeWidth={1.7} />
          Enquire now
        </button>
        <a
          href={DESK_WHATSAPP}
          aria-label="WhatsApp"
          className="grid size-12 place-items-center rounded-full bg-night text-white"
        >
          <MessageCircle className="size-5" strokeWidth={1.7} />
        </a>
      </div>
      {open ? <EnquiryDrawer localities={localities} prefill={prefill} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function EnquiryDrawer({
  localities,
  prefill,
  onClose,
}: {
  localities: string[];
  prefill: { locality?: string; projectSlug?: string };
  onClose: () => void;
}) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[80] bg-[rgba(23,20,14,.45)]" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="enquiry-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-card p-6 shadow-lift md:p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <h2 id="enquiry-title" className="font-display text-4xl font-medium text-ink">
            Talk to an expert
          </h2>
          <button type="button" aria-label="Close enquiry" onClick={onClose} className="grid size-11 place-items-center rounded-full hover:bg-page">
            <X className="size-5" />
          </button>
        </div>
        {status === "saved" ? (
          <p className="mt-8 text-[17px] leading-7 text-muted">Thank you. An expert will call at the time you chose.</p>
        ) : (
          <form
            className="mt-6 flex flex-1 flex-col gap-4"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = new FormData(event.currentTarget);
              setStatus("saving");
              try {
                const result = await saveEnquiry({
                  name: String(form.get("name") ?? ""),
                  phone: String(form.get("phone") ?? ""),
                  budget: String(form.get("budget") ?? ""),
                  locality: String(form.get("locality") ?? ""),
                  preferredTime: String(form.get("preferredTime") ?? ""),
                  projectSlug: prefill.projectSlug,
                });
                if (!result.ok) {
                  setStatus("error");
                  setError(result.error);
                  return;
                }
                setStatus("saved");
              } catch {
                setStatus("error");
                setError("Could not save this enquiry. Try again.");
              }
            }}
          >
            <Field label="Name" name="name" />
            <Field label="Phone" name="phone" type="tel" />
            <label className="text-sm font-semibold text-ink-soft">
              Budget
              <select name="budget" required className="mt-2 h-12 w-full rounded-2xl border border-hairline bg-page px-4 font-normal text-ink">
                {budgets.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-ink-soft">
              Preferred locality
              <select name="locality" required defaultValue={prefill.locality ?? localities[0]} className="mt-2 h-12 w-full rounded-2xl border border-hairline bg-page px-4 font-normal text-ink">
                {localities.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-ink-soft">
              Preferred time
              <select name="preferredTime" required className="mt-2 h-12 w-full rounded-2xl border border-hairline bg-page px-4 font-normal text-ink">
                {times.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            {status === "error" ? <p className="text-sm text-ink">{error}</p> : null}
            <button
              type="submit"
              disabled={status === "saving"}
              className="mt-auto h-12 rounded-full bg-gold text-[13px] font-bold uppercase tracking-[0.16em] text-night"
            >
              {status === "saving" ? "Sending" : "Send enquiry"}
            </button>
          </form>
        )}
      </aside>
    </div>
  );
}

function Field({ label, name, type = "text" }: { label: string; name: string; type?: string }) {
  return (
    <label className="text-sm font-semibold text-ink-soft">
      {label}
      <input
        name={name}
        type={type}
        required
        className="mt-2 h-12 w-full rounded-2xl border border-hairline bg-page px-4 font-normal text-ink"
      />
    </label>
  );
}

export function openEnquiry(detail?: { locality?: string; projectSlug?: string }) {
  window.dispatchEvent(new CustomEvent("open-enquiry", { detail }));
}

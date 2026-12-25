"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const KINDS = [
  { kind: "PAN", label: "PAN" },
  { kind: "AADHAAR_FRONT", label: "Aadhaar front" },
  { kind: "AADHAAR_BACK", label: "Aadhaar back" },
  { kind: "RERA", label: "RERA agent certificate" },
  { kind: "CHEQUE", label: "Cancelled cheque" },
] as const;

export function ProfileBoard({
  profile,
  docs,
}: {
  profile: {
    name: string;
    phone: string;
    email: string;
    agency: string;
    officeAddress: string;
    experienceYears: number;
    languages: string;
    reraAgentNo: string;
    reraState: string;
    panMasked: string;
    aadhaarMasked: string;
    bank: string;
  };
  docs: Array<{ id: string; kind: string; status: string; rejectReason: string | null }>;
}) {
  const router = useRouter();
  const [form, setForm] = useState(profile);
  const [pan, setPan] = useState("");
  const [aadhaarLast4, setAadhaarLast4] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    await fetch("/api/partner/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setMessage("Profile saved.");
    router.refresh();
  }

  async function upload(kind: string, file: File | null) {
    if (!file) return;
    const body = new FormData();
    body.set("kind", kind);
    body.set("file", file);
    if (kind === "PAN") body.set("pan", pan);
    if (kind.startsWith("AADHAAR")) body.set("aadhaarLast4", aadhaarLast4);
    const response = await fetch("/api/partner/kyc", { method: "POST", body });
    const payload = await response.json();
    setMessage(payload.error ?? "Document uploaded for review.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[20px] bg-white p-5">
        <h2 className="font-display text-2xl">Basic details</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(
            [
              ["name", "Name"],
              ["email", "Email"],
              ["agency", "Agency"],
              ["officeAddress", "Office address"],
              ["languages", "Languages"],
              ["reraAgentNo", "RERA agent number"],
              ["reraState", "RERA state"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="text-sm">
              {label}
              <input
                className="mt-1 w-full rounded-xl border border-[#E8E0CC] px-3 py-2"
                value={form[key]}
                onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
              />
            </label>
          ))}
          <label className="text-sm">
            Experience (years)
            <input
              type="number"
              className="mt-1 w-full rounded-xl border border-[#E8E0CC] px-3 py-2"
              value={form.experienceYears}
              onChange={(event) => setForm((current) => ({ ...current, experienceYears: Number(event.target.value) }))}
            />
          </label>
          <p className="text-sm">
            Verified mobile
            <span className="mt-1 block font-semibold">{profile.phone}</span>
          </p>
          <p className="text-sm">
            Payout bank
            <span className="mt-1 block font-semibold">{profile.bank}</span>
          </p>
        </div>
        <button type="button" className="mt-4 rounded-full bg-[#17140E] px-4 py-2 text-sm font-bold text-white" onClick={() => void save()}>
          Save details
        </button>
      </section>

      <section className="rounded-[20px] bg-white p-5">
        <h2 className="font-display text-2xl">Verification (KYC)</h2>
        <p className="mt-2 text-sm text-[#5C564B]">Your documents are encrypted and only seen by Truzo’s verification team.</p>
        <p className="mt-1 text-sm">PAN {profile.panMasked || "not added"} · Aadhaar {profile.aadhaarMasked || "XXXX XXXX ····"}</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm">
            PAN number
            <input className="mt-1 w-full rounded-xl border border-[#E8E0CC] px-3 py-2" value={pan} onChange={(event) => setPan(event.target.value.toUpperCase())} placeholder="AAAAA9999A" />
          </label>
          <label className="text-sm">
            Aadhaar last 4 digits
            <input className="mt-1 w-full rounded-xl border border-[#E8E0CC] px-3 py-2" value={aadhaarLast4} onChange={(event) => setAadhaarLast4(event.target.value.replace(/\D/g, "").slice(0, 4))} />
          </label>
        </div>
        <ul className="mt-4 space-y-3">
          {KINDS.map((item) => {
            const doc = docs.find((row) => row.kind === item.kind);
            return (
              <li key={item.kind} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FBFAF7] p-3 text-sm">
                <div>
                  <p className="font-semibold">{item.label}</p>
                  <p className="text-[#5C564B]">
                    {doc?.status === "VERIFIED" ? "Verified" : doc?.status === "IN_REVIEW" ? "In review" : doc?.status === "REJECTED" ? `Rejected${doc.rejectReason ? ` — ${doc.rejectReason}` : ""}` : "Not uploaded"}
                  </p>
                </div>
                <div className="flex gap-2">
                  {doc ? (
                    <a href={`/api/partner/kyc/${doc.id}`} className="rounded-full border border-[#E8E0CC] px-3 py-1 text-xs font-bold">
                      View
                    </a>
                  ) : null}
                  <label className="rounded-full bg-[#17140E] px-3 py-1 text-xs font-bold text-white">
                    {doc ? "Replace" : "Upload"}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      className="sr-only"
                      onChange={(event) => void upload(item.kind, event.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
              </li>
            );
          })}
        </ul>
        {message ? <p className="mt-3 text-sm text-[#2F6B3A]">{message}</p> : null}
      </section>
    </div>
  );
}

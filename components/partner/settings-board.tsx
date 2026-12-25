"use client";

import { signOut } from "next-auth/react";
import { useState } from "react";

export function SettingsBoard({
  initial,
}: {
  initial: {
    push: boolean;
    sms: boolean;
    whatsapp: boolean;
    quietStart: string;
    quietEnd: string;
    workStart: string;
    workEnd: string;
    language: string;
  };
}) {
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    await fetch("/api/partner/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setMessage("Settings saved.");
  }

  async function signOutAll() {
    await fetch("/api/partner/settings", { method: "POST" });
    await signOut({ callbackUrl: "/partner/login" });
  }

  return (
    <div className="max-w-xl space-y-4 rounded-[20px] bg-white p-5">
      <h2 className="font-display text-2xl">Notifications</h2>
      {(["push", "sms", "whatsapp"] as const).map((key) => (
        <label key={key} className="flex items-center gap-2 text-sm capitalize">
          <input type="checkbox" checked={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.checked }))} />
          New leads by {key}
        </label>
      ))}
      <label className="block text-sm">
        Quiet hours start
        <input type="time" className="ml-2 rounded-xl border border-[#E8E0CC] px-2 py-1" value={form.quietStart} onChange={(event) => setForm((current) => ({ ...current, quietStart: event.target.value }))} />
      </label>
      <label className="block text-sm">
        Quiet hours end
        <input type="time" className="ml-2 rounded-xl border border-[#E8E0CC] px-2 py-1" value={form.quietEnd} onChange={(event) => setForm((current) => ({ ...current, quietEnd: event.target.value }))} />
      </label>
      <h2 className="font-display text-2xl">Working hours</h2>
      <p className="text-sm text-[#5C564B]">Leads that arrive outside these hours wait until you are working.</p>
      <label className="block text-sm">
        Start
        <input type="time" className="ml-2 rounded-xl border border-[#E8E0CC] px-2 py-1" value={form.workStart} onChange={(event) => setForm((current) => ({ ...current, workStart: event.target.value }))} />
      </label>
      <label className="block text-sm">
        End
        <input type="time" className="ml-2 rounded-xl border border-[#E8E0CC] px-2 py-1" value={form.workEnd} onChange={(event) => setForm((current) => ({ ...current, workEnd: event.target.value }))} />
      </label>
      <label className="block text-sm">
        Language
        <select className="ml-2 rounded-xl border border-[#E8E0CC] px-2 py-1" value={form.language} onChange={(event) => setForm((current) => ({ ...current, language: event.target.value }))}>
          <option value="en">English</option>
          <option value="hi">Hindi</option>
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rounded-full bg-[#17140E] px-4 py-2 text-sm font-bold text-white" onClick={() => void save()}>
          Save settings
        </button>
        <button type="button" className="rounded-full border border-[#E8E0CC] px-4 py-2 text-sm font-bold" onClick={() => void signOutAll()}>
          Sign out of all devices
        </button>
      </div>
      {message ? <p className="text-sm text-[#2F6B3A]">{message}</p> : null}
    </div>
  );
}

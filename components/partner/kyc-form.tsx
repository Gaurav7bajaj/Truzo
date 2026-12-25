"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { savePartnerKyc } from "@/lib/partner-actions";

export function KycForm({
  initial,
}: {
  initial: { pan: string; aadhaarMasked: string; reraAgentNo: string };
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setError(null);
    const result = await savePartnerKyc({
      pan: String(formData.get("pan") ?? ""),
      aadhaar: String(formData.get("aadhaar") ?? ""),
      reraAgentNo: String(formData.get("rera") ?? ""),
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.push("/partner/dashboard");
    router.refresh();
  }

  return (
    <form action={onSubmit} className="mt-6 grid gap-4">
      <label className="grid gap-2 text-sm font-semibold">
        PAN
        <input name="pan" defaultValue={initial.pan} required maxLength={10} className="h-12 rounded-xl border border-[#E8E0CC] bg-white px-3 font-normal uppercase" />
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        Aadhaar (last 4 digits)
        <input name="aadhaar" defaultValue={initial.aadhaarMasked.replace(/\D/g, "").slice(-4)} required inputMode="numeric" maxLength={4} className="h-12 rounded-xl border border-[#E8E0CC] bg-white px-3 font-normal" />
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        RERA number
        <input name="rera" defaultValue={initial.reraAgentNo === "PENDING" ? "" : initial.reraAgentNo} required className="h-12 rounded-xl border border-[#E8E0CC] bg-white px-3 font-normal" />
      </label>
      {error ? (
        <p role="alert" className="text-sm font-medium text-[#9A3F1E]">
          {error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="h-12 rounded-full bg-[#17140E] text-sm font-semibold text-white disabled:bg-[#E8E0CC] disabled:text-[#3A352C]">
        {pending ? "Saving…" : "Save and open dashboard"}
      </button>
    </form>
  );
}

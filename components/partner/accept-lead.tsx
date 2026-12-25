"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function AcceptLeadButtons({ leadId, assignedAt }: { leadId: string; assignedAt: string }) {
  const router = useRouter();
  const [left, setLeft] = useState(() => Math.max(0, 10 * 60 - Math.floor((Date.now() - new Date(assignedAt).getTime()) / 1000)));

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLeft(Math.max(0, 10 * 60 - Math.floor((Date.now() - new Date(assignedAt).getTime()) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [assignedAt]);

  async function act(action: "accept" | "decline") {
    await fetch(`/api/partner/leads/${leadId}/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    router.refresh();
  }

  const minutes = Math.floor(left / 60);
  const seconds = String(left % 60).padStart(2, "0");

  return (
    <div className="mt-2">
      <p className="text-xs text-[#9A3F1E]" aria-live="polite">
        Accept within {minutes}:{seconds}
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" className="rounded-full bg-[#17140E] px-3 py-1 text-xs font-bold text-white" onClick={() => act("accept")}>
          Accept
        </button>
        <button type="button" className="rounded-full border border-[#E8E0CC] px-3 py-1 text-xs font-bold" onClick={() => act("decline")}>
          Decline
        </button>
      </div>
    </div>
  );
}

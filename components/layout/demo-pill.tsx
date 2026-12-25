"use client";

import { useEffect, useState } from "react";

export function DemoPill() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") return;
    if (sessionStorage.getItem("truzo-demo-pill") === "hidden") return;
    // Session storage is client-only. Showing the pill after mount avoids a hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read sessionStorage once, after mount
    setVisible(true);
  }, []);

  if (!visible) return null;

  return (
    <p className="inline-flex items-center gap-3 rounded-full border border-[#2E2920] px-3 py-1.5 text-xs text-[#CFC6B2]">
      Demo data
      <button
        type="button"
        className="text-gold-on-dark"
        onClick={() => {
          sessionStorage.setItem("truzo-demo-pill", "hidden");
          setVisible(false);
        }}
      >
        Dismiss
      </button>
    </p>
  );
}

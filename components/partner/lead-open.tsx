"use client";

import { useState } from "react";
import { LeadDrawer } from "@/components/partner/lead-drawer";

export function LeadOpenButton({
  leadId,
  className,
  children,
}: {
  leadId: string;
  className?: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      {open ? <LeadDrawer leadId={leadId} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

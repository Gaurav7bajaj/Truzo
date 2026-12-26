"use client";

import { MessageCircle, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import styles from "@/components/assist/assist.module.css";
import { AssistChat } from "@/components/assist/chat";
import { useAssist } from "@/components/assist/provider";

export function AssistBar() {
  const assist = useAssist();
  const pathname = usePathname();
  const hidden =
    pathname === "/assist" ||
    pathname.startsWith("/assist/") ||
    pathname === "/partner/login" ||
    pathname === "/collections";
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (hidden) {
      root.style.setProperty("--assist-bar-h", "0px");
      return;
    }
    const node = barRef.current;
    if (!node) return;
    const sync = () => {
      root.style.setProperty("--assist-bar-h", `${Math.round(node.getBoundingClientRect().height)}px`);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.style.setProperty("--assist-bar-h", "0px");
    };
  }, [hidden]);

  if (hidden) return null;
  return (
    <div ref={barRef} className={styles.bar}>
      <div className={styles.barInner}>
        <button type="button" className={styles.frame} onClick={() => assist.openAssist()} aria-label="Open Truzo Assist">
          <span className={styles.avatar} aria-hidden>T</span>
          <span className={styles.frameText}>Ask Truzo Assist — e.g. “3 BHK near metro under ₹2 Cr”</span>
          <span className={styles.frameGo}>Ask Truzo AI</span>
        </button>
      </div>
    </div>
  );
}

export function AssistWidget() {
  const assist = useAssist();
  const pathname = usePathname();
  useEffect(() => {
    if (!assist.open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") assist.setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [assist]);

  if (pathname === "/assist" || pathname.startsWith("/assist/")) return null;

  return (
    <>
      <div className={styles.mobileBar}>
        <button type="button" className="inline-flex items-center justify-center gap-2 bg-[#17140E] text-white" onClick={() => assist.openAssist()}>
          <HouseStar /> Truzo Assist
        </button>
        <button type="button" className="inline-flex items-center justify-center gap-2 bg-[#E8D7A2] text-[#17140E]" onClick={() => window.dispatchEvent(new Event("open-enquiry"))}>
          <MessageCircle size={16} /> Enquire now
        </button>
      </div>
      {assist.open ? (
        <>
          <button type="button" className={styles.scrim} aria-label="Close assistant" onClick={() => assist.setOpen(false)} />
          <aside className={styles.panel} role="dialog" aria-modal="true" aria-label="Truzo Assist">
            <AssistChat compact />
          </aside>
        </>
      ) : null}
    </>
  );
}

function HouseStar() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 11.5 12 5l8 6.5V20H4v-8.5Z" stroke="#E3C15A" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="m12 9.2 1.1 2.3 2.5.3-1.8 1.7.5 2.5L12 14.8 9.7 16l.5-2.5-1.8-1.7 2.5-.3L12 9.2Z" fill="#E3C15A" />
    </svg>
  );
}

export function AskButton({
  label,
  context,
  className,
}: {
  label: string;
  context?: { dealId?: string; projectId?: string; articleSlug?: string; label?: string };
  className?: string;
}) {
  const assist = useAssist();
  return (
    <button type="button" className={className ?? styles.ghost} onClick={() => assist.openAssist({ context })}>
      {label}
    </button>
  );
}

export function CloseIcon() {
  return <X size={16} />;
}

"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const ClockContext = createContext(0);

export function DealClock({ serverNow, children }: { serverNow: number; children: ReactNode }) {
  // Keep a single snapshot for the entire render, even on a slow device.
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return <ClockContext.Provider value={now}>{children}</ClockContext.Provider>;
}

export function remainingMs(iso: string, now = Date.now()): number {
  return new Date(iso).getTime() - now;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

export function useNow(): number {
  return useContext(ClockContext);
}

export function Countdown({ iso, className }: { iso: string; className?: string }) {
  const now = useNow();
  return (
    <time className={className} dateTime={iso}>
      {formatCountdown(remainingMs(iso, now))}
    </time>
  );
}

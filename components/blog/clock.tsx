"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const ServerNow = createContext(0);

export function BlogClock({ serverNow, children }: { serverNow: number; children: ReactNode }) {
  return <ServerNow.Provider value={serverNow}>{children}</ServerNow.Provider>;
}

let now = 0;
const listeners = new Set<(value: number) => void>();
let timer: number | null = null;

function start() {
  if (timer !== null) return;
  timer = window.setInterval(() => {
    now = Date.now();
    listeners.forEach((listener) => listener(now));
  }, 1000);
}

export function BlogCountdown({ iso, className }: { iso: string; className?: string }) {
  const serverNow = useContext(ServerNow);
  const [current, setCurrent] = useState(serverNow);
  useEffect(() => {
    now = Date.now();
    const listener = (value: number) => setCurrent(value);
    listeners.add(listener);
    start();
    return () => {
      listeners.delete(listener);
      if (!listeners.size && timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    };
  }, []);
  const total = Math.max(0, Math.floor((new Date(iso).getTime() - current) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const text = [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
  return (
    <time className={className} dateTime={iso} suppressHydrationWarning>
      {text}
    </time>
  );
}

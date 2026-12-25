"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatCountdown, remainingMs, useNow } from "@/components/deals/countdown";
import { useBuyer } from "@/components/deals/favourites";
import type { Wheel } from "@/lib/wheel";
import styles from "./bonus-wheel.module.css";

type SpinResult = Wheel & { segment: number; alreadySpun: boolean };

function stopAngle(segment: number) {
  return 360 - (segment * 45 + 22.5);
}

function labelLines(label: string) {
  const explicit = label
    .replace(/\\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (explicit.length > 1) return explicit.join("\n");
  const words = label.trim().split(/\s+/);
  if (words.length < 2) return label;
  const lines = words.length > 3 ? 3 : 2;
  const size = Math.ceil(words.length / lines);
  const grouped: string[] = [];
  for (let i = 0; i < words.length; i += size) grouped.push(words.slice(i, i + size).join(" "));
  return grouped.join("\n");
}

function spinTo(disc: HTMLDivElement, segment: number) {
  // Start at the live idle rotation, not the first frame of the idle animation.
  const matrix = new DOMMatrixReadOnly(getComputedStyle(disc).transform);
  const start = (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
  const end = start + 5 * 360 + ((stopAngle(segment) - start + 360) % 360);
  disc.style.animation = "none";
  disc.style.transform = `rotate(${start}deg)`;
  return disc.animate(
    [{ transform: `rotate(${start}deg)` }, { transform: `rotate(${end}deg)` }],
    { duration: 4200, easing: "cubic-bezier(.12,.75,.12,1)", fill: "forwards" },
  );
}

export function WheelPrizeCountdown({ expiresAt }: { expiresAt: string }) {
  const now = useNow();
  const left = remainingMs(expiresAt, now);
  if (left <= 0) return <span>Expired</span>;
  return (
    <>
      Expires in <time dateTime={expiresAt} className="tabular-nums">{formatCountdown(left)}</time>
    </>
  );
}

export function BonusWheel({ wheel }: { wheel: Wheel }) {
  const { requireLogin } = useBuyer();
  const parentNow = useNow();
  const [localNow, setLocalNow] = useState(0);
  const now = parentNow || localNow;
  const disc = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [busy, setBusy] = useState(false);
  const spinning = useRef(false);
  const [error, setError] = useState("");
  const current = result && remainingMs(result.resetAt, now) > 0 ? result : wheel;
  const left = remainingMs(current.resetAt, now);
  const win = left > 0 ? current.win : null;
  const unavailable = current.prizes.length < 8;

  useEffect(() => {
    if (parentNow) return;
    const tick = () => setLocalNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [parentNow]);

  useEffect(() => {
    if (!win && disc.current && !spinning.current) {
      disc.current.style.animation = "";
      disc.current.style.transform = "";
    }
  }, [win]);

  async function spin() {
    if (spinning.current || win) return;
    spinning.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/wheel/spin", { method: "POST" });
      const data: SpinResult | { error: string } = await response.json();
      if ("error" in data) {
        setError(data.error);
        return;
      }
      const animate = !data.alreadySpun && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const motion = animate && disc.current ? spinTo(disc.current, data.segment) : null;
      if (motion) await motion.finished.catch(() => undefined);
      setResult(data);
    } catch {
      setError("We couldn’t confirm your spin. Please try again.");
    } finally {
      spinning.current = false;
      setBusy(false);
    }
  }

  return (
    <section className={styles.panel} aria-label="Daily home bonus">
      <div className={styles.badges}>
        <span>TODAY ONLY</span>
        <span className={styles.live}>LIVE</span>
      </div>
      <h2 className={styles.heading}>
        Spin &amp; win your <em>home bonus</em>
      </h2>
      <div className={styles.wheel}>
        <div
          ref={disc}
          className={`${styles.disc} ${!win && !unavailable ? styles.idle : ""}`}
          style={win && win.segment >= 0 ? { transform: `rotate(${stopAngle(win.segment)}deg)` } : undefined}
        >
          {current.prizes.map((prize, index) => (
            <div key={index} className={styles.segment} style={{ transform: `rotate(${index * 45 + 22.5}deg)` }}>
              <span>{labelLines(prize.label)}</span>
            </div>
          ))}
        </div>
        <span className={styles.hub} aria-hidden="true">Truzo</span>
      </div>
      <button
        type="button"
        className={styles.button}
        disabled={busy || !!win || unavailable}
        onClick={() => requireLogin(spin)}
      >
        {busy ? "SPINNING…" : win ? "SPIN AGAIN TOMORROW" : unavailable ? "SPINS PAUSED" : "SPIN THE WHEEL"}
        {win && !busy && <time dateTime={current.resetAt}>{formatCountdown(left)}</time>}
      </button>
      <p className={styles.result} role="status">
        {busy ? "Good luck!" : win ? (
          <>
            You won: {win.label.replace(/\\n|\n/g, " ")}! Valid on your next booking for 48 hours. <Link href="/account">View in My Truzo</Link>
          </>
        ) : error || (unavailable ? "Check back soon for new prizes." : "Your prize is valid for 48 hours.")}
      </p>
      <p className={styles.finePrint}>One prize per buyer per day. Applied when you book through Truzo.</p>
    </section>
  );
}

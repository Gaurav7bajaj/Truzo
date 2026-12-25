"use client";

import { ChevronLeft, ChevronRight, Phone, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { AskButton } from "@/components/assist/chrome";
import { Cover } from "@/components/home/cover";
import { CountdownChips } from "@/components/deals/countdown-chips";
import { formatCountdown, remainingMs, useNow } from "@/components/deals/countdown";
import { FavouriteButton } from "@/components/deals/favourites";
import { DEAL_TYPE_LABEL, type DealListing } from "@/lib/deal-board";
import { savingsTag, typeTag } from "@/lib/deal-display";
import { claimDeal } from "@/lib/deal-claim-action";
import { rememberDealView } from "@/lib/deal-recent-action";
import { DESK_TEL, DESK_WHATSAPP } from "@/lib/contact";
import { formatDealPrice, formatINR } from "@/lib/format";
import { requestOtp } from "@/lib/auth-actions";
import { cn } from "@/lib/utils";

const RECENT_KEY = "apnaghar-deals-recent";

const RECENT_EVENT = "apnaghar-deals-recent";

export function rememberLocalDeal(slug: string) {
  try {
    const current = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]") as unknown;
    const list = Array.isArray(current) ? current.filter((item): item is string => typeof item === "string") : [];
    window.localStorage.setItem(RECENT_KEY, JSON.stringify([slug, ...list.filter((item) => item !== slug)].slice(0, 12)));
    window.dispatchEvent(new Event(RECENT_EVENT));
  } catch {
    /* ignore quota */
  }
}

export function subscribeLocalDeals(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(RECENT_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(RECENT_EVENT, onStoreChange);
  };
}

export function localDealsSnapshot(): string {
  return window.localStorage.getItem(RECENT_KEY) ?? "[]";
}

export function parseLocalDeals(raw: string): string[] {
  try {
    const current = JSON.parse(raw) as unknown;
    return Array.isArray(current) ? current.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function DealQuickView({
  deal,
  signedIn,
  onClose,
  variant = "drawer",
}: {
  deal: DealListing;
  signedIn: boolean;
  onClose?: () => void;
  variant?: "drawer" | "page";
}) {
  const inline = variant === "page";
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [phone, setPhone] = useState("+91 90000 01234");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const now = useNow();
  const left = deal.unitsOffered === null ? null : Math.max(0, deal.unitsOffered - deal.unitsClaimed);
  const used = deal.unitsOffered ? Math.min(100, Math.round((deal.unitsClaimed / deal.unitsOffered) * 100)) : 0;
  const image = deal.images[index] ?? deal.images[0];

  const recorded = useRef<string | null>(null);
  useEffect(() => {
    if (recorded.current === deal.id) return;
    recorded.current = deal.id;
    rememberLocalDeal(deal.slug);
    void rememberDealView(deal.projectId, deal.id);
  }, [deal.id, deal.projectId, deal.slug]);

  useEffect(() => {
    if (inline) return;
    const panel = panelRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () =>
      panel
        ? [...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        : [];
    focusable()[0]?.focus();

    function onKey(event: KeyboardEvent) {
      if (document.querySelector("[data-buyer-login]")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onClose?.();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [onClose, inline]);

  async function sendOtp() {
    setPending(true);
    setError(null);
    const result = await requestOtp(phone);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setOtpSent(true);
  }

  async function claim(lock = false) {
    setPending(true);
    setError(null);
    const result = signedIn ? await claimDeal(deal.id, undefined, { lock }) : await claimDeal(deal.id, { phone, code: otp }, { lock });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCode(result.code);
    setLockedUntil(result.lockedUntil);
  }

  return (
    <div className={inline ? "mt-4 overflow-hidden rounded-2xl border border-hairline" : "fixed inset-0 z-[70]"}>
      {inline ? null : <button type="button" aria-label="Close deal details" className="absolute inset-0 bg-night/40" onClick={onClose} />}
      <div
        ref={panelRef}
        role={inline ? undefined : "dialog"}
        aria-modal={inline ? undefined : true}
        aria-labelledby={titleId}
        className={
          inline
            ? "flex w-full flex-col bg-white"
            : "absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-white shadow-[-18px_0_40px_-28px_rgba(23,20,14,.45)] md:w-[520px]"
        }
      >
        <div className="bg-savings px-4 py-2 text-[13px] font-bold text-white">
          Ends in <CountdownChips iso={deal.endsAt} />
          {left === null ? "" : ` · ${left} units left at this price`}
        </div>
        <div className={inline ? "flex items-center justify-between border-b border-hairline bg-white px-4 py-3" : "sticky top-0 z-10 flex items-center justify-between border-b border-hairline bg-white px-4 py-3"}>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-gold-label">{DEAL_TYPE_LABEL[deal.type]}</p>
          <FavouriteButton
            projectId={deal.projectId}
            dealId={deal.id}
            name={deal.projectName}
            signedIn={signedIn}
            className="ml-auto mr-2 ring-1 ring-hairline"
          />
          {inline ? null : (
            <button type="button" onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-full hover:bg-deal-page">
              <X className="size-5" />
            </button>
          )}
        </div>

        <div className={inline ? "hidden" : "relative aspect-[4/3] bg-deal-page"}>
          {image ? <Cover src={image.url} alt={image.alt} sizes="520px" /> : null}
          <span className="absolute left-3 top-3 rounded bg-savings px-2 py-1 text-[12px] font-extrabold text-white">{savingsTag(deal)}</span>
          <span className="absolute right-3 top-3 rounded bg-white/92 px-2 py-1 text-[10px] font-extrabold uppercase text-[#5A4718]">{typeTag(deal)}</span>
          {deal.images.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90"
                onClick={() => setIndex((value) => (value - 1 + deal.images.length) % deal.images.length)}
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90"
                onClick={() => setIndex((value) => (value + 1) % deal.images.length)}
              >
                <ChevronRight className="size-4" />
              </button>
            </>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col gap-5 px-5 py-5">
          <div className={inline ? "sr-only" : undefined}>
            <h2 id={titleId} className="font-display text-[32px] font-semibold leading-9 text-ink">
              {deal.projectName}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {deal.developer} · {deal.locality}, {deal.city}
            </p>
            <p className="mt-1 text-sm text-muted-2">
              {deal.bhkLabel} · {deal.areaLabel}
            </p>
          </div>

          <div>
            <p className="text-sm text-[#8F887A] line-through">{formatDealPrice(deal.referencePrice)}</p>
            <p className="text-[28px] font-extrabold leading-8 text-ink">{formatDealPrice(deal.dealPrice)}</p>
            {deal.viewsToday > 0 ? <p className="mt-1 text-sm text-muted">{deal.viewsToday} buyers viewed this deal today</p> : null}
            <p className="mt-1 text-sm font-semibold text-gold-label">Effective value {formatDealPrice(deal.effectivePrice)}</p>
            <table className="mt-3 w-full text-sm">
              <tbody>
                <tr className="border-t border-hairline">
                  <th className="py-2 text-left font-medium text-muted">Base price</th>
                  <td className="py-2 text-right font-semibold">{formatINR(deal.dealPrice)}</td>
                </tr>
                <tr className="border-t border-hairline">
                  <th className="py-2 text-left font-medium text-muted">Waived charges</th>
                  <td className="py-2 text-right font-semibold">{deal.waivedCharges ? `–${formatINR(deal.waivedCharges)}` : "—"}</td>
                </tr>
                <tr className="border-t border-hairline">
                  <th className="py-2 text-left font-medium text-muted">Gift value</th>
                  <td className="py-2 text-right font-semibold">{deal.giftValue ? `–${formatINR(deal.giftValue)}` : "—"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <p className="text-sm font-bold text-savings">
              Ends in <CountdownChips iso={deal.endsAt} />
              {left === null ? "" : ` · ${left} left`}
            </p>
            {deal.unitsOffered ? (
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-deal-card" aria-hidden="true">
                <div className="h-full bg-gold" style={{ width: `${used}%` }} />
              </div>
            ) : null}
            <p className="sr-only">
              {deal.unitsClaimed} of {deal.unitsOffered ?? "unlimited"} units claimed. {formatCountdown(remainingMs(deal.endsAt, now))} remaining.
            </p>
          </div>

          <div>
            <h3 className="text-base font-extrabold text-ink">{deal.title}</h3>
            <p className="mt-1 text-sm leading-6 text-muted">{deal.subtitle}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{deal.terms}</p>
            {deal.eligibility ? <p className="mt-2 text-sm text-muted">Eligibility: {deal.eligibility}</p> : null}
            {deal.gifts.length ? (
              <ul className="mt-2 list-disc pl-5 text-sm text-ink">
                {deal.gifts.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="rounded-2xl border border-hairline p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-gold-label">Deal Meter</p>
            <p className="mt-1 text-lg font-extrabold text-ink">{deal.meter === "GREAT" ? "Great" : deal.meter === "GOOD" ? "Good" : "Fair"}</p>
            <p className="mt-1 text-sm text-muted">
              {formatINR(deal.pricePerSqft)} per sq.ft. vs locality average {formatINR(deal.localityAvgPerSqft)}
            </p>
          </div>

          {deal.expert ? (
            <div className="flex items-center gap-3 rounded-2xl border border-hairline p-3">
              <span className="relative size-12 overflow-hidden rounded-full bg-deal-page">
                {deal.expert.photoUrl ? <Cover src={deal.expert.photoUrl} alt="" sizes="48px" /> : null}
              </span>
              <div>
                <p className="text-sm font-bold text-ink">{deal.expert.name}</p>
                <p className="text-xs text-muted">Locality expert · {deal.expert.rating.toFixed(1)} rating</p>
              </div>
            </div>
          ) : null}

          {code ? (
            <p className="rounded-xl bg-deal-page px-4 py-3 text-sm font-semibold text-ink" role="status">
              {lockedUntil
                ? `Price locked until ${new Date(lockedUntil).toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit" })}.`
                : `Deal claimed. Your code is ${code}.`}
            </p>
          ) : (
            <div className="space-y-3">
              {!signedIn ? (
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-ink" htmlFor="claim-phone">
                    Mobile number
                  </label>
                  <input
                    id="claim-phone"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    className="h-11 w-full rounded-xl border border-hairline-2 px-3 text-sm"
                    autoComplete="tel"
                  />
                  {otpSent ? (
                    <>
                      <label className="block text-sm font-semibold text-ink" htmlFor="claim-otp">
                        One-time password
                      </label>
                      <input
                        id="claim-otp"
                        value={otp}
                        onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                        className="h-11 w-full rounded-xl border border-hairline-2 px-3 text-sm"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                      />
                      <p className="text-xs text-muted">Demo OTP is 123456.</p>
                    </>
                  ) : null}
                </div>
              ) : null}
              {error ? (
                <p className="text-sm text-savings" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <AskButton
                  label="Ask about this deal"
                  context={{ dealId: deal.id, projectId: deal.projectId, label: deal.projectName }}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-hairline-2 px-4 text-sm font-bold text-ink"
                />
                {!signedIn && !otpSent ? (
                  <button
                    type="button"
                    onClick={() => void sendOtp()}
                    disabled={pending}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-gold px-4 text-sm font-bold text-night"
                  >
                    Send OTP
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void claim()}
                    disabled={pending || (!signedIn && otp.length !== 6)}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-gold px-4 text-sm font-bold text-night"
                  >
                    Claim this deal
                  </button>
                )}
                {signedIn || otpSent ? (
                  <button
                    type="button"
                    onClick={() => void claim(true)}
                    disabled={pending || (!signedIn && otp.length !== 6)}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-gold px-4 text-sm font-bold text-night"
                  >
                    Lock this price for 48 hours
                  </button>
                ) : null}
                {inline ? null : (
                  <Link
                    href={`/projects/${deal.slug}`}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-hairline-2 px-4 text-sm font-bold text-ink"
                  >
                    View full project
                  </Link>
                )}
                <a href={DESK_WHATSAPP} aria-label="WhatsApp the desk" className="grid size-11 place-items-center rounded-xl border border-hairline-2 text-sm font-bold">
                  WA
                </a>
                <a href={DESK_TEL} aria-label="Call the desk" className="grid size-11 place-items-center rounded-xl border border-hairline-2">
                  <Phone className="size-4" />
                </a>
              </div>
            </div>
          )}

          <p className={cn("text-xs leading-5 text-muted-2")}>Test offer. The price is an illustration and is not a booking.</p>
        </div>
      </div>
    </div>
  );
}

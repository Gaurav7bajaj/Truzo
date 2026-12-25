"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const STEPS = ["phone", "otp", "result"] as const;

export function PartnerLoginForm({ notice }: { notice?: string }) {
  const router = useRouter();
  const [step, setStep] = useState<(typeof STEPS)[number]>("phone");
  const [digits, setDigits] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState<string | null>(
    notice === "partners" || notice === "customer"
      ? "This area is for Truzo partners"
      : null,
  );
  const [pending, setPending] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [created, setCreated] = useState(false);
  const boxes = useRef<Array<HTMLInputElement | null>>([]);

  const phoneReady = digits.length === 10;
  const code = otp.join("");
  const codeReady = code.length === 6;

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setTimeout(() => setSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);

  async function sendCode() {
    if (!phoneReady || pending) return;
    setPending(true);
    setError(null);
    const response = await fetch("/api/auth/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: digits, audience: "partner" }),
    });
    const data = (await response.json()) as { ok: boolean; error?: string };
    setPending(false);
    if (!data.ok) {
      setError(data.error ?? "Could not send a code. Try again.");
      return;
    }
    setOtp(["", "", "", "", "", ""]);
    setStep("otp");
    setSeconds(30);
    window.setTimeout(() => boxes.current[0]?.focus(), 0);
  }

  async function verify() {
    if (!codeReady || pending) return;
    setPending(true);
    setError(null);
    const response = await fetch("/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: digits, otp: code, audience: "partner" }),
    });
    const data = (await response.json()) as { ok: boolean; error?: string; created?: boolean; next?: string };
    setPending(false);
    if (!data.ok) {
      setError(data.error ?? "That code is incorrect or has expired. Request a new one.");
      return;
    }
    if (data.created) {
      setCreated(true);
      setStep("result");
      router.refresh();
      return;
    }
    router.push(data.next ?? "/partner/dashboard");
    router.refresh();
  }

  function setDigit(index: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) {
      const next = ["", "", "", "", "", ""];
      clean.slice(0, 6).split("").forEach((char, offset) => {
        next[offset] = char;
      });
      setOtp(next);
      boxes.current[Math.min(clean.length, 5)]?.focus();
      return;
    }
    setOtp((current) => current.map((item, offset) => (offset === index ? clean : item)));
    if (clean && index < 5) boxes.current[index + 1]?.focus();
  }

  return (
    <div className="rounded-[20px] border-t-4 border-[#C9A227] bg-[#FBFAF7] p-6 shadow-[0_16px_40px_rgba(23,20,14,0.08)] md:p-8">
      <h2 className="font-display text-[34px] font-semibold leading-none text-[#17140E]">
        Partner <em className="font-medium italic text-[#A9851C]">login / sign up</em>
      </h2>
      <p className="mt-3 text-sm leading-6 text-[#5C564B]">Start free. New partners get set up in 2 minutes.</p>

      {step === "phone" ? (
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            void sendCode();
          }}
        >
          <label htmlFor="partner-phone" className="text-sm font-semibold text-[#17140E]">
            Mobile number
          </label>
          <div className="mt-2 flex gap-2">
            <span className="grid h-12 min-w-14 place-items-center rounded-xl border border-[#E8E0CC] bg-white px-3 text-sm font-semibold text-[#17140E]">
              +91
            </span>
            <input
              id="partner-phone"
              inputMode="numeric"
              autoComplete="tel-national"
              pattern="[0-9]*"
              maxLength={10}
              value={digits}
              onChange={(event) => setDigits(event.target.value.replace(/\D/g, "").slice(0, 10))}
              className="h-12 w-full rounded-xl border border-[#E8E0CC] bg-white px-3 text-base text-[#17140E] outline-none focus:border-[#8A6A12]"
              aria-describedby={error ? "partner-login-error" : undefined}
            />
          </div>
          <button
            type="submit"
            disabled={!phoneReady || pending}
            className="mt-4 h-12 w-full rounded-full text-sm font-semibold disabled:bg-[#E8E0CC] disabled:text-[#3A352C] enabled:bg-[#17140E] enabled:text-white"
          >
            {pending ? "Sending code…" : "Get verification code"}
          </button>
        </form>
      ) : null}

      {step === "otp" ? (
        <form
          className="mt-6"
          onSubmit={(event) => {
            event.preventDefault();
            void verify();
          }}
        >
          <p className="text-sm text-[#5C564B]">
            Code sent to +91 {digits}
            {" · "}
            <button
              type="button"
              className="font-semibold text-[#8A6A12] underline-offset-2 hover:underline"
              onClick={() => {
                setStep("phone");
                setError(null);
              }}
            >
              Change
            </button>
          </p>
          <fieldset className="mt-4">
            <legend className="text-sm font-semibold text-[#17140E]">6-digit code</legend>
            <div className="mt-2 flex gap-2">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(node) => {
                    boxes.current[index] = node;
                  }}
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  aria-label={`Digit ${index + 1} of 6`}
                  maxLength={index === 0 ? 6 : 1}
                  value={digit}
                  onChange={(event) => setDigit(index, event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Backspace" && !otp[index] && index > 0) boxes.current[index - 1]?.focus();
                  }}
                  onPaste={(event) => {
                    event.preventDefault();
                    setDigit(0, event.clipboardData.getData("text"));
                  }}
                  className="h-12 w-full rounded-xl border border-[#E8E0CC] bg-white text-center text-lg font-semibold text-[#17140E] outline-none focus:border-[#8A6A12]"
                />
              ))}
            </div>
          </fieldset>
          <button
            type="submit"
            disabled={!codeReady || pending}
            className="mt-4 h-12 w-full rounded-full text-sm font-semibold disabled:bg-[#E8E0CC] disabled:text-[#3A352C] enabled:bg-[#17140E] enabled:text-white"
          >
            {pending ? "Checking…" : "Verify & continue"}
          </button>
          <button
            type="button"
            disabled={seconds > 0 || pending}
            onClick={() => void sendCode()}
            className="mt-3 w-full text-sm font-semibold text-[#8A6A12] disabled:text-[#5C564B]"
          >
            {seconds > 0 ? `Resend code in ${seconds}s` : "Resend code"}
          </button>
          {process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? (
            <p className="mt-3 text-xs text-[#5C564B]">Demo code: 123456</p>
          ) : null}
        </form>
      ) : null}

      {step === "result" && created ? (
        <div className="mt-6">
          <p className="font-display text-2xl font-semibold text-[#17140E]">You&apos;re in. Welcome to Truzo Partners!</p>
          <p className="mt-3 text-sm leading-6 text-[#5C564B]">
            Next: finish your profile and KYC (PAN, masked Aadhaar, RERA number) to start receiving leads.
          </p>
          <Link
            href="/partner/onboarding"
            className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-[#17140E] text-sm font-semibold text-white"
          >
            Go to my dashboard →
          </Link>
        </div>
      ) : null}

      {error ? (
        <p id="partner-login-error" role="alert" className="mt-4 text-sm font-medium text-[#9A3F1E]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

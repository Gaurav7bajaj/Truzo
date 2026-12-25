"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestOtp, verifyOtp } from "@/lib/auth-actions";

const demoBuyer = "+91 90000 01234";

export function LoginForm() {
  const params = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const demo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  async function send(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await requestOtp(identifier);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSent(true);
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await verifyOtp(identifier, otp, params.get("callbackUrl"));
    if (result && !result.ok) {
      setPending(false);
      setError(result.error);
    }
  }

  return (
    <form onSubmit={sent ? verify : send} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="identifier">Mobile number</Label>
        <Input
          id="identifier"
          autoComplete="tel"
          inputMode="tel"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder="+91 90000 01234"
          required
        />
      </div>
      {sent ? (
        <div className="space-y-2">
          <Label htmlFor="otp">One-time password</Label>
          <Input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit OTP"
            required
          />
          {demo ? <p className="text-sm text-ink-500">Demo OTP is 123456.</p> : null}
        </div>
      ) : null}
      {error ? (
        <p className="text-sm text-terracotta-700" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Please wait" : sent ? "Sign in" : "Send OTP"}
      </Button>
      {demo ? (
        <div className="space-y-2">
          <p className="text-xs tracking-[0.16em] text-pine-700">DEMO BUYER</p>
          <button
            type="button"
            className="rounded-full bg-sand-100 px-3 py-1.5 text-xs text-pine-900"
            onClick={() => {
              setIdentifier(demoBuyer);
              setSent(false);
              setOtp("");
              setError(null);
            }}
          >
            Aditi Mehra · {demoBuyer}
          </button>
        </div>
      ) : null}
    </form>
  );
}

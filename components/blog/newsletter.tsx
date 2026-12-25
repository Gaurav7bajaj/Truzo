"use client";

import { useState, type FormEvent } from "react";
import styles from "@/components/blog/blog.module.css";

export function Newsletter() {
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!consent) {
      setStatus("error");
      setMessage("Please agree to receive the Friday note.");
      return;
    }
    setStatus("saving");
    setMessage("");
    try {
      const response = await fetch("/api/blog/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact, consent: true }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(payload?.error ?? "Could not subscribe.");
      setStatus("done");
      setMessage("You're on the list. The Friday note will come to you.");
      setContact("");
      setConsent(false);
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not subscribe.");
    }
  }

  return (
    <section className={styles.wrap}>
      <div className={styles.newsletter}>
        <div className={styles.newsletterCopy}>
          <h2>
            New deals and guides, <em>every Friday</em>
          </h2>
          <p>One short message on WhatsApp or email: the week&apos;s biggest price drops in your city and one guide worth reading.</p>
        </div>
        <form className={styles.newsletterForm} onSubmit={submit}>
          <label>
            WhatsApp number or email
            <input
              type="text"
              name="contact"
              required
              autoComplete="email"
              placeholder="+91 or you@example.com"
              value={contact}
              onChange={(event) => setContact(event.target.value)}
            />
          </label>
          <button type="submit" disabled={status === "saving"}>
            {status === "saving" ? "SAVING" : "SUBSCRIBE"}
          </button>
          <label className={styles.consent}>
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required />
            <span>I agree to receive new deals and guides from Truzo.</span>
          </label>
          {message ? (
            <p className={status === "error" ? styles.formError : styles.formOk} role="status">
              {message}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}

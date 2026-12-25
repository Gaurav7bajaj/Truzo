"use client";

import { Copy, Mic, Send, ThumbsDown, ThumbsUp, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signIn } from "next-auth/react";
import styles from "@/components/assist/assist.module.css";
import { AssistCards } from "@/components/assist/cards";
import { useAssist } from "@/components/assist/provider";
import { requestOtp } from "@/lib/auth-actions";
import { STARTER_PROMPTS } from "@/lib/assist/types";

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

export function AssistChat({ compact = false }: { compact?: boolean }) {
  const assist = useAssist();
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const recognition = useRef<SpeechRec | null>(null);
  const messages = assist.conversation?.messages ?? [];

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages.length, assist.busy]);

  const suggestions = messages.length
    ? ["Compare these 3", "EMI with 20% down", "Book visits this Saturday", "हिंदी में बात करें"]
    : STARTER_PROMPTS;

  function listen() {
    const Speech = (window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec }).SpeechRecognition
      ?? (window as unknown as { webkitSpeechRecognition?: new () => SpeechRec }).webkitSpeechRecognition;
    if (!Speech) {
      setDraft((value) => value || "");
      window.alert("Voice input isn't available in this browser. Type your message instead.");
      return;
    }
    if (listening) {
      recognition.current?.stop();
      setListening(false);
      return;
    }
    const rec = new Speech();
    rec.lang = /[\u0900-\u097F]/.test(draft) ? "hi-IN" : "en-IN";
    rec.interimResults = true;
    rec.onresult = (event) => {
      const text = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" ");
      setDraft(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognition.current = rec;
    setListening(true);
    rec.start();
  }

  return (
    <div className={styles.chat}>
      <div className={`${styles.chatHead} flex items-center justify-between gap-3`}>
        <div className="flex items-center gap-3">
          <span className={styles.avatar} aria-hidden>T</span>
          <div>
            <p className="font-semibold">Truzo Assist</p>
            <p className={styles.muted}>{assist.conversation?.title ?? "Your home-buying assistant"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {compact ? (
            <Link href={assist.conversation ? `/assist?c=${assist.conversation.id}` : "/assist"} className={styles.ghost} onClick={() => assist.setOpen(false)}>
              Open full screen
            </Link>
          ) : null}
          {compact ? (
            <button type="button" className={styles.iconBtn} aria-label="Close assistant" onClick={() => assist.setOpen(false)}>
              <X size={16} />
            </button>
          ) : (
            <button type="button" className={styles.ghost} onClick={() => void assist.forget()}>
              Forget this conversation
            </button>
          )}
        </div>
      </div>
      {assist.offline ? (
        <p className={styles.offline} role="status">
          Truzo Assist is offline.
        </p>
      ) : null}
      {assist.loginNeeded ? <LoginSheet /> : null}
      {assist.error ? <p className="px-4 pt-3 text-sm text-[#9A3F1E]" role="alert">{assist.error}</p> : null}
      <div ref={logRef} className={styles.log} aria-live="polite" aria-label="Chat with Truzo Assist">
        {messages.length === 0 ? (
          <div>
            <p className="mb-3 text-sm">Tell me what you need. I’ll look through live Truzo homes.</p>
            <div className={styles.chips}>
              {STARTER_PROMPTS.map((prompt) => (
                <button key={prompt} type="button" className={styles.chip} onClick={() => void assist.send(prompt)}>
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {messages.map((message) =>
          message.role === "user" ? (
            <div key={message.id} className={styles.userBubble}>{message.content}</div>
          ) : (
            <div key={message.id} className={styles.assistantRow}>
              <span className={styles.avatar} aria-hidden>T</span>
              <div className={styles.assistantStack}>
                {message.content ? <div className={styles.assistantBubble}>{message.content}</div> : null}
                <AssistCards cards={message.cards} />
                {message.content || message.cards.length ? (
                  <div className={styles.actions}>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(message.content);
                        setCopied(message.id);
                      }}
                    >
                      <Copy size={13} className="inline" /> {copied === message.id ? "Copied" : "Copy"}
                    </button>
                    <button type="button" aria-label="Helpful" aria-pressed={message.feedback === "up"} onClick={() => void assist.feedback(message.id, "up")}>
                      <ThumbsUp size={13} />
                    </button>
                    <button type="button" aria-label="Not helpful" aria-pressed={message.feedback === "down"} onClick={() => void assist.feedback(message.id, "down")}>
                      <ThumbsDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void assist.share().then((url) => {
                          if (url) void navigator.clipboard?.writeText(`${window.location.origin}${url}`);
                        });
                      }}
                    >
                      Share shortlist
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ),
        )}
        {assist.busy ? (
          <div className={styles.assistantRow} role="status">
            <span className={styles.avatar} aria-hidden>T</span>
            <div className={styles.assistantBubble}>
              <span className={styles.dots} aria-hidden><i /><i /><i /></span>{" "}
              <span className="text-sm">{assist.step ?? "Thinking…"}</span>
            </div>
          </div>
        ) : null}
      </div>
      <form
        className={styles.composer}
        onSubmit={(event) => {
          event.preventDefault();
          const text = draft;
          setDraft("");
          void assist.send(text);
        }}
      >
        {messages.length ? (
        <div className={styles.chips}>
          {suggestions.map((chip) => (
            <button key={chip} type="button" className={styles.chip} disabled={assist.busy} onClick={() => void assist.send(chip)}>
              {chip}
            </button>
          ))}
        </div>
        ) : null}
        <div className={styles.composerBox}>
          <textarea
            aria-label="Message Truzo Assist"
            rows={1}
            maxLength={2000}
            value={draft}
            placeholder="Ask about homes, deals or loans…"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                const text = draft;
                setDraft("");
                void assist.send(text);
              }
            }}
          />
          <button type="button" className={styles.iconBtn} aria-label={listening ? "Stop listening" : "Speak"} data-live={listening} onClick={listen}>
            <Mic size={16} />
          </button>
          <button type="submit" className={styles.iconBtn} aria-label="Send message" disabled={assist.busy || !draft.trim()}>
            <Send size={16} />
          </button>
        </div>
        <p className={styles.disclaimer}>Truzo Assist can make mistakes. Prices and offers are checked live; it always asks before booking or claiming.</p>
      </form>
    </div>
  );
}

function LoginSheet() {
  const assist = useAssist();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="mx-4 mt-3 rounded-2xl border border-[#E6DCC4] bg-white p-3"
      onSubmit={(event) => {
        event.preventDefault();
        void (async () => {
          if (!sent) {
            const result = await requestOtp(phone);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            setSent(true);
            setError("");
            return;
          }
          const result = await signIn("credentials", { identifier: phone, otp, redirect: false });
          if (!result?.ok || result.error) {
            setError("That OTP is incorrect or has expired.");
            return;
          }
          assist.setLoginNeeded(false);
          await assist.refresh();
        })();
      }}
    >
      <p className="text-sm font-semibold">Sign in with OTP to continue</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input aria-label="Mobile number" className="h-10 flex-1 rounded-xl border border-[#E6DCC4] px-3 text-sm" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Mobile number" />
        {sent ? <input aria-label="OTP" className="h-10 w-28 rounded-xl border border-[#E6DCC4] px-3 text-sm" value={otp} onChange={(event) => setOtp(event.target.value)} placeholder="OTP" /> : null}
        <button type="submit" className={styles.primary}>{sent ? "Verify" : "Send OTP"}</button>
      </div>
      {error ? <p className="mt-2 text-xs text-[#9A3F1E]">{error}</p> : null}
    </form>
  );
}

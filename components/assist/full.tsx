"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "@/components/assist/assist.module.css";
import { AssistChat } from "@/components/assist/chat";
import { useAssist } from "@/components/assist/provider";
import { formatINR } from "@/lib/format";
import type { AssistBrief } from "@/lib/assist/types";

export function AssistFull() {
  const assist = useAssist();
  const conversation = assist.conversation;
  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <aside className={styles.side} aria-label="Conversations">
          <div className={styles.sideHead}>
            <p className={styles.kicker}>Truzo Assist</p>
            <h1 className={styles.title}>Your searches</h1>
            <button type="button" className={`${styles.newBtn} mt-4 w-full`} onClick={() => void assist.newSearch()}>
              + New search
            </button>
          </div>
          <ul className={`${styles.sideList} ${styles.scroll}`}>
            {assist.conversations.map((item) => (
              <li key={item.id}>
                <button type="button" className={styles.convo} aria-current={conversation?.id === item.id} onClick={() => void assist.select(item.id)}>
                  {item.title}
                </button>
              </li>
            ))}
          </ul>
        </aside>
        <section className="min-h-0" aria-label="Chat">
          <AssistChat />
        </section>
        <aside className={styles.rail} aria-label="Your brief">
          <div className={styles.scroll}>
            <BriefEditor />
            <div className={styles.railHead}>
              <h2 className={styles.kicker}>Shortlist</h2>
            </div>
            <div className="px-4 pb-3">
              {conversation?.shortlist.length ? (
                conversation.shortlist.map((home) => (
                  <Link key={home.projectId} href={`/projects/${home.slug}`} className={styles.short}>
                    <img src={home.imageUrl} alt={home.imageAlt} />
                    <span>
                      <span className="block text-sm font-semibold">{home.name}</span>
                      <span className={styles.muted}>{home.locality} · {formatINR(home.allInPrice)} · {home.score}% match</span>
                    </span>
                  </Link>
                ))
              ) : (
                <p className={styles.muted}>Homes the assistant picks will appear here.</p>
              )}
            </div>
            <div className={styles.railHead}>
              <h2 className={styles.kicker}>Done for you</h2>
            </div>
            <ol className="grid gap-2 px-4 py-3 text-sm">
              {(conversation?.steps ?? []).map((step, index) => (
                <li key={`${step.text}-${index}`}>
                  {step.text} {step.status === "done" ? "✓" : "…"}
                </li>
              ))}
              {assist.step ? <li>{assist.step}</li> : null}
              {!conversation?.steps.length && !assist.step ? <li className={styles.muted}>Steps appear here as Truzo Assist works.</li> : null}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

function BriefEditor() {
  const assist = useAssist();
  const brief = assist.conversation?.brief ?? {};
  const [draft, setDraft] = useState<AssistBrief>(brief);
  const [seen, setSeen] = useState(conversationKey(brief));
  if (seen !== conversationKey(brief)) {
    setSeen(conversationKey(brief));
    setDraft(brief);
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void assist.updateBrief(draft);
      }}
    >
      <div className={styles.railHead}>
        <h2 className={styles.kicker}>Your brief</h2>
      </div>
      <div className={styles.briefGrid}>
        <label className={styles.field}>
          BHK
          <input value={(draft.bhk ?? []).join(", ")} onChange={(event) => setDraft({ ...draft, bhk: event.target.value.split(/[,\s/]+/).map(Number).filter(Boolean) })} />
        </label>
        <label className={styles.field}>
          Cities
          <input value={(draft.cities ?? []).join(", ")} onChange={(event) => setDraft({ ...draft, cities: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
        </label>
        <label className={styles.field}>
          Localities
          <input value={(draft.localities ?? []).join(", ")} onChange={(event) => setDraft({ ...draft, localities: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
        </label>
        <label className={styles.field}>
          All-in budget (₹)
          <input inputMode="numeric" value={draft.budgetMax ?? ""} onChange={(event) => setDraft({ ...draft, budgetMax: Number(event.target.value) || undefined })} />
        </label>
        <label className={styles.field}>
          Must-haves
          <input value={(draft.mustHaves ?? []).join(", ")} onChange={(event) => setDraft({ ...draft, mustHaves: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
        </label>
        <label className={styles.field}>
          Down payment %
          <input inputMode="numeric" value={draft.downPaymentPct ?? ""} onChange={(event) => setDraft({ ...draft, downPaymentPct: Number(event.target.value) || undefined })} />
        </label>
        <button type="submit" className={styles.ghost}>Update brief</button>
      </div>
    </form>
  );
}

function conversationKey(brief: AssistBrief) {
  return JSON.stringify(brief);
}

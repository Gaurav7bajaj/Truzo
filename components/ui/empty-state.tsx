import type { ReactNode } from "react";

export function EmptyState({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-gold-500/60 bg-sand-100/60 px-6 py-10 text-center">
      <svg viewBox="0 0 80 64" className="mx-auto mb-4 h-16 w-20 text-pine-700" aria-hidden>
        <path d="M8 30 L40 8 L72 30" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M18 28 V56 H62 V28" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M34 56 V40 H46 V56" fill="#B8945A" />
      </svg>
      <h3 className="font-display text-2xl text-pine-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-500">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

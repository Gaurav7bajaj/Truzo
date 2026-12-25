import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeader({
  eyebrow,
  title,
  italic,
  subtitle,
  action,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  italic: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
}) {
  const centered = align === "center";
  return (
    <div className={cn("flex flex-col gap-6 md:flex-row md:items-end md:justify-between", centered && "md:flex-col md:items-center")}>
      <div className={cn("max-w-3xl", centered && "mx-auto text-center")}>
        <p
          className={cn(
            "flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.34em] text-gold-label",
            centered && "justify-center",
          )}
        >
          <span className="h-px w-9 bg-gold" aria-hidden />
          {eyebrow}
          {centered ? <span className="h-px w-9 bg-gold" aria-hidden /> : null}
        </p>
        <h2 className="mt-4 font-display text-[40px] font-medium leading-[1.02] text-ink md:text-[48px] xl:text-[60px]">
          {title} <em className="italic text-gold-text">{italic}</em>
        </h2>
        {subtitle ? <div className="mt-3.5 text-[17px] leading-7 text-muted">{subtitle}</div> : null}
      </div>
      {action ? <div className={cn("shrink-0", centered && "md:mt-2")}>{action}</div> : null}
    </div>
  );
}

export function OutlinePill({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center rounded-full border border-gold-line px-8 py-4 text-[13px] font-bold uppercase tracking-[0.14em] text-gold-label",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function GoldPill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-gold px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-night",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function GlassIconButton({
  label,
  children,
  className,
  circle = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  circle?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "grid size-12 place-items-center bg-[rgba(23,20,14,.72)] text-white md:size-14",
        circle ? "rounded-full" : "rounded-2xl",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function GlassIconLink({
  href,
  label,
  children,
  className,
  circle = false,
}: {
  href: string;
  label: string;
  children: ReactNode;
  className?: string;
  circle?: boolean;
}) {
  return (
    <a
      href={href}
      aria-label={label}
      className={cn(
        "grid size-12 place-items-center bg-[rgba(23,20,14,.72)] text-white md:size-14",
        circle ? "rounded-full" : "rounded-2xl",
        className,
      )}
    >
      {children}
    </a>
  );
}

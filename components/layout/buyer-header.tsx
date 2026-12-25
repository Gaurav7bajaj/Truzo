"use client";

import { ChevronDown, Menu, Phone, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { SearchOverlay } from "@/components/home/search-overlay";
import { GlassIconButton, GlassIconLink } from "@/components/buyer/ui";
import { LoginMenu } from "@/components/layout/login-menu";
import { DESK_TEL, DESK_WHATSAPP } from "@/lib/contact";
import type { HomePayload } from "@/lib/home-data";
import { cn } from "@/lib/utils";

export type HeaderUser = {
  name: string;
  avatarUrl: string | null;
  home: string;
  role: "BUYER" | "BROKER" | "ADMIN";
};

export const buyTypes = [
  { href: "/homes?type=apartment", label: "Apartments" },
  { href: "/homes?type=villa", label: "Villas" },
  { href: "/homes?type=builder-floor", label: "Builder floors" },
  { href: "/homes?type=penthouse", label: "Penthouses" },
];

export const buyBudgets = [
  { href: "/homes?budget=under-50", label: "Under ₹50 L" },
  { href: "/homes?budget=50-100", label: "₹50 L–1 Cr" },
  { href: "/homes?budget=100-300", label: "₹1–3 Cr" },
  { href: "/homes?budget=300-plus", label: "₹3 Cr+" },
];

export function BuyerHeader({
  user,
  suggestions,
}: {
  user: HeaderUser | null;
  suggestions: HomePayload["suggestions"];
}) {
  const pathname = usePathname();
  const overHero = pathname === "/collections";
  const [scrolled, setScrolled] = useState(false);
  const solid = !overHero || scrolled;
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"buy" | "account" | null>(null);

  useEffect(() => {
    if (!overHero) return;
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight - 80);
    const kick = window.setTimeout(onScroll, 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(kick);
      window.removeEventListener("scroll", onScroll);
    };
  }, [overHero]);

  useEffect(() => {
    const close = () => setOpenMenu(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setMenuOpen(false);
      }
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const ink = solid || !overHero;

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[background-color,color,height] duration-300",
          ink
            ? "h-[72px] border-b border-hairline-2 bg-page/94 text-ink backdrop-blur"
            : "border-b border-white/22 bg-gradient-to-b from-[rgba(20,16,10,.35)] to-transparent text-white",
        )}
      >
        <div className={cn("mx-auto flex h-full max-w-[1320px] items-center px-6 md:px-12", ink ? "py-0" : "py-[26px]")}>
          <Link href="/" className="shrink-0">
            <span className={cn("block font-display text-[32px] font-semibold leading-none", ink ? "text-ink" : "text-white")}>
              Truzo
            </span>
          </Link>

          <nav className="mx-auto hidden items-center gap-[34px] lg:flex" aria-label="Primary">
            <NavLink href="/" ink={ink}>
              Deals
            </NavLink>
            <NavDrop
              label="Buy"
              open={openMenu === "buy"}
              ink={ink}
              onOpen={() => setOpenMenu("buy")}
              onClose={() => setOpenMenu((value) => (value === "buy" ? null : value))}
            >
              <div className="grid w-[420px] grid-cols-2 gap-6 p-5">
                <DropColumn title="By type" links={buyTypes} />
                <DropColumn title="By budget" links={buyBudgets} />
              </div>
            </NavDrop>
            <NavLink href="/collections" ink={ink}>
              Collections
            </NavLink>
            <NavLink href="/home-loans" ink={ink}>
              Home Loans
            </NavLink>
            <NavLink href="/price-insights" ink={ink}>
              Price Insights
            </NavLink>
            <NavLink href="/blog" ink={ink}>
              Blog
            </NavLink>
            <NavLink href="/about" ink={ink}>
              About
            </NavLink>
            <NavLink href="/assist" ink={ink}>
              Truzo Assist
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            {ink ? (
              <button
                type="button"
                aria-label="Search homes"
                onClick={() => setSearchOpen(true)}
                className="grid size-12 place-items-center rounded-2xl border border-hairline-2 bg-white text-ink md:size-14"
              >
                <Search className="size-5" strokeWidth={1.7} />
              </button>
            ) : null}
            <GlassIconLink
              href={DESK_WHATSAPP}
              label="WhatsApp"
              className={cn("hidden sm:grid", ink && "border border-hairline-2 bg-white text-ink")}
            >
              <WhatsAppIcon />
            </GlassIconLink>
            <GlassIconLink href={DESK_TEL} label="Call" className={cn(ink && "border border-hairline-2 bg-white text-ink")}>
              <Phone className="size-5" strokeWidth={1.7} />
            </GlassIconLink>
            <div onClick={(event) => event.stopPropagation()}>
              <LoginMenu user={user} ink={ink} />
            </div>
            <GlassIconButton
              label="Open menu"
              className={cn("lg:hidden", ink && "border border-hairline-2 bg-white text-ink")}
              onClick={() => setMenuOpen(true)}
            >
              <Menu className="size-5" strokeWidth={1.7} />
            </GlassIconButton>
          </div>
        </div>
      </header>

      {menuOpen ? <MobileMenu user={user} onClose={() => setMenuOpen(false)} /> : null}
      <SearchOverlay open={searchOpen} suggestions={suggestions} onClose={() => setSearchOpen(false)} />
    </>
  );
}

function NavLink({ href, ink, children }: { href: string; ink: boolean; children: string }) {
  const pathname = usePathname();
  const active = pathname === href || (href === "/blog" && pathname.startsWith("/blog/"));
  return (
    <Link
      href={href}
      className={cn(
        "group relative text-[14px] font-semibold tracking-[0.06em]",
        active ? "text-gold-label" : ink ? "text-ink" : "text-white",
      )}
    >
      {children}
      <span
        className={cn(
          "absolute -bottom-1 left-0 h-0.5 bg-gold transition-[width] duration-300",
          active ? "w-full" : "w-0 group-hover:w-full",
        )}
      />
    </Link>
  );
}

export function NavDrop({
  label,
  open,
  ink,
  onOpen,
  onClose,
  children,
}: {
  label: string;
  open: boolean;
  ink: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const closeTimer = useRef<number | null>(null);
  const cancelClose = () => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  useEffect(() => () => cancelClose(), []);
  return (
    <div
      className="relative"
      onMouseEnter={() => {
        cancelClose();
        onOpen();
      }}
      onMouseLeave={() => {
        cancelClose();
        closeTimer.current = window.setTimeout(onClose, 250);
      }}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        className={cn("group relative inline-flex items-center gap-1 text-[14px] font-semibold tracking-[0.06em]", ink ? "text-ink" : "text-white")}
        aria-expanded={open}
        aria-controls={id}
        onClick={onOpen}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (open) onClose();
            else onOpen();
          }
        }}
      >
        {label}
        <ChevronDown className="size-4 text-gold" />
        <span className="absolute -bottom-1 left-0 h-px w-0 bg-gold transition-[width] duration-300 group-hover:w-full" />
      </button>
      {open ? (
        <div id={id} className="absolute left-0 top-full z-50 pt-3">
          <div className="rounded-2xl bg-white shadow-card">{children}</div>
        </div>
      ) : null}
    </div>
  );
}

export function DropColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-label">{title}</p>
      <ul className="mt-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="block rounded-lg px-1 py-2 text-sm text-ink hover:bg-page">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MobileMenu({ user, onClose }: { user: HeaderUser | null; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = panelRef.current;
    const focusable = node?.querySelectorAll<HTMLElement>("a, button");
    focusable?.[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const links = [
    ["/", "Deals for You"],
    ["/collections", "Collections"],
    ["/homes", "Buy"],
    ["/growing", "Growing Projects"],
    ["/ready-to-move", "Ready to Move"],
    ["/luxury", "Luxury"],
    ["/home-loans", "Home Loans"],
    ["/price-insights", "Price Insights"],
    ["/blog", "Blog"],
    ["/assist", "Truzo Assist"],
    ["/about", "About"],
    ...(user ? [[user.home, user.role === "BROKER" ? "Dashboard" : "My Truzo"] as const] : []),
  ] as const;

  return (
    <div ref={panelRef} className="fixed inset-0 z-[60] bg-night/96 px-6 py-8 text-white" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="flex items-center justify-between">
        <p className="font-display text-3xl">Truzo</p>
        <button type="button" aria-label="Close menu" onClick={onClose} className="grid size-12 place-items-center rounded-full bg-white/10">
          <X className="size-5" />
        </button>
      </div>
      <nav className="mt-10 flex flex-col gap-4">
        {links.map(([href, label]) => (
          <Link key={label} href={href} onClick={onClose} className="font-display text-4xl font-medium">
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-10 flex gap-3">
        <a href={DESK_WHATSAPP} className="rounded-full border border-white/40 px-5 py-3 text-sm">
          WhatsApp
        </a>
        <a href={DESK_TEL} className="rounded-full border border-white/40 px-5 py-3 text-sm">
          Call
        </a>
      </div>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M5 19.5 6.2 16A7.5 7.5 0 1 1 8.4 18.2L5 19.5Z" />
      <path d="M9.2 9.4c.3 1.8 1.8 3.4 3.7 3.8" />
    </svg>
  );
}

"use client";

import { Menu, Phone, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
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

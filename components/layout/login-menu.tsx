"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { logout } from "@/lib/auth-actions";
import type { HeaderUser } from "@/components/layout/buyer-header";
import { cn } from "@/lib/utils";

type Item = { id: string; label: string; hint?: string; href?: string; action?: "logout" };

export function LoginMenu({ user, ink }: { user: HeaderUser | null; ink: boolean }) {
  const router = useRouter();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [sheet, setSheet] = useState(false);

  const items: Item[] = user
    ? user.role === "BROKER"
      ? [
          { id: "dashboard", label: "Dashboard", href: "/partner/dashboard" },
          { id: "kyc", label: "Profile & KYC", href: "/partner/onboarding" },
          { id: "out", label: "Sign out", action: "logout" },
        ]
      : [
          { id: "home", label: "My Truzo", href: user.home },
          { id: "favourites", label: "Favourites", href: "/account/favourites" },
          { id: "out", label: "Sign out", action: "logout" },
        ]
    : [
        { id: "customer", label: "Login as customer", hint: "Buying a home", href: "/login" },
        { id: "partner", label: "Login as partner", hint: "Brokers & channel partners", href: "/partner/login" },
      ];

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const sync = () => setSheet(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = rootRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.focus();
  }, [open, active]);

  function choose(item: Item) {
    setOpen(false);
    if (item.action === "logout") {
      void logout();
      return;
    }
    if (item.href) router.push(item.href);
  }

  function onButtonKey(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setActive(0);
      setOpen(true);
    }
  }

  function onMenuKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => (value + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => (value - 1 + items.length) % items.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(items.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const item = items[active];
      if (item) choose(item);
    }
  }

  const firstName = user?.name.split(" ")[0] ?? "";

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          setActive(0);
          setOpen((value) => !value);
        }}
        onKeyDown={onButtonKey}
        aria-label={user ? `${firstName} account menu` : "Login"}
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold",
          user
            ? ink
              ? "border border-[#E8E0CC] bg-white text-[#17140E]"
              : "border border-white/70 text-white"
            : "bg-[#17140E] text-white",
        )}
      >
        {user ? (
          <>
            <span className="grid size-7 place-items-center rounded-full bg-[#C9A227] text-xs font-bold text-[#17140E]">
              {firstName.slice(0, 1)}
            </span>
            {firstName}
            <ChevronDown className="size-4" aria-hidden />
          </>
        ) : (
          <>
            Login
            <ChevronDown className="size-4" aria-hidden />
          </>
        )}
      </button>

      {open ? (
        <>
          {sheet ? <button type="button" aria-label="Close login menu" className="fixed inset-0 z-40 bg-[#17140E]/40" onClick={() => setOpen(false)} /> : null}
          <div
            id={menuId}
            role="menu"
            aria-label={user ? "Account" : "Login"}
            onKeyDown={onMenuKey}
            className={cn(
              "z-50 border border-[#E8E0CC] bg-white p-2 shadow-[0_16px_40px_rgba(23,20,14,0.12)]",
              sheet ? "fixed inset-x-0 bottom-0 rounded-t-[20px] p-4" : "absolute right-0 top-full mt-2 w-[260px] rounded-[14px]",
            )}
          >
            {items.map((item, index) => {
              const content = (
                <>
                  <span className="block text-sm font-semibold text-[#17140E]">{item.label}</span>
                  {item.hint ? <span className="mt-0.5 block text-xs text-[#5C564B]">{item.hint}</span> : null}
                </>
              );
              const className = cn(
                "block w-full rounded-xl px-3 py-2.5 text-left outline-none",
                index === active ? "bg-[#F6F3EC]" : "hover:bg-[#F6F3EC]",
              );
              if (item.href) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    role="menuitem"
                    data-index={index}
                    tabIndex={index === active ? 0 : -1}
                    className={className}
                    onClick={() => setOpen(false)}
                    onMouseEnter={() => setActive(index)}
                  >
                    {content}
                  </Link>
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  data-index={index}
                  tabIndex={index === active ? 0 : -1}
                  className={className}
                  onClick={() => choose(item)}
                  onMouseEnter={() => setActive(index)}
                >
                  {content}
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}

"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Bell, Heart, X } from "lucide-react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { CountdownChips } from "@/components/deals/countdown-chips";
import { remainingMs, useNow } from "@/components/deals/countdown";
import { Cover } from "@/components/home/cover";
import { EmptyState } from "@/components/ui/empty-state";
import { requestOtp } from "@/lib/auth-actions";
import { formatDealPrice, formatPriceOnwards } from "@/lib/format";
import { cn } from "@/lib/utils";

type Buyer = {
  signedIn: boolean;
  requireLogin: (action: () => void) => void;
  count: number;
  isSaved: (projectId: string) => boolean;
  isPending: (projectId: string) => boolean;
  toggle: (projectId: string, dealId: string | null) => void;
};

const BuyerContext = createContext<Buyer | null>(null);

export function useBuyer(): Pick<Buyer, "signedIn" | "requireLogin" | "count" | "isSaved"> {
  const buyer = useContext(BuyerContext);
  if (!buyer) throw new Error("useBuyer requires a BuyerProvider.");
  return {
    signedIn: buyer.signedIn,
    requireLogin: buyer.requireLogin,
    count: buyer.count,
    isSaved: buyer.isSaved,
  };
}

type ProviderProps = { signedIn: boolean; initial: string[]; children: ReactNode };

type Overlay = Map<string, { saved: boolean; settledAgainst: string | null }>;

export function BuyerProvider(props: ProviderProps) {
  return <BuyerState {...props} />;
}

function BuyerState({
  signedIn,
  initial,
  children,
  onSaved,
  onSignedIn,
}: ProviderProps & { onSaved?: (saved: boolean) => void; onSignedIn?: () => void }) {
  const router = useRouter();
  const [sessionReady, setSessionReady] = useState(signedIn);
  const [seenSignedIn, setSeenSignedIn] = useState(signedIn);
  if (seenSignedIn !== signedIn) {
    setSeenSignedIn(signedIn);
    setSessionReady(signedIn);
  }
  const authenticated = signedIn || sessionReady;
  const authenticatedRef = useRef(authenticated);
  const snapshot = `${signedIn ? "1" : "0"}:${initial.join("\u0000")}`;
  const snapshotRef = useRef(snapshot);
  const [seenSnapshot, setSeenSnapshot] = useState(snapshot);
  const [overlay, setOverlay] = useState<Overlay>(() => new Map());
  if (seenSnapshot !== snapshot) {
    setSeenSnapshot(snapshot);
    setOverlay((current) => {
      const next = new Map(current);
      for (const [id, entry] of current) {
        if (entry.settledAgainst !== null && entry.settledAgainst !== snapshot) next.delete(id);
      }
      return next;
    });
  }

  const saved = useMemo(() => {
    const ids = new Set(initial);
    overlay.forEach((entry, id) => {
      if (entry.saved) ids.add(id);
      else ids.delete(id);
    });
    return ids;
  }, [initial, overlay]);
  const savedRef = useRef(saved);
  useEffect(() => {
    authenticatedRef.current = authenticated;
    snapshotRef.current = snapshot;
    savedRef.current = saved;
  });
  const inflight = useRef(new Set<string>());
  const pendingActions = useRef<(() => void)[]>([]);
  const [loginOpen, setLoginOpen] = useState(false);

  const requireLogin = useCallback((action: () => void) => {
    if (authenticatedRef.current) {
      action();
      return;
    }
    pendingActions.current.push(action);
    setLoginOpen(true);
  }, []);

  const isSaved = useCallback((projectId: string) => saved.has(projectId), [saved]);
  const isPending = useCallback((projectId: string) => overlay.get(projectId)?.settledAgainst === null, [overlay]);

  const toggle = useCallback(
    (projectId: string, dealId: string | null) => {
      requireLogin(() => {
        if (inflight.current.has(projectId)) return;
        const next = !savedRef.current.has(projectId);
        inflight.current.add(projectId);
        setOverlay((current) => new Map(current).set(projectId, { saved: next, settledAgainst: null }));

        void (async () => {
          try {
            const response = await fetch("/api/favourites", {
              method: next ? "POST" : "DELETE",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ projectId, dealId }),
            });
            if (!response.ok) {
              const payload = (await response.json().catch(() => null)) as { error?: string } | null;
              throw new Error(payload?.error ?? "Could not update favourites.");
            }
            setOverlay((current) =>
              new Map(current).set(projectId, { saved: next, settledAgainst: snapshotRef.current }),
            );
            onSaved?.(next);
            router.refresh();
          } catch (error) {
            setOverlay((current) => {
              const copy = new Map(current);
              copy.delete(projectId);
              return copy;
            });
            toast.error(error instanceof Error ? error.message : "Could not update favourites. Please try again.");
          } finally {
            inflight.current.delete(projectId);
          }
        })();
      });
    },
    [onSaved, requireLogin, router],
  );

  const value = useMemo<Buyer>(
    () => ({ signedIn: authenticated, requireLogin, count: saved.size, isSaved, isPending, toggle }),
    [authenticated, requireLogin, saved.size, isSaved, isPending, toggle],
  );

  return (
    <BuyerContext.Provider value={value}>
      {children}
      {loginOpen ? (
        <LoginSheet
          onCancel={() => {
            pendingActions.current = [];
            setLoginOpen(false);
          }}
          onSuccess={() => {
            authenticatedRef.current = true;
            setSessionReady(true);
            setLoginOpen(false);
            const actions = pendingActions.current;
            pendingActions.current = [];
            onSignedIn?.();
            for (const action of actions) action();
            router.refresh();
          }}
        />
      ) : null}
    </BuyerContext.Provider>
  );
}

type ButtonProps = { projectId: string; dealId?: string | null; name: string; className?: string };

export function FavouriteButton({ signedIn = false, ...props }: ButtonProps & { signedIn?: boolean }) {
  const buyer = useContext(BuyerContext);
  if (!buyer) return <StandaloneFavourite {...props} signedIn={signedIn} />;
  return <FavouriteControl {...props} buyer={buyer} />;
}

function FavouriteControl({
  projectId,
  dealId,
  name,
  className,
  buyer,
}: ButtonProps & { buyer: Buyer }) {
  const saved = buyer.isSaved(projectId);
  const pending = buyer.isPending(projectId);
  return (
    <button
      type="button"
      aria-label={saved ? `Remove ${name} from favourites` : `Save ${name} to favourites`}
      aria-pressed={saved}
      aria-busy={pending}
      aria-disabled={pending}
      className={cn(
        "inline-grid size-7 shrink-0 cursor-pointer place-items-center rounded-full bg-white shadow-sm transition-colors hover:text-terracotta-500",
        "text-terracotta",
        className,
      )}
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        buyer.toggle(projectId, dealId ?? null);
      }}
    >
      <Heart aria-hidden className="size-4" fill={saved ? "currentColor" : "none"} />
    </button>
  );
}

// Project detail quick views can open outside the homepage's BuyerProvider.
function StandaloneFavourite({ signedIn, ...props }: ButtonProps & { signedIn: boolean }) {
  const [known, setKnown] = useState<boolean | null>(signedIn ? null : false);
  const [session, setSession] = useState(signedIn);
  const [seenSignedIn, setSeenSignedIn] = useState(signedIn);
  if (seenSignedIn !== signedIn) {
    setSeenSignedIn(signedIn);
    setSession(signedIn);
    if (!signedIn) setKnown(false);
  }
  const { projectId } = props;

  useEffect(() => {
    if (!session) return;
    const controller = new AbortController();
    void fetch("/api/favourites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ action: "status", projectId }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const payload = (await response.json()) as { saved?: boolean };
        setKnown(Boolean(payload.saved));
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setKnown(false);
          toast.error("Could not load favourites.");
        }
      });
    return () => controller.abort();
  }, [projectId, session]);

  if (session && known === null) return <span className={cn("inline-block size-7 shrink-0", props.className)} aria-busy="true" />;
  return (
    <BuyerState
      signedIn={session}
      initial={known ? [projectId] : []}
      onSaved={setKnown}
      onSignedIn={() => setSession(true)}
    >
      <FavouriteButton {...props} />
    </BuyerState>
  );
}

function LoginSheet({ onCancel, onSuccess }: { onCancel: () => void; onSuccess: () => void }) {
  const [phone, setPhone] = useState("+91 90000 01234");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      if (!sent) {
        const result = await requestOtp(phone);
        if (result.ok) setSent(true);
        else setError(result.error);
        return;
      }
      const result = await signIn("credentials", { identifier: phone, otp, redirect: false });
      if (!result?.ok || result.error) {
        setError("That OTP is incorrect or has expired. Try again or request a new one.");
        return;
      }
    } catch {
      setError("Could not sign in. Please try again.");
      return;
    } finally {
      setPending(false);
    }
    onSuccess();
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !pending) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-night/50" />
        <Dialog.Content
          data-buyer-login
          className="fixed inset-x-0 bottom-0 z-[111] max-h-[96dvh] overflow-y-auto rounded-t-3xl bg-white p-6 text-ink shadow-soft sm:inset-y-0 sm:left-auto sm:max-h-none sm:w-96 sm:rounded-none sm:pt-12"
          onClick={(event) => event.stopPropagation()}
        >
          <Dialog.Close
            disabled={pending}
            aria-label="Close sign in"
            className="absolute right-4 top-4 grid size-9 place-items-center rounded-full hover:bg-deal-page"
          >
            <X className="size-5" />
          </Dialog.Close>
          <Dialog.Title className="pr-10 text-2xl font-bold">Sign in to Truzo</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-muted">
            {sent ? `Enter the code for ${phone}.` : "Use your buyer mobile number to continue where you left off."}
          </Dialog.Description>
          <form onSubmit={submit} className="mt-6 space-y-4 text-sm">
            {sent ? (
              <>
                <label className="block font-semibold">
                  One-time password
                  <input
                    autoFocus
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    className="mt-2 h-12 w-full rounded-xl border border-hairline-2 px-4 text-lg tracking-[0.3em]"
                    value={otp}
                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                </label>
                <p className="text-muted">
                  Demo OTP: <strong>123456</strong>
                </p>
                <button
                  type="button"
                  disabled={pending}
                  className="font-semibold text-savings underline"
                  onClick={() => {
                    setSent(false);
                    setOtp("");
                    setError("");
                  }}
                >
                  Change number or request a new code
                </button>
              </>
            ) : (
              <label className="block font-semibold">
                Mobile number
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  maxLength={20}
                  className="mt-2 h-12 w-full rounded-xl border border-hairline-2 px-4"
                  value={phone}
                  disabled={pending}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </label>
            )}
            {error ? (
              <p role="alert" className="text-savings">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={pending || (sent && otp.length !== 6)}
              className="h-12 w-full rounded-xl bg-night font-bold text-white disabled:opacity-50"
            >
              {pending ? "Please wait…" : sent ? "Verify and continue" : "Send OTP"}
            </button>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export type FavouriteCardData = {
  id: string;
  projectId: string;
  dealId: string | null;
  liveDealId: string | null;
  savedPrice: number;
  currentPrice: number;
  priceDropped: boolean;
  endingSoon: boolean;
  dealLive: boolean;
  endsAt: string | null;
  name: string;
  href: string;
  developer: string;
  locality: string;
  city: string;
  imageUrl: string;
};

export function FavouritesGrid({ favourites }: { favourites: FavouriteCardData[] }) {
  const buyer = useContext(BuyerContext);
  const visible = favourites.filter((item) => buyer?.isSaved(item.projectId) ?? true);
  if (visible.length === 0) {
    return (
      <div className="mt-6">
        <EmptyState
          title="No favourites yet"
          body="Tap the heart on a deal or project and it will wait here."
          action={
            <Link
              href="/"
              className="inline-flex h-11 items-center rounded-xl bg-terracotta-700 px-4 text-sm font-semibold text-white"
            >
              See deals
            </Link>
          }
        />
      </div>
    );
  }
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {visible.map((item) => (
        <FavouriteCard key={item.id} item={item} />
      ))}
    </div>
  );
}

function FavouriteCard({ item }: { item: FavouriteCardData }) {
  const now = useNow();
  const left = item.endsAt ? remainingMs(item.endsAt, now) : 0;
  const live = item.dealLive && item.endsAt !== null && left > 0;
  const endingSoon = live && left <= 86_400_000;
  return (
    <article className="overflow-hidden rounded-2xl bg-white ring-1 ring-sand-100">
      <div className="relative aspect-[16/10] bg-deal-page">
        <Link href={item.href} className="absolute inset-0" aria-label={`View ${item.name}`}>
          <Cover src={item.imageUrl} alt={item.name} sizes="(min-width: 1280px) 28vw, (min-width: 640px) 45vw, 92vw" />
        </Link>
        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap gap-1.5">
          {item.priceDropped && live ? (
            <span className="rounded bg-terracotta-500 px-2 py-1 text-[11px] font-extrabold uppercase tracking-[0.04em] text-white">
              Price dropped
            </span>
          ) : null}
          {endingSoon ? (
            <span className="rounded bg-white/95 px-2 py-1 text-[11px] font-extrabold uppercase tracking-[0.04em] text-savings">
              Ends within 24h
            </span>
          ) : null}
        </div>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-2xl leading-7 text-pine-900">
              <Link href={item.href} className="hover:underline">
                {item.name}
              </Link>
            </h2>
            <p className="text-sm text-ink-500">{item.developer}</p>
            <p className="text-sm">
              {item.locality}, {item.city}
            </p>
          </div>
          <FavouriteButton
            projectId={item.projectId}
            dealId={item.liveDealId ?? item.dealId}
            name={item.name}
            className="ring-1 ring-hairline"
          />
        </div>
        <div className="mt-3">
          {item.priceDropped && live ? (
            <p className="text-sm text-muted line-through">{formatDealPrice(item.savedPrice)}</p>
          ) : null}
          <p className="font-display text-2xl text-pine-900">
            {live ? formatDealPrice(item.currentPrice) : formatPriceOnwards(item.currentPrice)}
          </p>
          {item.priceDropped && live ? (
            <p className="mt-1 text-sm font-semibold text-terracotta-700">
              {formatDealPrice(item.savedPrice - item.currentPrice)} less than when you saved it
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">Saved at {formatDealPrice(item.savedPrice)}</p>
          )}
        </div>
        <div className="mt-3 text-sm font-semibold text-ink">
          {live && item.endsAt ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              Ends in <CountdownChips iso={item.endsAt} highlight={endingSoon} />
            </span>
          ) : (
            <span className="text-muted-2">{item.dealId ? "Deal ended" : "Project"}</span>
          )}
        </div>
        <Link
          href={item.href}
          className="mt-4 inline-flex h-11 items-center rounded-xl bg-pine-900 px-4 text-sm font-semibold text-white"
        >
          View details
        </Link>
      </div>
    </article>
  );
}

export type FavouriteNotice = {
  id: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  read: boolean;
};

export function FavouriteNotifications({ alerts }: { alerts: FavouriteNotice[] }) {
  return (
    <section className="mt-6 rounded-2xl border border-hairline bg-ivory-50 p-4" aria-labelledby="favourite-alerts">
      <h2 id="favourite-alerts" className="flex items-center gap-2 text-sm font-extrabold text-ink">
        <Bell className="size-4 text-terracotta-500" aria-hidden />
        Favourite alerts
      </h2>
      {alerts.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Price drops and deals ending within 24 hours will show here.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {alerts.map((alert) => (
            <li key={alert.id}>
              <Link
                href={alert.href}
                className="block rounded-xl bg-white px-3 py-2 ring-1 ring-sand-100 hover:ring-terracotta-500/50"
              >
                <span className="block text-sm font-bold text-terracotta-700">{alert.title}</span>
                <span className="mt-0.5 block text-sm text-ink-soft">{alert.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

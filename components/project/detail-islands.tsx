"use client";

import { Check, GitCompare, Heart, MessageCircle, Phone, Share2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { DealClock } from "@/components/deals/countdown";
import { Cover } from "@/components/home/cover";
import { STATUS_LABEL } from "@/components/ui/badge";
import { DESK_TEL } from "@/lib/contact";
import { formatArea, formatDealPrice, formatProjectPrice } from "@/lib/format";
import { downloadPriceSheet, rememberProjectView, requestPriceSheetOtp } from "@/lib/project-actions";
import type { ProjectDetail } from "@/lib/project-detail";
import { toggleShortlist } from "@/lib/shortlist-action";
import { cn } from "@/lib/utils";

const COMPARE_KEY = "apnaghar-compare";
const DealQuickView = dynamic(() => import("@/components/deals/quick-view").then((mod) => mod.DealQuickView));

function sectionOffset() {
  const barHeight = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--assist-bar-h")) || 0;
  return (window.innerWidth < 768 ? 124 : 132) + barHeight;
}

function scrollToSection(id: string) {
  const node = document.getElementById(id);
  if (!node) return;
  const target = () => Math.max(0, node.getBoundingClientRect().top + window.scrollY - sectionOffset());
  window.scrollTo({ top: target(), behavior: "smooth" });
  const settle = () => {
    const next = target();
    if (Math.abs(window.scrollY - next) > 6) window.scrollTo({ top: next, behavior: "instant" });
  };
  window.setTimeout(settle, 480);
  window.setTimeout(settle, 980);
}

export function RememberView({ projectId }: { projectId: string }) {
  useEffect(() => {
    void rememberProjectView(projectId);
  }, [projectId]);
  return null;
}

export function PriceCard({
  project,
  signedIn,
  serverNow,
}: {
  project: ProjectDetail;
  signedIn: boolean;
  serverNow: number;
}) {
  const wa = project.expert?.phone ? `https://wa.me/${project.expert.phone.replace("+", "")}` : "https://wa.me/919000000001";
  const gift = project.gifts?.total ?? 0;
  return (
    <DealClock serverNow={serverNow}>
      <aside className="rounded-[20px] border border-deal-border bg-white p-6 shadow-card md:p-8 lg:sticky" style={{ top: "calc(96px + var(--assist-bar-h, 0px))" }}>
        <StatusPill status={project.status} />
        <p className="mt-4 font-display text-[40px] font-semibold leading-none text-ink md:text-[48px]">{formatProjectPrice(project.priceMin)}</p>
        <p className="mt-1 text-[16px] text-ink-soft">Onwards</p>
        <p className="mt-2 text-[13px] text-muted">(All-inclusive price on request · indicative)</p>
        {project.deal ? <DealQuickView deal={project.deal} signedIn={signedIn} variant="page" /> : null}
        {gift > 0 ? <p className="mt-2 text-sm font-semibold text-gold-label">Gifts worth up to {formatDealPrice(gift)} with this home</p> : null}
        <div className="mt-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-enquiry", { detail: { locality: project.locality, projectSlug: project.slug } }))}
            className="inline-flex h-14 items-center justify-center rounded-full bg-night text-[13px] font-bold uppercase tracking-[0.16em] text-white"
          >
            Enquire now
          </button>
          <a
            href="#visit"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection("visit");
            }}
            className="inline-flex h-14 items-center justify-center rounded-full border border-gold-line text-[13px] font-bold uppercase tracking-[0.16em] text-ink"
          >
            Book site visit
          </a>
          <a href={wa} className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-gold-line text-[13px] font-bold uppercase tracking-[0.16em] text-ink">
            <MessageCircle className="size-4" />
            Talk on WhatsApp
          </a>
        </div>
        {project.expert ? (
          <div className="mt-5 border-t border-hairline pt-5">
            <div className="flex items-center gap-3">
              <div className="relative size-12 overflow-hidden rounded-full bg-page">
                <Cover src={project.expert.photoUrl ?? "/media/fallback-home.svg"} alt={project.expert.name} sizes="48px" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted">Your ApnaGhar expert for {project.locality}</p>
                <p className="font-semibold text-ink">{project.expert.name}</p>
                <p className="text-xs text-muted">
                  ★ {project.expert.rating.toFixed(1)} · {project.expert.languages.slice(0, 2).join(", ")}
                </p>
              </div>
              <div className="ml-auto flex gap-2">
                <a href={wa} aria-label="Chat with expert" className="grid size-10 place-items-center rounded-full border border-gold-line">
                  <MessageCircle className="size-4" />
                </a>
                <a href={project.expert.phone ? `tel:${project.expert.phone}` : DESK_TEL} aria-label="Call expert" className="grid size-10 place-items-center rounded-full border border-gold-line">
                  <Phone className="size-4" />
                </a>
              </div>
            </div>
          </div>
        ) : null}
        {project.rera ? (
          <p className="mt-4 flex items-center gap-2 text-sm text-rera">
            <Check className="size-4" />
            RERA {project.rera.reraNumber}
          </p>
        ) : null}
      </aside>
    </DealClock>
  );
}

export function TitleActions({ project, saved }: { project: ProjectDetail; saved: boolean }) {
  const [hearted, setHearted] = useState(saved);
  const compared = useSyncExternalStore(subscribeCompare, () => compareSnapshot(project.slug), () => false);
  const router = useRouter();
  return (
    <div className="flex gap-2">
      <IconBtn
        label="Share"
        onClick={async () => {
          const url = window.location.href;
          if (navigator.share) await navigator.share({ title: project.name, url });
          else await navigator.clipboard.writeText(url);
        }}
      >
        <Share2 className="size-4" />
      </IconBtn>
      <IconBtn
        label={hearted ? "Remove from saved" : "Save"}
        pressed={hearted}
        onClick={async () => {
          const result = await toggleShortlist(project.slug);
          if (!result.ok) {
            router.push(`/login?callbackUrl=/projects/${project.slug}`);
            return;
          }
          setHearted(result.saved);
        }}
      >
        <Heart className={cn("size-4", hearted && "fill-gold text-gold")} />
      </IconBtn>
      <IconBtn
        label="Compare"
        pressed={compared}
        onClick={() => {
          const raw = window.localStorage.getItem(COMPARE_KEY);
          const list = raw ? ((JSON.parse(raw) as unknown) as string[]) : [];
          const next = list.includes(project.slug) ? list.filter((item) => item !== project.slug) : [...list, project.slug].slice(-3);
          window.localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
          window.dispatchEvent(new Event("apnaghar-compare"));
        }}
      >
        <GitCompare className="size-4" />
      </IconBtn>
    </div>
  );
}

export function ClampBlock({ heading, text }: { heading: string; text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-5">
      {heading ? <h2 className="font-display text-[30px] font-medium text-ink">{heading}</h2> : null}
      <div className={cn("relative mt-3 text-[16px] leading-7 text-muted", !open && "line-clamp-3")}>
        {text.split("\n\n").map((para) => (
          <p key={para} className="mb-3 last:mb-0">
            {para}
          </p>
        ))}
        {!open ? <span className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-page to-transparent" /> : null}
      </div>
      <button type="button" onClick={() => setOpen((value) => !value)} className="mt-2 text-[12px] font-bold uppercase tracking-[0.16em] text-gold-label">
        {open ? "Read less" : "Read more"}
      </button>
    </div>
  );
}

export function SectionTabs({ tabs }: { tabs: { id: string; label: string }[] }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "overview");
  const tabKey = useMemo(() => tabs.map((tab) => tab.id).join(","), [tabs]);

  useEffect(() => {
    const ids = tabKey.split(",").filter(Boolean);
    let frame = 0;
    const update = () => {
      frame = 0;
      const offset = sectionOffset() + 8;
      let current = ids[0] ?? "overview";
      for (const id of ids) {
        const node = document.getElementById(id);
        if (!node) continue;
        if (node.getBoundingClientRect().top - offset <= 0) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [tabKey]);

  useEffect(() => {
    const tab = document.querySelector<HTMLElement>(`[data-tab="${active}"]`);
    const scroller = tab?.parentElement;
    if (!tab || !scroller) return;
    const left = tab.offsetLeft - scroller.clientWidth / 2 + tab.clientWidth / 2;
    scroller.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [active]);

  function scrollTo(id: string) {
    scrollToSection(id);
  }

  return (
    <div className="sticky z-30 mt-8 border-b border-hairline bg-page/90 backdrop-blur" style={{ top: "calc(72px + var(--assist-bar-h, 0px))" }}>
      <div className="mx-auto flex max-w-[1320px] gap-5 overflow-x-auto px-5 md:px-12">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-tab={tab.id}
            onClick={() => {
              setActive(tab.id);
              scrollTo(tab.id);
            }}
            className={cn(
              "shrink-0 border-b-2 py-3 text-[14px] font-semibold",
              active === tab.id ? "border-gold text-ink" : "border-transparent text-muted",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function FloorPlans({ project }: { project: ProjectDetail }) {
  const bhks = [...new Set(project.configurations.map((item) => item.bhk))];
  const [bhk, setBhk] = useState(bhks[0] ?? 2);
  const [zoom, setZoom] = useState<string | null>(null);
  const [otpOpen, setOtpOpen] = useState(false);
  const plans = project.configurations.filter((item) => item.bhk === bhk);
  return (
    <div>
      <div className="flex gap-2">
        {bhks.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setBhk(value)}
            className={cn("rounded-full px-4 py-2 text-sm font-semibold", bhk === value ? "bg-night text-white" : "border border-gold-line")}
          >
            {value} BHK
          </button>
        ))}
      </div>
      <div className="mt-5 grid gap-5">
        {plans.map((plan) => (
          <article key={plan.id} className="grid gap-5 md:grid-cols-[280px_1fr]">
            <button type="button" onClick={() => setZoom(plan.floorPlanUrl)} className="relative aspect-[4/3] overflow-hidden rounded-[12px] bg-page">
              <Cover src={plan.floorPlanUrl} alt={`${plan.label} floor plan`} sizes="280px" />
            </button>
            <div>
              <h3 className="font-display text-3xl text-ink">{plan.label}</h3>
              <p className="mt-2 text-sm text-muted">
                Carpet {formatArea(plan.carpetArea)} · Built-up {formatArea(plan.builtUpArea)} · Super {formatArea(plan.superArea)}
              </p>
              <p className="mt-2 font-display text-3xl text-gold-text">{formatProjectPrice(plan.basePrice)}</p>
              <button
                type="button"
                onClick={() => setOtpOpen(true)}
                className="mt-4 inline-flex h-12 items-center rounded-full bg-night px-5 text-[12px] font-bold uppercase tracking-[0.14em] text-white"
              >
                Get price sheet
              </button>
            </div>
          </article>
        ))}
      </div>
      {zoom ? (
        <button type="button" className="fixed inset-0 z-[90] grid place-items-center bg-[rgba(23,20,14,.88)] p-6" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="Floor plan" width={1200} height={800} className="max-h-[90vh] max-w-full rounded-[12px] bg-white" />
        </button>
      ) : null}
      {otpOpen ? <PriceSheetGate slug={project.slug} onClose={() => setOtpOpen(false)} /> : null}
    </div>
  );
}

export function VisitCard({ project, tel }: { project: ProjectDetail; tel: string }) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const photos = project.media.filter((item) => item.type === "PHOTO");
  return (
    <div className="rounded-[16px] border border-deal-border p-4">
      <div className="relative mb-4 aspect-[16/8] overflow-hidden rounded-[12px]">
        <Cover src={photos[1]?.url ?? photos[0]?.url ?? "/media/fallback-home.svg"} alt="" sizes="420px" />
      </div>
      <h3 className="font-display text-2xl text-ink">Book a site visit / consultation</h3>
      <p className="mt-1 text-sm text-muted">An expert for {project.locality} will confirm the slot.</p>
      {status === "saved" ? (
        <p className="mt-4 text-sm text-ink">Visit requested. Your expert will confirm the time.</p>
      ) : (
        <form
          className="mt-4 grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            setStatus("saving");
            const { bookProjectVisit } = await import("@/lib/project-actions");
            const result = await bookProjectVisit({
              slug: project.slug,
              name: String(form.get("name") ?? ""),
              phone: String(form.get("phone") ?? ""),
              email: String(form.get("email") ?? ""),
              date: String(form.get("date") ?? ""),
              slot: String(form.get("slot") ?? ""),
              mode: String(form.get("mode") ?? "IN_PERSON") === "VIDEO" ? "VIDEO" : "IN_PERSON",
            });
            if (!result.ok) {
              setStatus("error");
              setError(result.error);
              return;
            }
            setStatus("saved");
          }}
        >
          <label className="grid gap-1 text-sm font-semibold text-ink">
            Full name
            <input name="name" required placeholder="Full name" className="h-12 rounded-2xl border border-hairline px-4 font-normal" />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-ink">
            Mobile
            <input name="phone" required placeholder="Mobile" className="h-12 rounded-2xl border border-hairline px-4 font-normal" />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-ink">
            Email
            <input name="email" type="email" required placeholder="Email" className="h-12 rounded-2xl border border-hairline px-4 font-normal" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-sm font-semibold text-ink">
              Preferred date
              <input name="date" type="date" required className="h-12 rounded-2xl border border-hairline px-4 font-normal" />
            </label>
            <label className="grid gap-1 text-sm font-semibold text-ink">
              Time slot
              <select name="slot" required className="h-12 rounded-2xl border border-hairline px-4 font-normal">
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
              </select>
            </label>
          </div>
          <div className="flex gap-3 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="mode" value="IN_PERSON" defaultChecked /> In-person
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="mode" value="VIDEO" /> Video
            </label>
          </div>
          {status === "error" ? <p className="text-sm text-savings">{error}</p> : null}
          <button type="submit" className="inline-flex h-14 items-center justify-center rounded-full bg-night text-[13px] font-bold uppercase tracking-[0.16em] text-white">
            Submit
          </button>
          <a href={tel} className="inline-flex h-14 items-center justify-center rounded-full border border-gold-line text-[13px] font-bold uppercase tracking-[0.16em] text-ink">
            Call now
          </a>
        </form>
      )}
    </div>
  );
}

export function MobileBar({ project }: { project: ProjectDetail }) {
  const wa = project.expert?.phone ? `https://wa.me/${project.expert.phone.replace("+", "")}` : "https://wa.me/919000000001";
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-hairline bg-page/95 px-4 py-3 backdrop-blur md:hidden">
      <p className="min-w-0 flex-1">
        <span className="block font-display text-xl font-semibold text-gold-text">{formatProjectPrice(project.priceMin).replace(" Lakh", " L").replace(" Crore", " Cr")}</span>
        <span className="text-xs text-muted">onwards</span>
      </p>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new CustomEvent("open-enquiry", { detail: { locality: project.locality, projectSlug: project.slug } }))}
        className="inline-flex h-12 items-center rounded-full bg-night px-5 text-[12px] font-bold uppercase tracking-[0.14em] text-white"
      >
        Enquire
      </button>
      <a href={wa} aria-label="WhatsApp" className="grid size-12 place-items-center rounded-full border border-gold-line bg-white text-ink">
        <MessageCircle className="size-5" />
      </a>
    </div>
  );
}

function PriceSheetGate({ slug, onClose }: { slug: string; onClose: () => void }) {
  const [phone, setPhone] = useState("+91 90000 01234");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-[rgba(23,20,14,.45)] p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-[20px] bg-white p-6" onClick={(event) => event.stopPropagation()}>
        <h3 className="font-display text-3xl text-ink">Get price sheet</h3>
        <label className="mt-4 block text-sm font-semibold">
          Mobile
          <input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-2 h-12 w-full rounded-2xl border border-hairline px-4" />
        </label>
        {sent ? (
          <label className="mt-4 block text-sm font-semibold">
            OTP
            <input value={otp} onChange={(event) => setOtp(event.target.value)} className="mt-2 h-12 w-full rounded-2xl border border-hairline px-4" />
            <span className="mt-1 block text-xs font-normal text-muted">Demo OTP is 123456.</span>
          </label>
        ) : null}
        {error ? <p className="mt-3 text-sm text-savings">{error}</p> : null}
        <button
          type="button"
          className="mt-5 inline-flex h-12 w-full items-center justify-center rounded-full bg-night text-[12px] font-bold uppercase tracking-[0.14em] text-white"
          onClick={async () => {
            if (!sent) {
              const result = await requestPriceSheetOtp(phone);
              if (!result.ok) setError(result.error);
              else setSent(true);
              return;
            }
            const result = await downloadPriceSheet(slug, phone, otp);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            const blob = new Blob([result.csv], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = result.filename;
            link.click();
            URL.revokeObjectURL(url);
            onClose();
          }}
        >
          {sent ? "Download" : "Send OTP"}
        </button>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: ProjectDetail["status"] }) {
  const tone =
    status === "READY_TO_MOVE"
      ? "bg-[#E8F3EA] text-[#2F6B3A]"
      : status === "NEW_LAUNCH"
        ? "bg-gold-soft text-night"
        : "bg-page text-ink";
  return <span className={cn("inline-flex rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em]", tone)}>{STATUS_LABEL[status]}</span>;
}

function IconBtn({
  label,
  onClick,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full border border-gold-line bg-white text-ink"
    >
      {children}
    </button>
  );
}

function subscribeCompare(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("apnaghar-compare", onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("apnaghar-compare", onStoreChange);
  };
}

function compareSnapshot(slug: string): boolean {
  try {
    const list = JSON.parse(window.localStorage.getItem(COMPARE_KEY) ?? "[]") as unknown;
    return Array.isArray(list) && list.includes(slug);
  } catch {
    return false;
  }
}

"use client";

import { Info } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Countdown, DealClock } from "@/components/deals/countdown";
import { Reveal } from "@/components/motion/reveal";
import { ProjectCard } from "@/components/property/project-card";
import { FaqAccordion } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { CheckboxField } from "@/components/ui/checkbox";
import { DataTable } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { Hairline } from "@/components/ui/hairline";
import { Hint } from "@/components/ui/tooltip";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Menu } from "@/components/ui/dropdown-menu";
import { Modal } from "@/components/ui/dialog";
import { ProgressBar } from "@/components/ui/progress";
import { RangeSlider } from "@/components/ui/slider";
import { SelectField } from "@/components/ui/select";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { TabContent, TabList, TabTrigger, TabsRoot } from "@/components/ui/tabs";
import { formatINR } from "@/lib/format";
import type { ProjectCardData } from "@/lib/project-view";

const colors = [
  ["pine-900", "#0F2A2E", "bg-pine-900"],
  ["pine-700", "#1E4A4F", "bg-pine-700"],
  ["ivory-50", "#F7F4EE", "bg-ivory-50"],
  ["sand-100", "#EFE8DC", "bg-sand-100"],
  ["gold-500", "#B8945A", "bg-gold-500"],
  ["gold-300", "#D9C29A", "bg-gold-300"],
  ["sage-400", "#8FA89B", "bg-sage-400"],
  ["terracotta-500", "#C2643F", "bg-terracotta-500"],
  ["ink-900", "#1C1C1A", "bg-ink-900"],
  ["ink-500", "#6B6B66", "bg-ink-500"],
] as const;

export function DesignKit({
  cards,
  serverNow,
  dealEndsAt,
}: {
  cards: ProjectCardData[];
  serverNow: number;
  dealEndsAt: string;
}) {
  const [city, setCity] = useState("delhi");
  const [budget, setBudget] = useState(15000000);
  const [saved, setSaved] = useState<string[]>([]);
  const [compared, setCompared] = useState<string[]>([]);
  const [agreed, setAgreed] = useState(false);

  function toggle(list: string[], slug: string, limit?: number) {
    if (list.includes(slug)) return list.filter((item) => item !== slug);
    if (limit && list.length >= limit) {
      toast("You can compare up to 4 homes.");
      return list;
    }
    return [...list, slug];
  }

  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-12 sm:px-6">
      <Reveal>
        <p className="text-xs font-semibold tracking-[0.22em] text-pine-700">DESIGN SYSTEM</p>
        <h1 className="mt-3 font-display text-5xl text-pine-900 sm:text-6xl">Quiet luxury</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-ink-500">
          Pine, ivory, and a single line of gold. Terracotta appears only when a deal is speaking.
        </p>
        <p className="mt-3 font-devanagari text-lg text-pine-700">ध्यान से चुना हुआ।</p>
      </Reveal>

      <section className="space-y-4">
        <h2 className="font-display text-3xl text-pine-900">Colour</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {colors.map(([name, hex, swatch]) => (
            <div key={name} className="overflow-hidden rounded-2xl ring-1 ring-gold-500/30">
              <div className={`h-16 ${swatch}`} />
              <div className="bg-white px-3 py-2">
                <p className="text-sm font-medium text-pine-900">{name}</p>
                <p className="text-xs text-ink-500">{hex}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Hairline />

      <section className="space-y-4">
        <h2 className="font-display text-3xl text-pine-900">Type</h2>
        <p className="font-display text-5xl text-pine-900">Chosen with care.</p>
        <p className="max-w-xl text-base leading-7 text-ink-900">
          Manrope carries the interface. Cormorant carries names and prices. {formatINR(12500000)} reads as a
          promise, not a spreadsheet.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-3xl text-pine-900">Buttons</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Talk to an expert</Button>
          <Button variant="secondary">Shortlist</Button>
          <Button variant="outline">Compare</Button>
          <Button variant="deal">Claim this deal</Button>
          <Button variant="ghost">Cancel</Button>
          <Button size="sm">Small</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-3xl text-pine-900">Badges</h2>
        <div className="flex flex-wrap gap-2">
          <Badge>New Launch</Badge>
          <Badge tone="outline">Under Construction</Badge>
          <Badge tone="sage">Ready to Move</Badge>
          <Badge tone="gold">Luxury</Badge>
          <Badge tone="deal">Deal</Badge>
          <DealClock serverNow={serverNow}>
            <Countdown iso={dealEndsAt} className="text-sm font-semibold text-terracotta-700" />
          </DealClock>
          <Badge tone="outline">RERA</Badge>
          <Badge tone="muted">Ended</Badge>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-3xl text-pine-900">Project cards</h2>
        {cards.length === 0 ? (
          <EmptyState
            title="No projects yet"
            body="Run npm run seed:reset. Featured homes from the database will appear here."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {cards.map((card) => (
              <ProjectCard
                key={card.slug}
                data={card}
                saved={saved.includes(card.slug)}
                compared={compared.includes(card.slug)}
                onSave={() => setSaved((current) => toggle(current, card.slug))}
                onCompare={() => setCompared((current) => toggle(current, card.slug, 4))}
              />
            ))}
          </div>
        )}
        {compared.length > 0 ? (
          <div className="sticky bottom-4 flex items-center justify-between rounded-2xl bg-pine-900 px-4 py-3 text-ivory-50 shadow-soft">
            <span className="text-sm">Compare {compared.length} of 4</span>
            <Button variant="secondary" size="sm" onClick={() => toast("Compare holds up to 4 homes.")}>
              Review
            </Button>
          </div>
        ) : null}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardBody className="space-y-4">
            <h2 className="font-display text-3xl text-pine-900">Fields</h2>
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" placeholder="Aditi Mehra" />
            </div>
            <Textarea placeholder="Tell us the locality you have in mind." />
            <SelectField
              id="city"
              label="City"
              value={city}
              placeholder="Choose a city"
              onValueChange={setCity}
              options={[
                { value: "delhi", label: "Delhi" },
                { value: "gurugram", label: "Gurugram" },
                { value: "noida", label: "Noida" },
                { value: "ghaziabad", label: "Ghaziabad" },
              ]}
            />
            <RangeSlider
              label="Budget"
              min={5000000}
              max={50000000}
              step={500000}
              value={budget}
              onValueChange={setBudget}
              format={formatINR}
            />
            <CheckboxField id="consent" label="Send me deal alerts on WhatsApp" checked={agreed} onCheckedChange={setAgreed} />
            <ProgressBar value={62} label="Construction" />
          </CardBody>
        </Card>

        <div className="space-y-6">
          <TabsRoot defaultValue="overview">
            <TabList>
              <TabTrigger value="overview">Overview</TabTrigger>
              <TabTrigger value="plans">Floor plans</TabTrigger>
              <TabTrigger value="rera">RERA</TabTrigger>
            </TabList>
            <TabContent value="overview">Key facts, a calm description, and the highlights that matter.</TabContent>
            <TabContent value="plans">Carpet, built-up, and super area, with an all-inclusive price.</TabContent>
            <TabContent value="rera">Registration number, promoter, and the date we last checked.</TabContent>
          </TabsRoot>
          <FaqAccordion
            items={[
              {
                question: "When can I visit?",
                answer: "Your locality expert confirms a slot. In-person or a video tour.",
              },
              {
                question: "What does the price include?",
                answer: "Base price, parking, club, GST where it applies, and an estimate of stamp duty.",
              },
            ]}
          />
          <div className="flex flex-wrap gap-3">
            <Modal
              trigger={<Button variant="outline">Open modal</Button>}
              title="Price sheet"
              description="In the product this step asks for a one-time OTP."
            >
              <p className="text-sm leading-6 text-ink-500">
                Effective value is the deal price, minus waived charges, minus the gift.
              </p>
            </Modal>
            <Sheet trigger={<Button variant="secondary">Open sheet</Button>} title="Filters">
              <p className="text-sm leading-6 text-ink-500">On a phone, filters live in a bottom sheet. This panel is the same idea.</p>
            </Sheet>
            <Menu
              trigger={<Button variant="ghost">Menu</Button>}
              items={[
                { label: "Share", onSelect: () => toast("Link copied to your clipboard.") },
                { label: "Shortlist", onSelect: () => toast("Saved to your shortlist.") },
              ]}
            />
            <Button variant="deal" onClick={() => toast.success("Deal alert saved.")}>
              Show toast
            </Button>
            <Hint label="Deal price minus waived charges minus the gift.">
              <button type="button" className="inline-flex items-center gap-1 text-sm text-pine-900" aria-label="Effective value details">
                <Info className="size-4 text-gold-500" />
                Effective value
              </button>
            </Hint>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-3xl text-pine-900">Table</h2>
        <DataTable
          columns={["Bank", "Rate from", "EMI"]}
          rows={[
            ["SBI", "8.10%", formatINR(43391)],
            ["HDFC Bank", "8.35%", formatINR(44820)],
          ]}
        />
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-3xl text-pine-900">Skeleton and empty</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <EmptyState title="Nothing in this shortlist" body="Homes you save will wait here, with the price you saw." />
      </section>
    </div>
  );
}

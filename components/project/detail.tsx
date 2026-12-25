import { MapPin } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AskButton } from "@/components/assist/chrome";
import { Cover } from "@/components/home/cover";
import { AmenityIcon } from "@/components/project/amenity-icon";
import {
  ClampBlock,
  FloorPlans,
  MobileBar,
  PriceCard,
  RememberView,
  SectionTabs,
  TitleActions,
  VisitCard,
} from "@/components/project/detail-islands";
import { ProjectGallery } from "@/components/project/gallery";
import { LazyMount } from "@/components/project/lazy-mount";
import { STATUS_LABEL } from "@/components/ui/badge";
import { DESK_TEL } from "@/lib/contact";
import { formatArea, formatAreaRange, formatBhkList, formatDealPrice, formatIndianInteger, formatProjectPrice } from "@/lib/format";
import type { ProjectDetail } from "@/lib/project-detail";

const GROUP_LABEL = {
  LIFESTYLE: "Lifestyle",
  SPORTS: "Sports & Fitness",
  KIDS: "Kids",
  SAFETY: "Safety",
  GREEN: "Green",
} as const;

const ProjectMap = dynamic(() => import("@/components/project/map").then((mod) => mod.ProjectMap), {
  loading: () => <div className="h-[320px] rounded-[16px] border border-deal-border bg-page md:h-[420px]" />,
});
const LoanPanel = dynamic(() => import("@/components/project/loan-panel").then((mod) => mod.LoanPanel), {
  loading: () => <div className="h-64 rounded-[16px] bg-page" />,
});

export function ProjectDetailView({
  project,
  saved,
  signedIn,
  serverNow,
}: {
  project: ProjectDetail;
  saved: boolean;
  signedIn: boolean;
  serverNow: number;
}) {
  const photos = project.media.filter((item) => item.type === "PHOTO");
  const carpets = project.configurations.map((item) => item.carpetArea);
  const minArea = carpets.length ? Math.min(...carpets) : 0;
  const maxArea = carpets.length ? Math.max(...carpets) : 0;
  const tabs = sectionTabs(project);
  const tel = project.expert?.phone ? `tel:${project.expert.phone}` : DESK_TEL;

  return (
    <article className="bg-page pb-28 md:pb-16">
      <RememberView projectId={project.id} />
      <div className="mx-auto w-full max-w-[1320px] px-5 pt-6 md:px-12">
        <nav aria-label="Breadcrumb" className="text-[14px] text-ink">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="text-gold-label">
                Home
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li>
              <Link href={`/homes?city=${encodeURIComponent(project.city)}`} className="text-gold-label">
                {project.city}
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li>
              <Link href={`/homes?locality=${encodeURIComponent(project.localitySlug)}`} className="text-gold-label">
                {project.locality}
              </Link>
            </li>
            <li aria-hidden>›</li>
            <li aria-current="page">{project.name}</li>
          </ol>
        </nav>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
          <ProjectGallery media={project.media} name={project.name} />
          <div className="grid content-start gap-3">
            <PriceCard project={project} signedIn={signedIn} serverNow={serverNow} />
            <AskButton label="Ask anything about this project" context={{ projectId: project.id, label: project.name }} className="inline-flex h-11 items-center justify-center rounded-full border border-[#17140E] px-4 text-[13px] font-semibold text-ink" />
          </div>
        </div>

        <header id="overview" className="mt-8 scroll-mt-36">
          <div className="flex flex-wrap gap-2">
            {project.rera ? (
              <span className="rounded-full border border-rera-line bg-rera-bg px-3 py-1 text-[12px] font-bold uppercase tracking-[0.14em] text-rera">
                RERA verified
              </span>
            ) : null}
            <span className="rounded-full border border-gold-line px-3 py-1 text-[12px] font-bold uppercase tracking-[0.14em] text-ink">
              {collectionLabel(project)}
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-[40px] font-medium leading-none text-ink md:text-[64px]">{project.name}</h1>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-muted">
                <Link href={`/homes?locality=${encodeURIComponent(project.localitySlug)}`} className="inline-flex items-center gap-1 text-gold-label">
                  <MapPin className="size-4" />
                  {project.locality}, {project.city}
                </Link>
                <span>·</span>
                <a href="#developer" className="text-ink">
                  By {project.developer.name}
                </a>
                <span>·</span>
                <span>Last updated {formatDay(project.lastUpdatedAt)}</span>
              </p>
            </div>
            <TitleActions project={project} saved={saved} />
          </div>
          <ClampBlock heading={`${project.name}: ${project.tagline}`} text={project.description} />
        </header>

        <dl className="mt-6 grid grid-cols-2 overflow-hidden rounded-[16px] border border-deal-border bg-white md:grid-cols-6">
          <Fact label="Configuration" value={formatBhkList(project.configurations.map((item) => item.bhk))} />
          <Fact label="Size" value={formatAreaRange(minArea, maxArea)} />
          <Fact label="Type" value={project.type} />
          <Fact label="Status" value={STATUS_LABEL[project.status]} />
          <Fact label="Possession" value={project.possessionLabel} />
          <Fact label="Towers & units" value={`${project.towers} towers · ${project.totalUnits} units`} />
        </dl>
      </div>

      <SectionTabs tabs={tabs} />

      <div className="mx-auto mt-6 grid w-full max-w-[1320px] gap-6 px-5 md:grid-cols-2 md:px-12 xl:grid-cols-4">
        {project.amenities.length ? (
          <Glance href="#amenities" title="Key amenities" action={`View all (${project.amenities.length}) →`}>
            <div className="grid grid-cols-4 gap-3">
              {project.amenities.slice(0, 8).map((amenity) => (
                <div key={amenity.name} className="text-center">
                  <span className="mx-auto grid size-[52px] place-items-center rounded-full border border-gold text-gold-label">
                    <AmenityIcon name={amenity.icon} className="size-5" />
                  </span>
                  <p className="mt-2 line-clamp-2 text-[11px] text-muted">{amenity.name}</p>
                </div>
              ))}
            </div>
          </Glance>
        ) : null}
        {project.configurations[0] ? (
          <Glance href="#plans" title="Floor plans" action={`View all plans (${project.configurations.length}) →`}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] bg-page">
              <Cover src={project.configurations[0].floorPlanUrl} alt={project.configurations[0].label} sizes="280px" />
            </div>
            <p className="mt-3 font-semibold text-ink">{project.configurations[0].label}</p>
            <p className="text-sm text-muted">
              {formatArea(project.configurations[0].carpetArea)} · {formatProjectPrice(project.configurations[0].basePrice)}*
            </p>
          </Glance>
        ) : null}
        {project.nearby.length ? (
          <Glance href="#location" title="Location & connectivity" action="View on map →">
            <p className="flex items-center gap-2 text-sm text-ink">
              <MapPin className="size-4 text-gold-label" />
              {project.locality}
            </p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {project.nearby.slice(0, 3).map((place) => (
                <li key={place.id}>
                  {place.category === "METRO" ? "Metro" : place.category === "SCHOOL" ? "School" : place.category === "HOSPITAL" ? "Hospital" : place.name}{" "}
                  {place.distanceKm < 1 ? `${Math.round(place.distanceKm * 1000)} m` : `${place.distanceKm} km`}
                </li>
              ))}
            </ul>
          </Glance>
        ) : null}
        {project.rera ? (
          <Glance href="#rera" title="RERA & verified info" action="">
            <dl className="space-y-2 text-sm">
              <Row label="RERA No." value={project.rera.reraNumber} />
              <Row label="Project status" value={STATUS_LABEL[project.status]} />
              <Row label="Developer" value={project.developer.name} />
              <Row label="Possession" value={project.possessionLabel} />
            </dl>
            <span className="mt-4 inline-flex rounded-full border border-rera-line bg-rera-bg px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-rera">
              RERA verified
            </span>
          </Glance>
        ) : null}
      </div>

      <div className="mx-auto mt-6 flex w-full max-w-[1320px] flex-col gap-6 px-5 md:px-12">
        {photos.length ? (
          <Section id="gallery" title="Gallery">
            <GalleryGrid media={project.media} />
          </Section>
        ) : null}
        {project.amenities.length ? (
          <Section id="amenities" title="Amenities">
            <AmenityGroups amenities={project.amenities} />
          </Section>
        ) : null}
        {project.configurations.length ? (
          <Section id="plans" title="Floor plans">
            <FloorPlans project={project} />
          </Section>
        ) : null}
        {project.nearby.length ? (
          <Section id="location" title="Location & connectivity">
            <LazyMount fallback={<div className="min-h-[860px] rounded-[16px] border border-deal-border bg-page lg:min-h-[520px]" />}>
              <ProjectMap lat={project.lat} lng={project.lng} name={project.name} places={project.nearby} />
            </LazyMount>
            {project.localityHighlights.length ? (
              <ul className="mt-6 grid gap-2 md:grid-cols-2">
                {project.localityHighlights.map((line) => (
                  <li key={line} className="flex gap-2 text-sm text-muted">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" />
                    {line}
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>
        ) : null}
        {project.gifts ? (
          <section id="gifts" className="detail-cv scroll-mt-36 rounded-[20px] border border-deal-border bg-gradient-to-br from-[#FBF3DA] to-[#F5E6B4] p-6 shadow-card md:p-8">
            <h2 className="font-display text-[34px] font-medium text-ink">Gifts up to ₹20 Lakh from ApnaGhar</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {project.gifts.items.map((item) => (
                <article key={item.model} className="rounded-[16px] bg-white p-4">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] bg-page">
                    <Cover src={item.imageUrl} alt={`${item.brand} ${item.model}`} sizes="220px" className="object-contain p-3" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-ink">
                    {item.brand} {item.model}
                  </p>
                  <p className="text-sm font-semibold text-gold-label">{formatDealPrice(item.mrp)}</p>
                </article>
              ))}
            </div>
            <p className="mt-5 rounded-full bg-white/70 px-4 py-3 text-sm font-semibold text-ink">
              Total gift value {formatProjectPrice(project.gifts.total)}
            </p>
            <p className="mt-3 text-sm text-muted">{project.gifts.eligibility}</p>
            <p className="mt-1 text-sm text-gold-label">Terms apply. Confirm the bundle with your expert before booking.</p>
          </section>
        ) : null}
        {project.rera ? (
          <Section id="rera" title="RERA verified info">
            <dl className="divide-y divide-hairline">
              <Row label="RERA number" value={project.rera.reraNumber} />
              <Row label="State authority" value={project.rera.state} />
              <Row label="Registration valid till" value={formatDay(project.rera.validTill)} />
              <Row label="Promoter name" value={project.rera.promoterName} />
              <Row label="Declared possession date" value={formatDay(project.rera.possessionDate)} />
              <Row label="Last checked on" value={formatDay(project.rera.lastCheckedAt)} />
            </dl>
            <a
              href={project.rera.portalUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex h-12 items-center rounded-full border border-gold-line px-5 text-[13px] font-bold uppercase tracking-[0.14em] text-ink"
            >
              Verify on the RERA portal ↗
            </a>
          </Section>
        ) : null}
        {project.configurations.length ? (
          <Section id="price" title="Price list">
            <PriceTable configs={project.configurations} />
          </Section>
        ) : null}
        <Section id="loan" title="Home loan">
          <LazyMount fallback={<div className="min-h-[720px] rounded-[16px] bg-page" />}>
            <LoanPanel project={project} />
          </LazyMount>
        </Section>
        <Section id="similar" title="Compare & similar properties">
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="font-display text-2xl text-ink">Compare properties (3)</h3>
              <div className="mt-4 grid gap-3">
                {[
                  {
                    slug: project.slug,
                    name: project.name,
                    locality: project.locality,
                    imageUrl: photos[0]?.url ?? "/media/fallback-home.svg",
                    area: formatAreaRange(minArea, maxArea),
                    price: `${formatProjectPrice(project.priceMin)} onwards`,
                    bhk: formatBhkList(project.configurations.map((item) => item.bhk)),
                  },
                  ...project.similar.slice(0, 2).map((item) => ({
                    slug: item.slug,
                    name: item.name,
                    locality: item.locality,
                    imageUrl: item.imageUrl,
                    area: item.areaLabel,
                    price: item.priceLabel,
                    bhk: item.bhkLabel,
                  })),
                ].map((item) => (
                  <Link key={item.slug} href={`/projects/${item.slug}`} className="flex gap-3 rounded-[16px] border border-deal-border p-3">
                    <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-[12px]">
                      <Cover src={item.imageUrl} alt={item.name} sizes="96px" />
                      <span className="absolute inset-x-0 bottom-0 bg-[rgba(23,20,14,.65)] px-1 py-0.5 text-center text-[10px] text-white">{item.area}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-ink">{item.name}</p>
                      <p className="text-sm text-muted">{item.locality}</p>
                      <p className="text-sm font-semibold text-gold-label">{item.price}</p>
                      <p className="text-xs text-muted">{item.bhk}</p>
                    </div>
                  </Link>
                ))}
              </div>
              <Link href={`/compare?slugs=${[project.slug, ...project.similar.slice(0, 2).map((item) => item.slug)].join(",")}`} className="mt-4 inline-flex text-[13px] font-bold uppercase tracking-[0.14em] text-ink">
                Compare side by side →
              </Link>
            </div>
            <div id="visit" className="scroll-mt-36">
              <VisitCard project={project} tel={tel} />
            </div>
          </div>
          {project.similar.length ? (
            <div className="mt-8">
              <h3 className="font-display text-2xl text-ink">
                {project.similar.every((item) => item.locality === project.locality) ? `Similar homes in ${project.locality}` : "Similar homes"}
              </h3>
              <div className="mt-4 flex gap-4 overflow-x-auto pb-2">
                {project.similar.map((card) => (
                  <Link key={card.slug} href={`/projects/${card.slug}`} className="w-[280px] shrink-0 overflow-hidden rounded-[20px] border border-deal-border bg-white shadow-card">
                    <div className="relative aspect-[3/2]">
                      <Cover src={card.imageUrl} alt={card.imageAlt || card.name} sizes="280px" />
                    </div>
                    <div className="p-4">
                      <p className="font-semibold text-ink">{card.name}</p>
                      <p className="text-sm text-muted">{card.locality}</p>
                      <p className="mt-1 text-sm font-semibold text-gold-label">{card.priceLabel}</p>
                      <p className="text-xs text-muted">{card.bhkLabel}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </Section>
        {project.faqs.length ? (
          <Section id="faqs" title="FAQs">
            <FaqList faqs={project.faqs} />
          </Section>
        ) : null}
        <Section id="developer" title="About the developer">
          <div className="flex flex-col gap-5 md:flex-row">
            <div className="relative size-24 overflow-hidden rounded-[16px] bg-page">
              <Cover src={project.developer.logoUrl} alt={project.developer.name} sizes="96px" />
            </div>
            <div className="flex-1">
              <h3 className="font-display text-3xl text-ink">{project.developer.name}</h3>
              <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                <Fact label="Established" value={String(project.developer.establishedYear)} />
                <Fact label="Total projects" value={String(project.developer.projectsDelivered)} />
                <Fact label="Ongoing projects" value={String(project.developer.ongoingProjects)} />
                <Fact label="Cities present" value={String(project.developer.citiesPresent.length || 1)} />
              </dl>
              <ClampBlock heading="" text={project.developer.about} />
              <Link href={`/homes?developer=${encodeURIComponent(project.developer.name)}`} className="mt-3 inline-flex text-[13px] font-bold uppercase tracking-[0.14em] text-gold-label">
                All projects by {project.developer.name} →
              </Link>
            </div>
          </div>
        </Section>
        <Section id="disclaimer" title="Disclaimer">
          <ClampBlock
            heading=""
            text="Prices, floor plans, distances and RERA numbers on this page are illustration data for the ApnaGhar demo catalogue. Confirm every figure, approval and gift with your expert before you pay a booking amount. Photographs and maps are representative."
          />
        </Section>
      </div>

      <MobileBar project={project} />
    </article>
  );
}

function collectionLabel(project: ProjectDetail): string {
  if (project.collection === "LUXURY") return "Luxury";
  if (project.collection === "READY" || project.status === "READY_TO_MOVE") return "Ready to Move";
  if (project.status === "NEW_LAUNCH") return "New Launch";
  return "Growing";
}

function sectionTabs(project: ProjectDetail) {
  return [
    { id: "overview", label: "Overview" },
    project.media.length ? { id: "gallery", label: "Gallery" } : null,
    project.amenities.length ? { id: "amenities", label: "Amenities" } : null,
    project.configurations.length ? { id: "plans", label: "Floor Plans" } : null,
    project.nearby.length ? { id: "location", label: "Location" } : null,
    project.gifts ? { id: "gifts", label: "Gifts" } : null,
    project.rera ? { id: "rera", label: "RERA" } : null,
    project.configurations.length ? { id: "price", label: "Price List" } : null,
    { id: "loan", label: "Home Loan" },
    { id: "similar", label: "Similar" },
    project.faqs.length ? { id: "faqs", label: "FAQs" } : null,
    { id: "developer", label: "Developer" },
  ].filter((tab): tab is { id: string; label: string } => Boolean(tab));
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-r border-hairline px-4 py-4 md:border-b-0">
      <dt className="text-[12px] font-semibold uppercase tracking-[0.2em] text-gold-label">{label}</dt>
      <dd className="mt-1 text-[16px] font-semibold text-ink">{value}</dd>
    </div>
  );
}

function Glance({ href, title, action, children }: { href: string; title: string; action: string; children: React.ReactNode }) {
  return (
    <a href={href} className="rounded-[20px] border border-deal-border bg-white p-5 shadow-card">
      <h2 className="font-display text-2xl text-ink">{title}</h2>
      <div className="mt-4">{children}</div>
      {action ? <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.14em] text-gold-label">{action}</p> : null}
    </a>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="detail-cv scroll-mt-36 rounded-[20px] border border-deal-border bg-white p-6 shadow-card md:p-8">
      <h2 className="font-display text-[34px] font-medium text-ink">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold text-ink">{value}</dd>
    </div>
  );
}

function PriceTable({ configs }: { configs: ProjectDetail["configurations"] }) {
  return (
    <div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-hairline text-[12px] font-semibold uppercase tracking-[0.12em] text-gold-label">
              <th className="py-3">Unit type</th>
              <th>Size (sq.ft.)</th>
              <th>Price / sq.ft.</th>
              <th>Base amount</th>
              <th>All-inclusive*</th>
              <th>Booking amount</th>
            </tr>
          </thead>
          <tbody>
            {configs.map((config) => (
              <tr key={config.id} className="border-b border-hairline align-top">
                <td className="py-3 font-semibold">{config.label}</td>
                <td>{formatIndianInteger(config.superArea)}</td>
                <td>₹ {formatIndianInteger(config.pricePerSqft)}</td>
                <td>{formatProjectPrice(config.basePrice)}</td>
                <td>{formatProjectPrice(config.allInclusive)}</td>
                <td>
                  {formatProjectPrice(config.bookingAmount)}
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[11px] font-bold uppercase tracking-[0.12em] text-gold-label">Show cost breakup</summary>
                    <p className="mt-2 text-sm text-muted">{config.parts.map((part) => `${part.label}: ₹ ${formatIndianInteger(part.value)}`).join(" · ")}</p>
                  </details>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 md:hidden">
        {configs.map((config) => (
          <article key={config.id} className="rounded-[16px] border border-hairline p-4">
            <p className="font-semibold text-ink">{config.label}</p>
            <p className="text-sm text-muted">{formatIndianInteger(config.superArea)} sq.ft.</p>
            <p className="mt-2 font-semibold text-gold-label">{formatProjectPrice(config.basePrice)}</p>
            <p className="text-sm text-muted">All-inclusive {formatProjectPrice(config.allInclusive)}</p>
            <details className="mt-3">
              <summary className="cursor-pointer text-[12px] font-bold uppercase tracking-[0.14em] text-gold-label">Show cost breakup</summary>
              <ul className="mt-2 space-y-1 text-sm text-muted">
                {config.parts.map((part) => (
                  <li key={part.label}>
                    {part.label}: ₹ {formatIndianInteger(part.value)}
                  </li>
                ))}
              </ul>
            </details>
          </article>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">*Indicative, confirm with your expert.</p>
    </div>
  );
}

function FaqList({ faqs }: { faqs: ProjectDetail["faqs"] }) {
  return (
    <div className="divide-y divide-hairline">
      {faqs.map((faq, index) => (
        <details key={faq.question} open={index === 0} className="py-2">
          <summary className="cursor-pointer py-2 font-semibold text-ink">{faq.question}</summary>
          <p className="pb-3 text-sm leading-6 text-muted">{faq.answer}</p>
        </details>
      ))}
    </div>
  );
}

function GalleryGrid({ media }: { media: ProjectDetail["media"] }) {
  const groups = [
    { id: "EXTERIOR", label: "Exterior" },
    { id: "INTERIOR", label: "Interiors" },
    { id: "AMENITY", label: "Amenities" },
    { id: "PROGRESS", label: "Site progress" },
    { id: "VIDEO", label: "Videos" },
  ] as const;
  return (
    <div className="space-y-6">
      {groups.map((group) => {
        const items = media.filter((item) => item.category === group.id || (group.id === "VIDEO" && item.type === "VIDEO"));
        if (!items.length) return null;
        return (
          <div key={group.id}>
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.2em] text-gold-label">{group.label}</h3>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              {items.map((item) => (
                <figure key={item.id} className="overflow-hidden rounded-[12px]">
                  <div className="relative aspect-[4/3]">
                    {item.type === "VIDEO" ? <video src={item.url} className="h-full w-full object-cover" preload="none" muted playsInline /> : <Cover src={item.url} alt={item.caption} sizes="240px" />}
                  </div>
                  <figcaption className="mt-1 text-xs text-muted">
                    {item.caption}
                    {item.takenAt ? ` · ${formatDay(item.takenAt)}` : ""}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AmenityGroups({ amenities }: { amenities: ProjectDetail["amenities"] }) {
  const groups = (["LIFESTYLE", "SPORTS", "KIDS", "SAFETY", "GREEN"] as const).filter((group) => amenities.some((item) => item.group === group));
  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <details key={group} open className="rounded-[16px] border border-hairline p-4 md:open">
          <summary className="cursor-pointer font-semibold text-ink md:pointer-events-none">{GROUP_LABEL[group]}</summary>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {amenities
              .filter((item) => item.group === group)
              .map((item) => (
                <div key={item.name} className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-full border border-gold text-gold-label">
                    <AmenityIcon name={item.icon} className="size-4" />
                  </span>
                  <span className="text-sm text-ink">{item.name}</span>
                </div>
              ))}
          </div>
        </details>
      ))}
    </div>
  );
}

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

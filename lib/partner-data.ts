import type { ClientDocKind, ClientDocStatus, LeadStage, LeadTemperature } from "@prisma/client";
import { prisma } from "@/lib/db";
import { formatINR } from "@/lib/format";
import { assertPartnerSafe, partnerLeadDto, type PartnerLeadDto } from "@/lib/partner-privacy";
import { computePartnerTemperature, type TemperatureSignals } from "@/lib/partner-temperature";
import { estimateMonthlyLeads } from "@/lib/partner-routing";

const DOC_KINDS: ClientDocKind[] = ["AADHAAR", "PAN", "INCOME", "BANK", "PHOTO"];

export const STAGE_LABEL: Record<LeadStage, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  VISIT_SCHEDULED: "Visit scheduled",
  VISIT_DONE: "Visit done",
  NEGOTIATION: "Negotiation",
  TOKEN: "Token",
  LOAN: "Loan",
  BOOKED: "Booked",
  LOST: "Lost",
};

export function stageLabel(stage: string): string {
  return STAGE_LABEL[stage as LeadStage] ?? stage;
}

function startOfMonth(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function startOfWeek(now = new Date()): Date {
  const day = now.getDay();
  const diff = day === 0 ? 6 : day - 1;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - diff);
  return start;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export async function signalsForLead(leadId: string): Promise<TemperatureSignals> {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: {
      dealClaim: true,
      visits: true,
      conversation: { include: { messages: { take: 1 } } },
      events: { orderBy: { createdAt: "desc" }, take: 20 },
      buyer: { include: { shortlists: { take: 1 }, loanApplications: { take: 1 } } },
    },
  });
  if (!lead) {
    return {
      claimedDeal: false,
      bookedVisit: false,
      startedLoan: false,
      chatted: false,
      shortlisted: false,
      visited: false,
      enquiryCount: 0,
      silentDays: 99,
    };
  }
  const lastEvent = lead.events[0]?.createdAt ?? lead.updatedAt;
  const silentDays = Math.floor((Date.now() - lastEvent.getTime()) / 86_400_000);
  return {
    claimedDeal: Boolean(lead.dealClaim) || lead.source === "DEAL_CLAIM",
    bookedVisit: lead.visits.some((visit) => visit.status !== "CANCELLED"),
    startedLoan: lead.stage === "LOAN" || lead.source === "LOAN" || lead.buyer.loanApplications.length > 0,
    chatted: Boolean(lead.conversation?.messages.length) || lead.source === "CHAT",
    shortlisted: lead.buyer.shortlists.length > 0,
    visited: lead.visits.some((visit) => visit.status === "COMPLETED") || lead.stage === "VISIT_DONE",
    enquiryCount: Math.max(1, lead.events.filter((event) => event.type === "ENQUIRY").length),
    silentDays,
  };
}

export async function recalculateLeadTemperature(leadId: string): Promise<LeadTemperature> {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) return "COLD";
  if (lead.stage === "BOOKED" || lead.stage === "LOST") {
    await prisma.lead.update({ where: { id: leadId }, data: { temperature: "CLOSED" } });
    return "CLOSED";
  }
  if (lead.temperatureOverride) {
    await prisma.lead.update({ where: { id: leadId }, data: { temperature: lead.temperatureOverride } });
    return lead.temperatureOverride;
  }
  const temperature = computePartnerTemperature(await signalsForLead(leadId));
  await prisma.lead.update({ where: { id: leadId }, data: { temperature } });
  return temperature;
}

function docsMap(rows: Array<{ kind: ClientDocKind; status: ClientDocStatus }>) {
  const map: Partial<Record<ClientDocKind, ClientDocStatus>> = {};
  for (const row of rows) map[row.kind] = row.status;
  return map;
}

export async function listPartnerLeads(brokerId: string): Promise<PartnerLeadDto[]> {
  const leads = await prisma.lead.findMany({
    where: { brokerId },
    include: {
      buyer: { select: { name: true, phone: true } },
      project: { select: { name: true, slug: true } },
      clientDocs: true,
    },
    orderBy: [{ nextFollowUpAt: "asc" }, { updatedAt: "desc" }],
  });

  const rows = leads.map((lead) =>
    partnerLeadDto({
      id: lead.id,
      clientName: lead.buyer.name,
      phone: lead.buyer.phone,
      projectName: lead.project.name,
      projectSlug: lead.project.slug,
      temperature: lead.temperature,
      stage: lead.stage,
      nextStep: lead.nextAction ?? stageLabel(lead.stage),
      nextFollowUpAt: lead.nextFollowUpAt,
      documents: docsMap(lead.clientDocs),
    }),
  );
  assertPartnerSafe(rows);
  return rows;
}

export async function getOwnedLead(brokerId: string, leadId: string) {
  return prisma.lead.findFirst({
    where: { id: leadId, brokerId },
    include: {
      buyer: { select: { id: true, name: true, phone: true } },
      project: { select: { name: true, slug: true, address: true, lat: true, lng: true } },
      clientDocs: true,
      events: { orderBy: { createdAt: "asc" } },
      visits: { orderBy: { slotStart: "asc" } },
      dealClaim: { select: { code: true, createdAt: true } },
    },
  });
}

export async function partnerLeadDetail(brokerId: string, leadId: string) {
  const lead = await getOwnedLead(brokerId, leadId);
  if (!lead) return null;
  const summary = partnerLeadDto({
    id: lead.id,
    clientName: lead.buyer.name,
    phone: lead.buyer.phone,
    projectName: lead.project.name,
    projectSlug: lead.project.slug,
    temperature: lead.temperature,
    stage: lead.stage,
    nextStep: lead.nextAction ?? stageLabel(lead.stage),
    nextFollowUpAt: lead.nextFollowUpAt,
    documents: docsMap(lead.clientDocs),
  });
  const detail = {
    ...summary,
    notes: lead.notes,
    reminderAt: lead.reminderAt?.toISOString() ?? null,
    lostReason: lead.lostReason,
    temperatureReason: lead.temperatureReason,
    timeline: lead.events.map((event) => ({
      id: event.id,
      type: event.type,
      at: event.createdAt.toISOString(),
      label: event.type.replaceAll("_", " ").toLowerCase(),
    })),
    visits: lead.visits.map((visit) => ({
      id: visit.id,
      slotStart: visit.slotStart.toISOString(),
      mode: visit.mode,
      status: visit.status,
    })),
  };
  assertPartnerSafe(detail);
  return detail;
}

export async function loadShell(brokerId: string) {
  const broker = await prisma.broker.findUniqueOrThrow({
    where: { id: brokerId },
    include: { user: true, areas: true },
  });
  const [leadCount, visitCount, notifications] = await Promise.all([
    prisma.lead.count({ where: { brokerId } }),
    prisma.siteVisit.count({ where: { lead: { brokerId }, status: { not: "CANCELLED" } } }),
    prisma.notification.findMany({
      where: { userId: broker.userId },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
  ]);
  return {
    name: broker.user.name,
    partnerCode: broker.partnerCode ?? "TRZ-P-NEW",
    areas: broker.areas.map((area) => area.label).join(", ") || "No lead areas yet",
    kycStatus: broker.kycComplete ? "VERIFIED" : broker.kycStatus,
    kycComplete: broker.kycComplete,
    leadCount,
    visitCount,
    managerName: broker.managerName ?? "Truzo partner desk",
    managerPhone: broker.managerPhone ?? "+91 90000 01000",
    managerHours: broker.managerHours ?? "Mon–Sat, 9:00–19:00",
    notifications: notifications.map((item) => ({
      id: item.id,
      title: item.title,
      body: item.body,
      href: item.href,
      read: Boolean(item.readAt),
    })),
  };
}

export async function loadDashboard(brokerId: string) {
  const broker = await prisma.broker.findUniqueOrThrow({ where: { id: brokerId } });
  const monthStart = startOfMonth();
  const weekStart = startOfWeek();
  const weekEnd = addDays(weekStart, 7);
  const [leads, commissions, visits, pending] = await Promise.all([
    listPartnerLeads(brokerId),
    prisma.commission.findMany({ where: { brokerId, bookedAt: { gte: monthStart } } }),
    prisma.siteVisit.findMany({
      where: { lead: { brokerId }, slotStart: { gte: weekStart, lt: weekEnd }, status: { not: "CANCELLED" } },
      include: { lead: { include: { buyer: { select: { name: true } }, project: { select: { name: true } } } } },
      orderBy: { slotStart: "asc" },
    }),
    prisma.lead.findMany({
      where: { brokerId, acceptedAt: null, stage: { notIn: ["BOOKED", "LOST"] } },
      include: { buyer: { select: { name: true } }, project: { select: { name: true } } },
      orderBy: { assignedAt: "desc" },
    }),
  ]);

  const sales = commissions.reduce((sum, row) => sum + row.saleValue, 0);
  const paid = commissions.filter((row) => row.status === "PAID").reduce((sum, row) => sum + row.amount, 0);
  const due = (
    await prisma.commission.aggregate({
      where: { brokerId, status: "DUE_AFTER_ATS" },
      _sum: { amount: true },
    })
  )._sum.amount ?? 0;

  const open = leads.filter((lead) => lead.temperature !== "CLOSED");
  const columns = (["HOT", "WARM", "COLD"] as const).map((temperature) => ({
    temperature,
    leads: open.filter((lead) => lead.temperature === temperature).slice(0, 3),
    count: open.filter((lead) => lead.temperature === temperature).length,
  }));

  const followUps = leads.filter((lead) => lead.nextFollowUpAt && new Date(lead.nextFollowUpAt) <= addDays(new Date(), 1));
  const nextVisit = visits.find((visit) => visit.slotStart >= new Date()) ?? visits[0] ?? null;

  const payload = {
    sales,
    target: broker.monthlyTarget,
    bookings: commissions.length,
    commissionPaid: paid,
    commissionDue: due,
    hot: open.filter((lead) => lead.temperature === "HOT").length,
    warm: open.filter((lead) => lead.temperature === "WARM").length,
    cold: open.filter((lead) => lead.temperature === "COLD").length,
    visitsThisWeek: visits.length,
    nextVisit: nextVisit
      ? {
          when: nextVisit.slotStart.toISOString(),
          client: nextVisit.lead.buyer.name,
          project: nextVisit.lead.project.name,
        }
      : null,
    columns,
    clients: leads.slice(0, 6),
    followUps: followUps.slice(0, 5),
    visitsToday: visits
      .filter((visit) => visit.slotStart.toDateString() === new Date().toDateString())
      .map((visit) => ({
        id: visit.id,
        client: visit.lead.buyer.name,
        project: visit.lead.project.name,
        when: visit.slotStart.toISOString(),
      })),
    waiting: pending.map((lead) => ({
      id: lead.id,
      client: lead.buyer.name,
      project: lead.project.name,
      assignedAt: lead.assignedAt.toISOString(),
    })),
    salesLabel: formatINR(sales),
    targetLabel: formatINR(broker.monthlyTarget),
  };
  assertPartnerSafe({ clients: payload.clients, columns: payload.columns });
  return payload;
}

export async function loadVisits(brokerId: string) {
  const visits = await prisma.siteVisit.findMany({
    where: { lead: { brokerId } },
    include: {
      lead: {
        include: {
          buyer: { select: { name: true } },
          project: { select: { name: true, address: true, lat: true, lng: true } },
        },
      },
    },
    orderBy: { slotStart: "asc" },
  });
  return visits.map((visit) => ({
    id: visit.id,
    leadId: visit.leadId,
    client: visit.lead.buyer.name,
    project: visit.lead.project.name,
    address: visit.lead.project.address,
    lat: visit.lead.project.lat,
    lng: visit.lead.project.lng,
    slotStart: visit.slotStart.toISOString(),
    mode: visit.mode,
    pickup: visit.pickup,
    status: visit.status,
    notes: visit.brokerNotes,
    callHref: `/api/partner/leads/${visit.leadId}/call`,
  }));
}

export async function loadInventory(brokerId: string) {
  const broker = await prisma.broker.findUniqueOrThrow({
    where: { id: brokerId },
    include: { areas: true },
  });
  const projects = await prisma.project.findMany({
    where: { publishState: "PUBLISHED" },
    include: {
      territory: true,
      media: { where: { type: "PHOTO" }, orderBy: { order: "asc" }, take: 1 },
      configurations: true,
      deals: { where: { status: "LIVE" }, take: 1 },
    },
    take: 120,
  });

  const areaKeys = new Set(broker.areas.map((area) => `${area.level}:${area.refKey}`));
  const cards = projects
    .map((project) => {
      const deal = project.deals[0] ?? null;
      const price = deal?.dealPrice ?? project.priceMin;
      const inArea =
        broker.areas.some((area) => area.level === "COUNTRY") ||
        areaKeys.has(`CITY:${project.territory.city.toLowerCase().replaceAll(" ", "-")}`) ||
        broker.areas.some((area) => area.level === "ZONE" && area.label === project.territory.zone) ||
        broker.areas.some((area) => area.level === "LOCALITY" && area.label === project.territory.locality);
      const earning = Math.round((price * broker.commissionRate) / 100);
      return {
        projectId: project.id,
        dealId: deal?.id ?? null,
        name: project.name,
        slug: project.slug,
        locality: project.territory.locality,
        city: project.territory.city,
        zone: project.territory.zone,
        image: project.media[0]?.url ?? null,
        dealTag: deal?.title ?? "Listed",
        dealType: deal?.type ?? "LISTED",
        price,
        priceLabel: formatINR(price),
        commissionRate: broker.commissionRate,
        earning,
        earningLabel: formatINR(earning),
        bhk: [...new Set(project.configurations.map((item) => item.bhk))].sort((a, b) => a - b),
        inArea,
        sharePath: `/r/${broker.partnerCode ?? "partner"}?project=${project.slug}`,
      };
    })
    .sort((a, b) => Number(b.inArea) - Number(a.inArea) || a.price - b.price);

  return cards;
}

export async function loadAreas(brokerId: string) {
  const [cities, broker] = await Promise.all([
    prisma.city.findMany({
      include: { zones: { include: { localities: true }, orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    }),
    prisma.broker.findUniqueOrThrow({ where: { id: brokerId }, include: { areas: true } }),
  ]);

  const since = new Date(Date.now() - 90 * 86_400_000);
  const selected = broker.areas;
  const localityNames = new Set<string>();
  for (const city of cities) {
    for (const zone of city.zones) {
      for (const locality of zone.localities) {
        if (!locality.locality) continue;
        const covered =
          selected.some((area) => area.level === "COUNTRY") ||
          selected.some((area) => area.level === "CITY" && area.label === city.name) ||
          selected.some((area) => area.level === "ZONE" && area.label === zone.name) ||
          selected.some((area) => area.level === "LOCALITY" && area.refKey === locality.slug);
        if (covered) localityNames.add(locality.locality);
      }
    }
  }
  const enquiryCount = await prisma.leadEvent.count({
    where: {
      type: "ENQUIRY",
      createdAt: { gte: since },
      lead: { project: { territory: { locality: { in: [...localityNames] } } } },
    },
  });

  return {
    selected: selected.map((area) => ({ level: area.level, refKey: area.refKey, label: area.label })),
    estimate: estimateMonthlyLeads(enquiryCount),
    cities: cities.map((city) => ({
      name: city.name,
      slug: city.slug,
      zones: city.zones.map((zone) => ({
        name: zone.name,
        slug: zone.slug,
        localities: zone.localities
          .filter((locality) => locality.locality)
          .map((locality) => ({ name: locality.locality, slug: locality.slug })),
      })),
    })),
  };
}

export async function loadEarnings(brokerId: string) {
  const broker = await prisma.broker.findUniqueOrThrow({ where: { id: brokerId } });
  const yearStart = new Date(new Date().getFullYear(), 0, 1);
  const monthStart = startOfMonth();
  const rows = await prisma.commission.findMany({
    where: { brokerId },
    orderBy: { bookedAt: "desc" },
  });
  const earned = rows
    .filter((row) => row.status === "PAID" && row.paidAt && row.paidAt >= yearStart)
    .reduce((sum, row) => sum + row.amount, 0);
  const paidMonth = rows
    .filter((row) => row.status === "PAID" && row.paidAt && row.paidAt >= monthStart)
    .reduce((sum, row) => sum + row.amount, 0);
  const due = rows.filter((row) => row.status === "DUE_AFTER_ATS").reduce((sum, row) => sum + row.amount, 0);
  return {
    earned,
    paidMonth,
    due,
    target: broker.monthlyTarget,
    rows: rows.map((row) => ({
      id: row.id,
      clientName: row.clientName,
      projectName: row.projectName,
      saleValue: row.saleValue,
      ratePercent: row.ratePercent,
      amount: row.amount,
      status: row.status,
      paidAt: row.paidAt?.toISOString() ?? null,
      utr: row.utr,
    })),
  };
}

export async function ensureClientDocs(leadId: string) {
  for (const kind of DOC_KINDS) {
    await prisma.clientDocument.upsert({
      where: { leadId_kind: { leadId, kind } },
      update: {},
      create: { leadId, kind, status: "PENDING" },
    });
  }
}

import Link from "next/link";
import { AcceptLeadButtons } from "@/components/partner/accept-lead";
import { LeadOpenButton } from "@/components/partner/lead-open";
import { formatINR } from "@/lib/format";
import { loadDashboard } from "@/lib/partner-data";
import { temperatureDefinition } from "@/lib/partner-temperature";
import { requirePartner } from "@/lib/partner-session";

export const dynamic = "force-dynamic";

const BAR = { HOT: "bg-[#9A3F1E]", WARM: "bg-[#C9A227]", COLD: "bg-[#5A6A5E]" } as const;

export default async function PartnerDashboardPage() {
  const { broker } = await requirePartner();
  const data = await loadDashboard(broker.id);
  const progress = Math.min(100, Math.round((data.sales / data.target) * 100));

  return (
    <div className="space-y-6">
      <section className="partner-kpis grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-[20px] bg-[#17140E] p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#E5C766]">Sales this month</p>
          <p className="mt-3 font-display text-4xl">{data.salesLabel}</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-[#C9A227]" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-sm text-white/75">
            {progress}% of {data.targetLabel} · {data.bookings} bookings
          </p>
        </article>
        <article className="rounded-[20px] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8A6A12]">Commission</p>
          <p className="mt-3 font-display text-3xl">{formatINR(data.commissionPaid)}</p>
          <p className="mt-2 text-sm text-[#5C564B]">Paid · {formatINR(data.commissionDue)} due after ATS</p>
        </article>
        <article className="rounded-[20px] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8A6A12]">Active leads</p>
          <p className="mt-3 font-display text-3xl">{data.hot + data.warm + data.cold}</p>
          <p className="mt-2 text-sm text-[#5C564B]">
            {data.hot} hot · {data.warm} warm · {data.cold} cold
          </p>
        </article>
        <article className="rounded-[20px] bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8A6A12]">Site visits this week</p>
          <p className="mt-3 font-display text-3xl">{data.visitsThisWeek}</p>
          <p className="mt-2 text-sm text-[#5C564B]">
            {data.nextVisit
              ? `Next: ${data.nextVisit.client} · ${data.nextVisit.project}`
              : "No visit booked"}
          </p>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {data.columns.map((column) => (
          <article key={column.temperature} className="overflow-hidden rounded-[20px] bg-white">
            <div className={`h-1 ${BAR[column.temperature]}`} />
            <div className="p-5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-2xl capitalize">{column.temperature.toLowerCase()}</h2>
                <span className="text-sm font-bold">{column.count}</span>
              </div>
              <p className="mt-1 text-sm text-[#5C564B]">{temperatureDefinition(column.temperature)}</p>
              <ul className="mt-4 space-y-3">
                {column.leads.map((lead) => (
                  <li key={lead.id}>
                    <LeadOpenButton leadId={lead.id} className="w-full rounded-xl bg-[#FBFAF7] px-3 py-2 text-left">
                      <span className="block text-sm font-semibold">{lead.clientName}</span>
                      <span className="block text-xs text-[#5C564B]">
                        {lead.projectName} · {lead.nextStep}
                      </span>
                    </LeadOpenButton>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </section>

      <section className="rounded-[20px] bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">Clients & documents</h2>
          <Link href="/partner/leads" className="text-sm font-bold text-[#8A6A12]">
            View all
          </Link>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-[720px] w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-[0.12em] text-[#8A6A12]">
                <th className="py-2">Client</th>
                <th>Project</th>
                <th>Lead</th>
                <th>Next step</th>
              </tr>
            </thead>
            <tbody>
              {data.clients.map((lead) => (
                <tr key={lead.id} className="border-t border-[#EDE7DA]">
                  <td className="py-3">
                    <LeadOpenButton leadId={lead.id} className="font-semibold">
                      {lead.clientName}
                    </LeadOpenButton>
                    <span className="block text-xs text-[#5C564B]">{lead.maskedPhone}</span>
                  </td>
                  <td>{lead.projectName}</td>
                  <td>{lead.temperature}</td>
                  <td>{lead.nextStep}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-[20px] bg-white p-5">
        <h2 className="font-display text-2xl">Today’s to-dos</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div>
            <h3 className="text-sm font-bold">Follow-ups due</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {data.followUps.map((lead) => (
                <li key={lead.id}>{lead.clientName} · {lead.nextStep}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold">Visits today</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {data.visitsToday.length ? data.visitsToday.map((visit) => (
                <li key={visit.id}>{visit.client} · {visit.project}</li>
              )) : <li>No visits left today.</li>}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold">Waiting to be accepted</h3>
            <ul className="mt-2 space-y-3">
              {data.waiting.map((lead) => (
                <li key={lead.id} className="rounded-xl bg-[#FBFAF7] p-3 text-sm">
                  <p className="font-semibold">{lead.client} · {lead.project}</p>
                  <AcceptLeadButtons leadId={lead.id} assignedAt={lead.assignedAt} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

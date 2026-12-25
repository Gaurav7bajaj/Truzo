"use client";

import { useMemo, useState } from "react";
import { LeadDrawer } from "@/components/partner/lead-drawer";
import type { PartnerLeadDto } from "@/lib/partner-privacy";

const DOC_LABEL: Record<string, string> = {
  SUBMITTED: "✓ Submitted",
  IN_REVIEW: "◷ In review",
  PENDING: "○ Pending",
};

const PILL: Record<string, string> = {
  HOT: "bg-[#F8E4DC] text-[#9A3F1E]",
  WARM: "bg-[#F8EFC8] text-[#5C4810]",
  COLD: "bg-[#E7EEE8] text-[#5A6A5E]",
  CLOSED: "bg-[#F6F3EC] text-[#5C564B]",
};

export function LeadsBoard({ leads }: { leads: PartnerLeadDto[] }) {
  const [temp, setTemp] = useState("ALL");
  const [stage, setStage] = useState("ALL");
  const [project, setProject] = useState("ALL");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const projects = [...new Set(leads.map((lead) => lead.projectName))];
  const rows = useMemo(() => {
    return leads
      .filter((lead) => (temp === "ALL" ? true : lead.temperature === temp))
      .filter((lead) => (stage === "ALL" ? true : lead.stage === stage))
      .filter((lead) => (project === "ALL" ? true : lead.projectName === project))
      .filter((lead) => lead.clientName.toLowerCase().includes(query.toLowerCase()) || lead.projectName.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => (a.nextFollowUpAt ?? "").localeCompare(b.nextFollowUpAt ?? ""));
  }, [leads, temp, stage, project, query]);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {["ALL", "HOT", "WARM", "COLD"].map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={temp === item}
            className={`rounded-full px-3 py-1 text-sm font-bold ${temp === item ? "bg-[#17140E] text-white" : "bg-white"}`}
            onClick={() => setTemp(item)}
          >
            {item === "ALL" ? "All" : item[0] + item.slice(1).toLowerCase()}
          </button>
        ))}
        <label className="text-sm">
          Stage
          <select className="ml-2 rounded-xl border border-[#E8E0CC] bg-white px-2 py-1" value={stage} onChange={(event) => setStage(event.target.value)}>
            <option value="ALL">All stages</option>
            {[...new Set(leads.map((lead) => lead.stage))].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Project
          <select className="ml-2 rounded-xl border border-[#E8E0CC] bg-white px-2 py-1" value={project} onChange={(event) => setProject(event.target.value)}>
            <option value="ALL">All projects</option>
            {projects.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Search
          <input className="ml-2 rounded-xl border border-[#E8E0CC] bg-white px-2 py-1" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>

      <div className="mt-4 overflow-x-auto rounded-[20px] bg-white">
        <div className="min-w-[1100px]">
          <div className="grid grid-cols-[1.3fr_1.2fr_0.6fr_0.9fr_1.6fr_1fr] gap-2 border-b border-[#EDE7DA] px-4 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#8A6A12]">
            <span>Client</span>
            <span>Project</span>
            <span>Lead</span>
            <span>Stage</span>
            <span>Documents</span>
            <span>Next step</span>
          </div>
          {rows.map((lead) => (
            <button
              key={lead.id}
              type="button"
              className="grid w-full grid-cols-[1.3fr_1.2fr_0.6fr_0.9fr_1.6fr_1fr] gap-2 border-b border-[#EDE7DA] px-4 py-3 text-left text-sm hover:bg-[#FBFAF7]"
              onClick={() => setOpenId(lead.id)}
            >
              <span>
                <span className="block font-semibold">{lead.clientName}</span>
                <span className="block text-xs text-[#5C564B]">{lead.maskedPhone}</span>
              </span>
              <span>{lead.projectName}</span>
              <span className={`h-fit w-fit rounded-full px-2 py-0.5 text-xs font-bold ${PILL[lead.temperature]}`}>{lead.temperature}</span>
              <span>{lead.stage.replaceAll("_", " ")}</span>
              <span className="text-xs leading-5 text-[#5C564B]">
                Aadhaar {DOC_LABEL[lead.documents.AADHAAR]} · PAN {DOC_LABEL[lead.documents.PAN]} · Income {DOC_LABEL[lead.documents.INCOME]} · Bank {DOC_LABEL[lead.documents.BANK]} · Photo {DOC_LABEL[lead.documents.PHOTO]}
              </span>
              <span>{lead.nextStep}</span>
            </button>
          ))}
        </div>
      </div>
      {openId ? <LeadDrawer leadId={openId} onClose={() => setOpenId(null)} /> : null}
    </div>
  );
}

export type ClientDocKind = "AADHAAR" | "PAN" | "INCOME" | "BANK" | "PHOTO";
export type ClientDocStatus = "PENDING" | "IN_REVIEW" | "SUBMITTED";

export type PartnerLeadDto = {
  id: string;
  clientName: string;
  maskedPhone: string;
  projectName: string;
  projectSlug: string;
  temperature: "HOT" | "WARM" | "COLD" | "CLOSED";
  stage: string;
  nextStep: string;
  nextFollowUpAt: string | null;
  documents: Record<ClientDocKind, ClientDocStatus>;
  callHref: string;
  whatsappHref: string;
};

const PRIVATE_KEYS = [
  "phone",
  "email",
  "documentUrl",
  "fileUrl",
  "storageKey",
  "aadhaar",
  "pan",
  "url",
  "href",
];

/** Mask an Indian mobile so brokers never receive the full number. */
export function maskPhone(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  const local = digits.slice(-10);
  if (local.length !== 10) return "+91 ··········";
  return `+91 ${local.slice(0, 5)} ${local.slice(5, 6)}xx ${local.slice(8)}`;
}

export function maskPan(pan: string): string {
  const value = pan.trim().toUpperCase();
  if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(value)) return "····";
  return `${value.slice(0, 3)}··${value.slice(5, 9)}${value.slice(9)}`;
}

export function maskAadhaarLast4(last4: string): string {
  const digits = last4.replace(/\D/g, "").slice(-4);
  if (digits.length !== 4) return "XXXX XXXX ····";
  return `XXXX XXXX ${digits}`;
}

export function maskedCallHref(leadId: string): string {
  return `/api/partner/leads/${leadId}/call`;
}

export function whatsappRelayHref(leadId: string): string {
  return `/api/partner/leads/${leadId}/whatsapp`;
}

export function partnerLeadDto(input: {
  id: string;
  clientName: string;
  phone: string | null;
  projectName: string;
  projectSlug: string;
  temperature: PartnerLeadDto["temperature"];
  stage: string;
  nextStep: string;
  nextFollowUpAt: Date | null;
  documents: Partial<Record<ClientDocKind, ClientDocStatus>>;
}): PartnerLeadDto {
  const documents = {
    AADHAAR: input.documents.AADHAAR ?? "PENDING",
    PAN: input.documents.PAN ?? "PENDING",
    INCOME: input.documents.INCOME ?? "PENDING",
    BANK: input.documents.BANK ?? "PENDING",
    PHOTO: input.documents.PHOTO ?? "PENDING",
  } satisfies Record<ClientDocKind, ClientDocStatus>;

  return {
    id: input.id,
    clientName: input.clientName,
    maskedPhone: maskPhone(input.phone),
    projectName: input.projectName,
    projectSlug: input.projectSlug,
    temperature: input.temperature,
    stage: input.stage,
    nextStep: input.nextStep,
    nextFollowUpAt: input.nextFollowUpAt?.toISOString() ?? null,
    documents,
    callHref: maskedCallHref(input.id),
    whatsappHref: whatsappRelayHref(input.id),
  };
}

export function assertPartnerSafe(payload: unknown, path = "payload"): void {
  if (payload == null) return;
  if (typeof payload === "string") {
    if (/\+91\d{10}/.test(payload) || /https?:\/\/\S+\.(pdf|jpg|jpeg|png)/i.test(payload)) {
      throw new Error(`Private value leaked at ${path}`);
    }
    return;
  }
  if (Array.isArray(payload)) {
    payload.forEach((item, index) => assertPartnerSafe(item, `${path}[${index}]`));
    return;
  }
  if (typeof payload === "object") {
    for (const [key, value] of Object.entries(payload)) {
      if (PRIVATE_KEYS.includes(key)) {
        throw new Error(`Private field ${key} leaked at ${path}`);
      }
      assertPartnerSafe(value, `${path}.${key}`);
    }
  }
}

export function leadOwnedBy(brokerId: string, lead: { brokerId: string } | null): boolean {
  return Boolean(lead && lead.brokerId === brokerId);
}

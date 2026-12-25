import { z } from "zod";
import { prisma } from "@/lib/db";

const body = z.object({
  contact: z.string().trim().min(5).max(160),
  consent: z.literal(true),
});

function normalise(contact: string) {
  const value = contact.trim();
  if (value.includes("@")) {
    const email = value.toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
  }
  const digits = value.replace(/[^\d+]/g, "");
  const local = digits.replace(/^\+91/, "").replace(/^91(?=\d{10}$)/, "");
  if (/^[6-9]\d{9}$/.test(local)) return `+91${local}`;
  if (/^\+\d{10,15}$/.test(digits)) return digits;
  return null;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
      }
    } catch {
      return Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
    }
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter a WhatsApp number or email and agree to receive the Friday note." }, { status: 400 });
  const contact = normalise(parsed.data.contact);
  if (!contact) return Response.json({ error: "Enter a valid WhatsApp number or email." }, { status: 400 });
  await prisma.subscriber.upsert({
    where: { contact },
    create: { contact, consent: true, source: "blog" },
    update: { consent: true, source: "blog" },
  });
  return Response.json({ ok: true });
}

import { prisma } from "@/lib/db";
import { loadEarnings } from "@/lib/partner-data";
import { requirePartnerApi } from "@/lib/partner-session";

export async function GET(request: Request) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const data = await loadEarnings(auth.broker.id);
  if (new URL(request.url).searchParams.get("format") === "csv") {
    const header = "client,project,saleValue,rate,commission,status,paidAt,utr";
    const lines = data.rows.map((row) =>
      [row.clientName, row.projectName, row.saleValue, row.ratePercent, row.amount, row.status, row.paidAt ?? "", row.utr ?? ""].join(","),
    );
    return new Response([header, ...lines].join("\n"), {
      headers: { "Content-Type": "text/csv", "Content-Disposition": "attachment; filename=commission.csv" },
    });
  }
  return Response.json(data);
}

export async function PATCH(request: Request) {
  const auth = await requirePartnerApi();
  if (!auth.ok) return Response.json({ error: auth.error }, { status: auth.status });
  const body = (await request.json()) as { monthlyTargetLakh?: number };
  const lakh = Number(body.monthlyTargetLakh);
  if (!Number.isFinite(lakh) || lakh <= 0) return Response.json({ error: "Enter a monthly target." }, { status: 400 });
  await prisma.broker.update({ where: { id: auth.broker.id }, data: { monthlyTarget: Math.round(lakh * 100000) } });
  return Response.json({ ok: true });
}

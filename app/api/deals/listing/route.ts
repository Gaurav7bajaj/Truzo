import { NextResponse } from "next/server";
import { loadLiveDeals } from "@/lib/deal-board";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug");
  const id = url.searchParams.get("id") ?? undefined;
  if (!slug) return NextResponse.json({ error: "Missing project." }, { status: 400 });
  const deals = await loadLiveDeals(slug, id);
  const deal = deals[0];
  if (!deal) return NextResponse.json({ error: "This deal is no longer live." }, { status: 404 });
  return NextResponse.json(deal);
}

import { NextResponse } from "next/server";
import { loadHeatmap, type HeatLevel } from "@/lib/heatmap";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const levelParam = url.searchParams.get("level");
  const level: HeatLevel = levelParam === "zone" || levelParam === "locality" ? levelParam : "city";
  const parent = url.searchParams.get("parent");
  const tiles = await loadHeatmap(level, parent);
  const metric = url.searchParams.get("sizeBy") === "savings" ? "totalSaving" : "deals";
  tiles.sort((a, b) => b[metric] - a[metric]);
  return NextResponse.json(tiles);
}

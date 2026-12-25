import { compactDeal, dealsForFilter, loadBlogInventory, parseDealFilter } from "@/lib/blog-deals";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const filter = parseDealFilter(new URL(request.url).searchParams);
  const inventory = await loadBlogInventory();
  const deals = filter ? dealsForFilter(inventory, filter) : inventory;
  return Response.json({
    count: deals.length,
    deals: deals.slice(0, 12).map(compactDeal),
  });
}

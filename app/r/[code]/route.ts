import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const url = new URL(request.url);
  const project = url.searchParams.get("project");
  const broker = await prisma.broker.findFirst({
    where: { OR: [{ partnerCode: code }, { referralLinks: { some: { code } } }] },
  });
  const target = project ? `/projects/${project}` : "/";
  const response = NextResponse.redirect(new URL(target, url.origin));
  if (broker?.partnerCode) {
    response.cookies.set("truzo_ref", broker.partnerCode, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  }
  return response;
}

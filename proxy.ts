import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";
import { homeForRole, type AppRole } from "@/lib/roles";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isAdmin = pathname.startsWith("/admin");
  const isBroker = pathname.startsWith("/broker");
  const isPartner = pathname.startsWith("/partner") && pathname !== "/partner/login";
  const isAccount = pathname.startsWith("/account");
  if (!isAdmin && !isBroker && !isPartner && !isAccount) return NextResponse.next();

  const role = req.auth?.user?.role as AppRole | undefined;
  if (!req.auth?.user || !role) {
    const url = new URL(isPartner || isBroker ? "/partner/login" : "/login", req.nextUrl);
    if (!isPartner && !isBroker) url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  if (isAdmin && role !== "ADMIN") return NextResponse.redirect(new URL(homeForRole(role), req.nextUrl));
  if ((isBroker || isPartner) && role !== "BROKER") {
    const url = new URL("/partner/login", req.nextUrl);
    url.searchParams.set("notice", "partners");
    return NextResponse.redirect(url);
  }
  if (isAccount && role !== "BUYER") return NextResponse.redirect(new URL(homeForRole(role), req.nextUrl));
  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/broker/:path*", "/partner/:path*", "/account/:path*"],
};

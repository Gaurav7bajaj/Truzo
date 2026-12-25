import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { homeForRole, type AppRole } from "@/lib/roles";

export async function requireRole(role: AppRole) {
  const session = await auth();
  if (!session?.user) {
    redirect(role === "BROKER" ? "/partner/login" : `/login?callbackUrl=${homeForRole(role)}`);
  }
  if (session.user.role !== role) {
    redirect(role === "BROKER" ? "/partner/login?notice=partners" : homeForRole(session.user.role));
  }
  return session.user;
}

export type AppRole = "BUYER" | "BROKER" | "ADMIN";

export function homeForRole(role: AppRole): string {
  if (role === "ADMIN") return "/admin";
  if (role === "BROKER") return "/partner/dashboard";
  return "/account";
}

export function safeCallbackPath(callbackUrl: string | null, role: AppRole): string {
  if (!callbackUrl || !callbackUrl.startsWith("/") || callbackUrl.startsWith("//")) {
    return homeForRole(role);
  }
  if (callbackUrl.startsWith("/admin") && role !== "ADMIN") return homeForRole(role);
  if (callbackUrl.startsWith("/broker") && role !== "BROKER") return homeForRole(role);
  if (callbackUrl.startsWith("/partner") && role !== "BROKER") return homeForRole(role);
  if (callbackUrl.startsWith("/account") && role !== "BUYER") return homeForRole(role);
  return callbackUrl;
}

import Link from "next/link";
import type { ReactNode } from "react";
import { auth } from "@/auth";
import { logout } from "@/lib/auth-actions";
import { homeForRole } from "@/lib/roles";

export async function PortalFrame({ children }: { children: ReactNode }) {
  const session = await auth();
  const role = session?.user.role;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-gold-500/30 bg-ivory-50">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href={role ? homeForRole(role) : "/"} className="font-display text-xl text-pine-900">
            GAP
          </Link>
          <div className="flex items-center gap-3 text-sm">
            {role ? (
              <form action={logout}>
                <button className="rounded-xl bg-pine-900 px-3 py-2 text-ivory-50" type="submit">
                  Sign out
                </button>
              </form>
            ) : (
              <Link href="/login" className="rounded-xl bg-pine-900 px-3 py-2 text-ivory-50">
                Login
              </Link>
            )}
          </div>
        </div>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}

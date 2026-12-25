import Link from "next/link";
import { auth } from "@/auth";
import { logout } from "@/lib/auth-actions";
import { homeForRole } from "@/lib/roles";

export async function SiteHeader() {
  const session = await auth();
  const role = session?.user.role;

  return (
    <header className="sticky top-0 z-40 border-b border-gold-500/30 bg-ivory-50/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="font-display text-xl text-pine-900">
          GAP
        </Link>
        <nav className="flex items-center gap-2 text-sm sm:gap-4">
          <Link href="/design" className="text-pine-900">
            Design
          </Link>
          {role ? (
            <>
              <Link href={homeForRole(role)} className="hidden text-pine-900 sm:inline">
                {session.user.name}
              </Link>
              <form action={logout}>
                <button className="rounded-xl bg-pine-900 px-3 py-2 text-ivory-50" type="submit">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link href="/login" className="rounded-xl bg-pine-900 px-3 py-2 text-ivory-50">
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

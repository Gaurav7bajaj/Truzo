import type { Metadata } from "next";
import { requireRole } from "@/lib/authz";
import { prisma } from "@/lib/db";
import { formatINR, formatPhone } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireRole("BUYER");
  const profile = await prisma.user.findUnique({ where: { id: user.id } });

  const rows = [
    ["Name", profile?.name ?? user.name],
    ["Email", profile?.email ?? "—"],
    ["Phone", profile?.phone ? formatPhone(profile.phone) : "—"],
    ["City", profile?.city ?? "—"],
    [
      "Budget",
      profile?.budgetMin && profile.budgetMax ? `${formatINR(profile.budgetMin)} – ${formatINR(profile.budgetMax)}` : "—",
    ],
  ];

  return (
    <section>
      <h1 className="font-sans text-[2rem] font-bold text-ink-900">Profile</h1>
      <dl className="mt-6 divide-y divide-sand-100">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]">
            <dt className="text-sm text-ink-500">{label}</dt>
            <dd className="text-ink-900">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

import Link from "next/link";
import { DemoPill } from "@/components/layout/demo-pill";
import { prisma } from "@/lib/db";

export async function BuyerFooter() {
  let rera = "DLRERA2026A0001";
  try {
    const setting = await prisma.setting.findUnique({ where: { key: "footer.reraSample" } });
    if (typeof setting?.value === "string") rera = setting.value;
  } catch {
    rera = "DLRERA2026A0001";
  }

  return (
    <footer className="bg-night pb-24 text-[#CFC6B2] md:pb-0">
      <div className="site-wrap grid gap-10 py-16 md:grid-cols-4">
        <div>
          <p className="font-display text-4xl font-medium text-white">Truzo</p>
          <p className="mt-2 max-w-[240px] text-[13px] leading-6">Verified property deals with one local expert by your side.</p>
        </div>
        <FooterColumn
          title="Blog"
          links={[
            ["Buying guides", "/blog/category/buying-guides"],
            ["Home loans", "/blog/category/home-loans"],
            ["RERA & legal", "/blog/category/rera-legal"],
            ["Locality guides", "/blog/category/locality-guides"],
            ["All articles", "/blog"],
          ]}
        />
        <FooterColumn
          title="Collections"
          links={[
            ["Growing Projects", "/growing"],
            ["Ready to Move", "/ready-to-move"],
            ["Luxury", "/luxury"],
            ["Deals for You", "/"],
          ]}
        />
        <FooterColumn
          title="Company"
          links={[
            ["About", "/about"],
            ["Home Loans", "/home-loans"],
            ["Contact", "/contact"],
            ["Privacy & Terms", "/privacy"],
          ]}
        />
      </div>
      <div className="border-t border-[#2E2920]">
        <div className="site-wrap flex flex-col gap-3 py-5 text-[12px] text-[#A39A86] md:flex-row md:items-center md:justify-between">
          <p>Articles are for information only, not legal or financial advice.</p>
          <p>Sample RERA agent {rera}</p>
          <p>Images are artist&apos;s impressions</p>
          <p>© 2026 Truzo</p>
          <DemoPill />
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: string[][] }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-[0.26em] text-gold-on-dark">{title}</p>
      <ul className="mt-4 space-y-2 text-sm">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link href={href ?? "/"}>{label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

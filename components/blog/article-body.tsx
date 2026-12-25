import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import type { ReactNode } from "react";
import { Callout, DealRail, StampDutyTable } from "@/components/blog/mdx-blocks";
import dynamic from "next/dynamic";
const EMICalculator = dynamic(() => import("@/components/blog/emi-embed").then((mod) => mod.EMICalculator));
import { headingId } from "@/lib/blog";

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node && typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

export async function ArticleBody({ source }: { source: string }) {
  const seen = new Map<string, number>();
  const idFor = (children: ReactNode) => {
    const base = headingId(textOf(children));
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count ? `${base}-${count + 1}` : base;
  };
  const { content } = await compileMDX({
    source,
    options: {
      blockJS: false,
      mdxOptions: { remarkPlugins: [remarkGfm] },
    },
    components: {
      Callout,
      EMICalculator,
      DealRail,
      StampDutyTable,
      h2: ({ children }) => <h2 id={idFor(children)}>{children}</h2>,
      h3: ({ children }) => <h3 id={idFor(children)}>{children}</h3>,
      table: ({ children }) => (
        <div className="blog-table">
          <table>{children}</table>
        </div>
      ),
    },
  });
  return content;
}

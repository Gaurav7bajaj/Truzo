import { ImageResponse } from "next/og";
import { postBySlug } from "@/lib/blog";

export const alt = "The Truzo Journal article";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = postBySlug(slug);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#F6F3EC", padding: 72, color: "#17140E" }}>
        <div style={{ display: "flex", color: "#8A6A12", fontSize: 28, letterSpacing: 6 }}>THE TRUZO JOURNAL</div>
        <div style={{ display: "flex", fontSize: 64, lineHeight: 1.08 }}>{post?.title ?? "The Truzo Journal"}</div>
        <div style={{ display: "flex", width: 120, height: 6, background: "#C9A227" }} />
      </div>
    ),
    { ...size },
  );
}

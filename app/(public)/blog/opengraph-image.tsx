import { ImageResponse } from "next/og";

export const alt = "The Truzo Journal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#F6F3EC", padding: 72, color: "#17140E" }}>
        <div style={{ display: "flex", color: "#8A6A12", fontSize: 28, letterSpacing: 6 }}>THE TRUZO JOURNAL</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 78, lineHeight: 1.05 }}>Buy smarter, not slower</div>
          <div style={{ marginTop: 24, fontSize: 28, color: "#5C564B" }}>Guides on prices, home loans, RERA and neighbourhoods.</div>
        </div>
        <div style={{ display: "flex", width: 120, height: 6, background: "#C9A227" }} />
      </div>
    ),
    { ...size },
  );
}

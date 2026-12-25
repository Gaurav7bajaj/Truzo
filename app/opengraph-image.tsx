import { ImageResponse } from "next/og";

export const alt = "Truzo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0F2A2E",
          padding: "72px",
          color: "#F7F4EE",
        }}
      >
        <div style={{ display: "flex", color: "#D9C29A", fontSize: 28, letterSpacing: 4 }}>
          TRUZO
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, lineHeight: 1.05 }}>Homes, chosen with care.</div>
          <div style={{ marginTop: 24, fontSize: 28, color: "#D9C29A" }}>Delhi · Gurugram · Noida · Ghaziabad</div>
        </div>
      </div>
    ),
    { ...size },
  );
}

import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/names";

export const alt = APP_NAME;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#3b2f7a", color: "#ffffff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "#f2994a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, color: "#1c1730", fontWeight: 700 }}>T</div>
          <div style={{ fontSize: 34, fontWeight: 600 }}>{APP_NAME}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2, whiteSpace: "pre" }}>{"Run your fest\nwithout eight arms."}</div>
          <div style={{ fontSize: 32, color: "#ddd8f5" }}>Tasks, pages and tables. Free for college teams.</div>
        </div>
      </div>
    ),
    size,
  );
}

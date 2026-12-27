import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#08796a" }}>
      <svg width="180" height="180" viewBox="0 0 64 64">
        <path d="M18 17h20a9 9 0 0 1 0 18H27m-9-9h20M18 47h20a9 9 0 0 0 0-18" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
      </svg>
    </div>,
    size,
  );
}

import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "d3CRM: website forms, a shared inbox and a clear next step";

const ROWS = [
  { name: "Maya Reynolds", text: "A new home for our brand", owner: "Alex", next: "Today" },
  { name: "Jordan Lee", text: "Website for a growing team", owner: "Jamie", next: "Tomorrow" },
  { name: "Samira Khan", text: "Let’s talk about our launch", owner: "Alex", next: "Next week" },
];

/** The picture that a chat or a social network shows beside a link to the site. */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px 0", background: "#fff", color: "#1b1b1f" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32 }}>
        <svg width="52" height="52" viewBox="0 0 64 64">
          <rect width="64" height="64" rx="14" fill="#08796a" />
          <path d="M18 17h20a9 9 0 0 1 0 18H27m-9-9h20M18 47h20a9 9 0 0 0 0-18" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
        d3CRM
      </div>
      <div style={{ display: "flex", flexDirection: "column", fontSize: 68, lineHeight: 1.12, letterSpacing: -2.5 }}>
        <span>Website forms. Shared inbox.</span>
        <span>A clear next step.</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", border: "2px solid #dedee3", borderBottom: "0", borderRadius: "18px 18px 0 0", fontSize: 25 }}>
        {ROWS.map(({ name, text, owner, next }, index) => (
          <div key={name} style={{ display: "flex", alignItems: "center", height: 76, padding: "0 32px", borderTop: index ? "2px solid #ececef" : "0" }}>
            <span style={{ width: 230 }}>{name}</span>
            <span style={{ flex: 1, color: "#62626b" }}>{text}</span>
            <span style={{ width: 130 }}>{owner}</span>
            <span style={{ width: 130, color: index ? "#62626b" : "#08796a" }}>{next}</span>
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}

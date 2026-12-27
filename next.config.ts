import type { NextConfig } from "next";

// Pages with the email addresses of customers. Cloudflare rewrites every address it finds in a page, to hide it from
// robots. React then finds other text than it sent and draws the page twice. `no-transform` switches that off; no robot
// can see these pages. The rest is what Next.js sends for them itself.
const PRIVATE_PAGES = ["dashboard", "submissions", "follow-ups", "forms", "clients", "templates", "reports", "activity", "settings", "invitations", "oauth"];
const privateHeaders = [{ key: "Cache-Control", value: "private, no-cache, no-store, max-age=0, must-revalidate, no-transform" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
      ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
    ] }, ...PRIVATE_PAGES.map(page => ({ source: `/${page}/:path*`, headers: privateHeaders }))];
  },
};

export default nextConfig;

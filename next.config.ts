import type { NextConfig } from "next";

// Security headers for every response. Public pages are prerendered, so the policy can't use
// per-request nonces; Next's inline scripts and the inline styles that animations set need
// 'unsafe-inline'. Everything else is limited to the site itself. Over https (the live site)
// insecure requests are upgraded and browsers are told to keep using https.
const secure = (process.env.SITE_URL ?? "").startsWith("https://");
const dev = process.env.NODE_ENV === "development";
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(secure ? ["upgrade-insecure-requests"] : []),
].join("; ");
const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(secure ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Until the new design has its own contact and project pages, their addresses (used by the
  // dashboard's previews and by shared links) open the previous design's.
  async redirects() {
    return [
      { source: "/contact", destination: "/fly/contact", permanent: false },
      { source: "/projects/:slug", destination: "/fly/projects/:slug", permanent: false },
    ];
  },
  output: "standalone",
  // Development only: lets a phone on the same Wi-Fi open the site at this computer's address.
  allowedDevOrigins: ["192.168.*.*"],
  // Share cards (src/lib/share-card.tsx) read these fonts on the server.
  outputFileTracingIncludes: { "/**": ["./src/assets/fonts/*.ttf"] },
  cacheComponents: true,
  partialPrefetching: true,
  images: { localPatterns: [{ pathname: "/media/**" }] },
  // Uploads (images and the CV, up to 5 MB) are sent to Server Actions.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

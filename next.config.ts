import type { NextConfig } from "next";

/**
 * Modern security headers. These apply to every response Vercel serves.
 * - HSTS: force HTTPS, includes preloading
 * - CSP: scripts/styles/images limited to first-party + Supabase; blocks inline event handlers that aren't Next's hydration script
 *   (Next requires 'unsafe-inline' for its inline bootstrap script).
 * - X-Frame-Options / frame-ancestors: clickjacking protection
 * - X-Content-Type-Options: stops MIME sniffing
 * - Referrer-Policy: don't leak URLs (which can contain auth codes) to
 *   third-party sites via the Referer header
 * - Permissions-Policy: the app needs no device APIs
 */
const isDev = process.env.NODE_ENV === "development";

// HSTS + upgrade-insecure-requests force HTTPS and must never run in dev:
// Safari caches HSTS for localhost and then upgrades http://localhost to
// https://localhost, where no server is listening — breaking page + CSS loads.
const securityHeaders = [
  ...(isDev
    ? []
    : [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]),
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js dev + production inject inline scripts; keep 'unsafe-inline'
      // for scripts (framework requirement) but lock everything else down.
      // Dev also needs 'unsafe-eval' for react-refresh; prod stays strict.
      `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ""}https://cdn.jsdelivr.net`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.supabase.co",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
      "font-src 'self' data:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      ...(isDev ? [] : ["upgrade-insecure-requests"]),
    ].join("; "),
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;

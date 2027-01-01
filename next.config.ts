import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy: which outside sites the browser may load from.
 * Add a site here if a new feature loads something from it (a video host, a widget, a script).
 */
const csp = [
  "default-src 'self'",
  // Next.js needs inline scripts; Turnstile loads from Cloudflare, Google Analytics from Google.
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://www.googletagmanager.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Map tiles (OpenStreetMap, OpenTopoMap, USGS, Esri), NPS photos and video thumbnails.
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob: https:",
  // The browser only talks to our own /api, plus Turnstile (Cloudflare) and Google Analytics.
  `connect-src 'self' https://challenges.cloudflare.com https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://blob.vercel-storage.com https://*.blob.vercel-storage.com${dev ? " ws:" : ""}`,
  // Embedded videos and the Turnstile box.
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  // Forms post to our own site, which may send the browser on to Stripe Checkout or the billing portal.
  "form-action 'self' https://checkout.stripe.com https://billing.stripe.com",
  // No other site may show TrailsTV inside a frame (stops click-jacking).
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(dev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" }, // older browsers; frame-ancestors above covers new ones
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Turn off browser features the site never uses. Location stays on for "near me" features.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), payment=(), usb=(), geolocation=(self), browsing-topics=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  // Flat files in /content are read at build time and bundled into server functions.
  outputFileTracingIncludes: {
    "/**": ["./content/**/*"],
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "www.nps.gov" }, { protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

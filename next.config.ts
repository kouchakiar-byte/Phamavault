import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
        ],
      },
      {
        source: "/:lang/account/reset",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
  // Handbook PDFs moved behind /api/free-handbooks (earlier issues are for subscribers); old links keep working.
  async redirects() {
    return [
      { source: "/fa/rnd/:path*", destination: "/fa", permanent: false },
      { source: "/en/rnd/:path*", destination: "/en", permanent: false },
      { source: "/downloads/pharmavault-:slug-handbook.pdf", destination: "/api/free-handbooks/:slug", permanent: false },
    ];
  },
};

export default nextConfig;

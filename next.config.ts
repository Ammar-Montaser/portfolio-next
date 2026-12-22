import type { NextConfig } from "next";

// Images and videos in public/ keep their names when they change, so cache them for a day and
// refresh in the background. Production only: in development a cached file hides your edits.
const assetCache =
  process.env.NODE_ENV === "production"
    ? [
        {
          source: "/:dir(hype|me|moments|story|work)/:path*",
          headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
        },
      ]
    : [];

const nextConfig: NextConfig = {
  output: "standalone", // self-contained server for the container, see Dockerfile
  poweredByHeader: false,
  images: { unoptimized: true }, // photos are already sized by hand, so the public resizing endpoint stays off
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // YouTube's player refuses to play without a referrer, so don't tighten this to no-referrer
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      ...assetCache,
    ];
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.ammarmontaser.com" }],
        destination: "https://ammarmontaser.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;

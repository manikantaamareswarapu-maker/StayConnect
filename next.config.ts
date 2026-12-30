import type { NextConfig } from "next";

// The static export is for a database-disconnected hosting preview only.
// Normal local/server builds retain the original Next.js settings.
const staticPreview = process.env.STAYCONNECT_STATIC_PREVIEW === "1";

const nextConfig: NextConfig = {
  ...(staticPreview
    ? { output: "export", images: { unoptimized: true }, trailingSlash: true }
    : { cacheComponents: true, partialPrefetching: true }),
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

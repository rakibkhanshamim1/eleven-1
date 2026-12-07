import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Audio/video uploads are proxied through route handlers, so allow large bodies.
  experimental: {
    serverActions: { bodySizeLimit: "64mb" },
  },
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

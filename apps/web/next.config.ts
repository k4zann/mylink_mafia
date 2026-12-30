import type { NextConfig } from "next";
import { API_URL } from "./src/lib/api/url";

const nextConfig: NextConfig = {
  // The badge covers the video's labels. Errors are still shown without it.
  devIndicators: false,
  // `next build` saves this destination, so API_URL must be set at build time
  // as well as at run time.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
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

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["next-mdx-remote"],
  outputFileTracingIncludes: {
    "/blog/**": ["./content/blog/**"],
    "/blog": ["./content/blog/**"],
    "/sitemap.xml": ["./content/blog/**"],
    "/*": ["./prisma/dev.db"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [{ source: "/deals", destination: "/", permanent: false }];
  },
};

export default nextConfig;

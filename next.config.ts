import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fully static site: every page is prerendered into `out/` and no server runs.
  // `cacheComponents` / `partialPrefetching` are not supported with static export.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // Vercel sets VERCEL=1 while building; this exposes that to the browser bundle.
  env: { NEXT_PUBLIC_ON_VERCEL: process.env.VERCEL ?? "" },
  experimental: {
    agentFeedback: true,
  },
  turbopack: {
    // Keep Turbopack inside this project: a stray lockfile in a parent folder
    // otherwise makes Next.js guess the root and warn about it.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

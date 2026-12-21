import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Workspace pages moved under /w/[slug]; the old top-level URLs land in the home workspace.
  async redirects() {
    return ["dashboard", "tasks", "tasks/new", "pages", "pages/new", "members", "radar"].map((p) => ({ source: `/${p}`, destination: `/w/home/${p}`, permanent: false }));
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

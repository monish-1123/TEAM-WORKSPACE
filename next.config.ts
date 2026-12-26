import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Workspace pages moved under /w/[slug]; the old top-level URLs land in the home workspace.
  async redirects() {
    return [
      ...["tasks", "pages"].map((p) => ({ source: `/${p}`, destination: `/w/home/${p}`, permanent: false })),
      // an address that names no team makes something personal
      ...["tasks", "pages"].map((p) => ({ source: `/${p}/new`, destination: `/w/me/${p}/new`, permanent: false })),
      // Home used to sit inside a workspace
      { source: "/w/:slug/dashboard", destination: "/dashboard", permanent: false },
      { source: "/upcoming", destination: "/my-tasks", permanent: false },
      // the members list now sits beside every page of a team
      { source: "/members", destination: "/w/home", permanent: false },
      { source: "/w/:slug/members", destination: "/w/:slug", permanent: false },
    ];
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

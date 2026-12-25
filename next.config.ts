import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The dev server prints each address, and these hold a sign-in code.
  logging: { incomingRequests: { ignore: [/\/auth\/callback/] } },
  // This reply sets the session cookies, so nothing in between may keep a copy.
  headers: async () => [
    {
      source: "/auth/callback",
      headers: [{ key: "Cache-Control", value: "private, no-store" }],
    },
  ],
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

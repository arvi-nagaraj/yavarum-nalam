import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The dev server prints each address, and these hold a sign-in code or an invite.
  logging: { incomingRequests: { ignore: [/\/auth\/callback/, /\/join\//] } },
  // This reply sets the session cookies, so nothing in between may keep a copy.
  headers: async () => [
    {
      source: "/auth/callback",
      headers: [{ key: "Cache-Control", value: "private, no-store" }],
    },
    {
      // The address holds the invite, so other sites must never be told it.
      source: "/join/:token",
      headers: [
        { key: "Cache-Control", value: "private, no-store" },
        { key: "Referrer-Policy", value: "strict-origin" },
      ],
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

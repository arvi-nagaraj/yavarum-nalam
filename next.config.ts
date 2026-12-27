import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // On a phone's width, its round button covered our own, so neither a test nor a person could tap them.
  devIndicators: false,
  // A mistake in a test must not stop a release. `npm run check` still checks the tests.
  typescript: { tsconfigPath: "tsconfig.build.json" },
  // The dev server prints each address, and these hold a sign-in code or an invite.
  logging: { incomingRequests: { ignore: [/\/auth\/callback/, /\/join\//] } },
  // Notebook and Home replaced the Family page, and someone may have saved its address.
  redirects: async () => [{ source: "/family", destination: "/home", permanent: false }],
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

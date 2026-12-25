// The browser's own Supabase client. It carries no login: our server keeps the session in cookies
// that page scripts can't read.

import { createBrowserClient } from "@supabase/ssr";

export function createBrowserSupabase() {
  // Next.js copies these two public settings into the page only when they are written out like this,
  // so they can't come from server/config.ts.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error("The public Supabase settings are missing");
  }

  return createBrowserClient(url, publishableKey);
}

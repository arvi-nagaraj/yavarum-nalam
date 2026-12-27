// Supabase clients that act as the signed-in person. Neither uses the secret key.
// Make a new one for every request, so one person's session can never reach another.

import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getSupabaseConnection, isProduction } from "@/server/config";

/** For pages, server actions and route handlers. The proxy has its own cookies to look after. */
export async function createServerSupabase() {
  // Whether a token is still in date depends on the time now, so never work this out in advance.
  await connection();

  const cookieStore = await cookies();

  return createSupabaseWithCookies({
    getAll: () => cookieStore.getAll(),
    setAll: (newCookies) => {
      try {
        newCookies.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
      } catch {
        // A page can't write cookies. The proxy has already renewed the session before it.
      }
    },
  });
}

export function createSupabaseWithCookies(cookieMethods: CookieMethodsServer) {
  const { url, publishableKey } = getSupabaseConnection();

  return createServerClient(url, publishableKey, {
    cookies: cookieMethods,
    cookieOptions: { httpOnly: true, secure: isProduction(), sameSite: "lax", path: "/" },
  });
}

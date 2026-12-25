// Runs before every page: renews the session, and sends signed-out people to the welcome page.

import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseWithCookies } from "@/server/access/create-server-supabase";
import { needsLogin } from "@/server/access/page-access";

export async function guardPage(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Open pages never ask Supabase, so emergency numbers still open when it is down.
  if (!needsLogin(pathname)) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createSupabaseWithCookies({
    getAll: () => request.cookies.getAll(),
    setAll: (newCookies) => {
      // The page being opened needs the renewed session too, not only the browser.
      newCookies.forEach(({ name, value }) => request.cookies.set(name, value));
      response = NextResponse.next({ request });
      newCookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
    },
  });

  // This checks the token's signature, and renews it when it is old. Keep it straight after the
  // client is made: Supabase warns that code in between can sign people out at random.
  const { data } = await supabase.auth.getClaims();

  if (!data) {
    const welcomeAddress = new URL("/welcome", request.url);
    welcomeAddress.searchParams.set("next", `${pathname}${search}`);

    const renewedCookies = response.cookies.getAll();
    response = NextResponse.redirect(welcomeAddress);
    renewedCookies.forEach((cookie) => response.cookies.set(cookie));
  }

  // One person's page or session must never be kept and served to someone else.
  response.headers.set("Cache-Control", "private, no-store");

  return response;
}

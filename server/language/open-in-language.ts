// Opens a page in the person's language. Each page is built once for each language, under
// app/[language], but the address stays the same: /home is /ta/home inside the app.

import { NextResponse, type NextRequest } from "next/server";
import { chooseLanguage, LANGUAGE_COOKIE } from "@/server/language/choose-language";

const NOT_PAGES = /^\/(?:api|auth|greetings)\//;

export function openInLanguage(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (NOT_PAGES.test(pathname)) {
    return NextResponse.next({ request });
  }

  const language = chooseLanguage(
    request.cookies.get(LANGUAGE_COOKIE)?.value,
    request.headers.get("accept-language"),
  );
  const address = request.nextUrl.clone();
  address.pathname = `/${language}${pathname === "/" ? "" : pathname}`;

  return NextResponse.rewrite(address, { request });
}

import { guardPage } from "@/server/access/guard-page";

export const proxy = guardPage;

export const config = {
  matcher:
    "/((?!_next/static|_next/image|favicon.ico|apple-icon.png|share-picture.png|robots.txt|sitemap.xml).*)",
};

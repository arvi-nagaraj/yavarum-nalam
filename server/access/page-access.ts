// Says which pages need a login, and which address is safe to open after signing in.

const PAGES_THAT_NEED_LOGIN = [
  "/home",
  "/setup",
  "/notebook",
  "/ask",
  "/settings",
  "/people",
  "/records",
  "/calls",
  "/letter",
];
const FIRST_PAGE = "/setup";
// Any address works here. It only shows whether "next" stays on the site it starts from.
const SAMPLE_SITE = "https://our-site.invalid";

export function needsLogin(path: string) {
  return PAGES_THAT_NEED_LOGIN.some((page) => path === page || path.startsWith(`${page}/`));
}

/** Only our own signed-in pages are allowed, so a link can't send anyone to another website. */
export function findSafePath(next: string | null | undefined) {
  const address = next?.startsWith("/") ? URL.parse(next, SAMPLE_SITE) : null;

  if (address?.origin !== SAMPLE_SITE || !needsLogin(address.pathname)) {
    return FIRST_PAGE;
  }

  return `${address.pathname}${address.search}`;
}

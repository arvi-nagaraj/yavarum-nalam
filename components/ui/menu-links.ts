import type { IconName } from "@/components/ui/icon";

type MenuLink = {
  href: "/home" | "/ask" | "/notebook";
  name: "home" | "ask" | "notebook";
  icon: IconName;
};

export const homeLink: MenuLink = { href: "/home", name: "home", icon: "home" };
export const askLink: MenuLink = { href: "/ask", name: "ask", icon: "ask" };
export const notebookLink: MenuLink = { href: "/notebook", name: "notebook", icon: "notebook" };

/** Home lists the people, so it stays marked on their pages, on papers and on the letter. */
export function markCurrent(link: MenuLink, openSection: string | null) {
  const isUnderHome = ["people", "records", "letter"].includes(openSection ?? "");
  const section = isUnderHome ? "home" : openSection;
  return link.href === `/${section}` ? ("page" as const) : undefined;
}

/** Home and Ask have a yellow microphone in the page, so a phone's menu doesn't add another. */
export function hasOwnMicrophone(openSection: string | null) {
  return openSection === "home" || openSection === "ask";
}

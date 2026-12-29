import type { IconName } from "@/components/ui/icon";

type MenuLink = {
  href: "/home" | "/ask" | "/notebook";
  name: "home" | "ask" | "notebook";
  icon: IconName;
};

export const MENU_LINKS: MenuLink[] = [
  { href: "/home", name: "home", icon: "home" },
  { href: "/ask", name: "ask", icon: "ask" },
  { href: "/notebook", name: "notebook", icon: "notebook" },
];

/** Home lists the people, so it stays marked on their pages and on papers. */
export function markCurrent(link: MenuLink, openSection: string | null) {
  const section = openSection === "people" || openSection === "records" ? "home" : openSection;
  return link.href === `/${section}` ? ("page" as const) : undefined;
}

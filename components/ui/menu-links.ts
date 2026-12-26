import type { IconName } from "@/components/ui/icon";

type MenuLink = {
  href: "/home" | "/ask" | "/family";
  name: "home" | "ask" | "family";
  icon: IconName;
};

export const homeLink: MenuLink = { href: "/home", name: "home", icon: "home" };
export const askLink: MenuLink = { href: "/ask", name: "ask", icon: "ask" };
export const familyLink: MenuLink = { href: "/family", name: "family", icon: "family" };

/** One person's pages sit inside Family, so Family stays marked there. So do papers. */
export function markCurrent(link: MenuLink, openSection: string | null) {
  const section = openSection === "people" || openSection === "records" ? "family" : openSection;
  return link.href === `/${section}` ? ("page" as const) : undefined;
}

/** Home and Ask have a yellow microphone in the page, so a phone's menu doesn't add another. */
export function hasOwnMicrophone(openSection: string | null) {
  return openSection === "home" || openSection === "ask";
}

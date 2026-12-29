"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { markCurrent, MENU_LINKS } from "@/components/ui/menu-links";
import { usePhrases } from "@/hooks/use-phrases";

export function TabBar({ openSection }: { openSection: string | null }) {
  const { menu } = usePhrases();

  return (
    <nav className="yn-bar" aria-label={menu.label}>
      {MENU_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="nav"
          aria-current={markCurrent(link, openSection)}
        >
          <Icon name={link.icon} />
          {menu[link.name]}
        </Link>
      ))}
    </nav>
  );
}

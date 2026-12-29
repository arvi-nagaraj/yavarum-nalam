"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/ui/logo";
import { markCurrent, MENU_LINKS } from "@/components/ui/menu-links";
import { usePhrases } from "@/hooks/use-phrases";
import type { ReactNode } from "react";

type SideNavProps = { openSection: string | null; signOut: ReactNode };

export function SideNav({ openSection, signOut }: SideNavProps) {
  const { ask, menu } = usePhrases();

  return (
    <nav className="yn-side body" aria-label={menu.label}>
      <Link href="/home" className="mb-5 text-ink!">
        <Logo />
      </Link>
      {MENU_LINKS.map((link) => (
        <Link key={link.href} href={link.href} aria-current={markCurrent(link, openSection)}>
          <Icon name={link.icon} />
          {/* A phone's menu has no room for the full name. */}
          {link.name === "ask" ? ask.title : menu[link.name]}
        </Link>
      ))}
      <Link
        href="/emergency"
        className="mt-auto"
        aria-current={openSection === "emergency" ? "page" : undefined}
      >
        <Icon name="firstAid" />
        {menu.emergency}
      </Link>
      <Link href="/settings" aria-current={openSection === "settings" ? "page" : undefined}>
        <Icon name="settings" />
        {menu.settings}
      </Link>
      {signOut}
    </nav>
  );
}

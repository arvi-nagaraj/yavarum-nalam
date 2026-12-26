"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { askLink, familyLink, homeLink, markCurrent } from "@/components/ui/menu-links";
import { usePhrases } from "@/hooks/use-phrases";

export function SideNav({ openSection }: { openSection: string | null }) {
  const phrases = usePhrases();
  return (
    <nav className="yn-side" aria-label={phrases.menu.label}>
      <div className="yn-side-name">
        <KolamMark />
        <span className="fact font-serif! font-normal!">{phrases.app.name}</span>
      </div>
      {/* Yellow, except on Home, where the question box is already there. Tamil needs two lines. */}
      <Link
        href={askLink.href}
        className={`${markCurrent(homeLink, openSection) ? "mb-3" : "yn-side-ask"} body-strong py-2! leading-snug!`}
        aria-current={markCurrent(askLink, openSection)}
      >
        <Icon name={askLink.icon} />
        {/* A phone's menu has no room for the full name. */}
        {phrases.ask.title}
      </Link>
      {[homeLink, familyLink].map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="body-strong"
          aria-current={markCurrent(link, openSection)}
        >
          <Icon name={link.icon} />
          {phrases.menu[link.name]}
        </Link>
      ))}
      <Link
        href="/emergency"
        className="body-strong mt-auto"
        aria-current={openSection === "emergency" ? "page" : undefined}
      >
        {phrases.menu.emergency}
      </Link>
      <Link
        href="/settings"
        className="body-strong"
        aria-current={openSection === "settings" ? "page" : undefined}
      >
        {phrases.menu.settings}
      </Link>
    </nav>
  );
}

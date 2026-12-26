import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { askLink, familyLink, homeLink, markCurrent } from "@/components/ui/menu-links";
import { phrases } from "@/shared/phrases/en";

export function SideNav({ openSection }: { openSection: string | null }) {
  return (
    <nav className="yn-side" aria-label={phrases.menu.label}>
      <div className="yn-side-name">
        <KolamMark />
        <span className="fact font-serif! font-normal!">{phrases.app.name}</span>
      </div>
      {/* Yellow on every page, so it always looks like the same button. */}
      <Link
        href={askLink.href}
        className="yn-side-ask body-strong"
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
          {link.label}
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

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { familyLink, homeLink, markCurrent } from "@/components/ui/menu-links";
import { phrases } from "@/shared/phrases/en";

export function SideNav({ openSection }: { openSection: string | null }) {
  return (
    <nav className="yn-side" aria-label={phrases.menu.label}>
      <div className="yn-side-name">
        <KolamMark />
        <span className="fact font-serif! font-normal!">{phrases.app.name}</span>
      </div>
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
        href="/settings"
        className="body-strong mt-auto"
        aria-current={openSection === "settings" ? "page" : undefined}
      >
        {phrases.menu.settings}
      </Link>
    </nav>
  );
}

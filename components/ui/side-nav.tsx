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
        <span className="lead font-serif! font-normal!">{phrases.app.name}</span>
      </div>
      {[askLink, homeLink, familyLink].map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={link === askLink ? "yn-side-ask lead" : "body-strong"}
          aria-current={markCurrent(link, openSection)}
        >
          <Icon name={link.icon} />
          {link.label}
        </Link>
      ))}
      <Link href="/settings" className="body-strong mt-auto">
        {phrases.menu.settings}
      </Link>
    </nav>
  );
}

import Link from "next/link";
import { AskButton } from "@/components/ui/ask-button";
import { Icon } from "@/components/ui/icon";
import { askLink, familyLink, homeLink, markCurrent } from "@/components/ui/menu-links";
import { phrases } from "@/shared/phrases/en";

export function TabBar({ openSection }: { openSection: string | null }) {
  return (
    <nav className="yn-bar" aria-label={phrases.menu.label}>
      {[homeLink, askLink, familyLink].map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={link === askLink ? "yn-bar-ask nav" : "nav"}
          aria-current={markCurrent(link, openSection)}
        >
          {link === askLink ? <AskButton isRaised /> : <Icon name={link.icon} />}
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

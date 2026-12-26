import Link from "next/link";
import { AskButton } from "@/components/ui/ask-button";
import { Icon } from "@/components/ui/icon";
import { askLink, familyLink, homeLink, markCurrent } from "@/components/ui/menu-links";
import { phrases } from "@/shared/phrases/en";

export function TabBar({ openSection }: { openSection: string | null }) {
  // Ask has its own large microphone, and a second one here would do nothing.
  const raisedLink = openSection === "ask" ? null : askLink;

  return (
    <nav className="yn-bar" aria-label={phrases.menu.label}>
      {[homeLink, askLink, familyLink].map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={link === raisedLink ? "yn-bar-ask nav" : "nav"}
          aria-current={markCurrent(link, openSection)}
        >
          {link === raisedLink ? <AskButton isRaised /> : <Icon name={link.icon} />}
          {link.label}
        </Link>
      ))}
    </nav>
  );
}

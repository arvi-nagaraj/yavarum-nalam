"use client";

import Link from "next/link";
import { AskButton } from "@/components/ui/ask-button";
import { Icon } from "@/components/ui/icon";
import {
  askLink,
  notebookLink,
  hasOwnMicrophone,
  homeLink,
  markCurrent,
} from "@/components/ui/menu-links";
import { usePhrases } from "@/hooks/use-phrases";

export function TabBar({ openSection }: { openSection: string | null }) {
  const phrases = usePhrases();
  const raisedLink = hasOwnMicrophone(openSection) ? null : askLink;

  return (
    <nav className="yn-bar" aria-label={phrases.menu.label}>
      {[homeLink, askLink, notebookLink].map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={link === raisedLink ? "yn-bar-ask nav" : "nav"}
          aria-current={markCurrent(link, openSection)}
        >
          {link === raisedLink ? <AskButton isRaised /> : <Icon name={link.icon} />}
          {phrases.menu[link.name]}
        </Link>
      ))}
    </nav>
  );
}

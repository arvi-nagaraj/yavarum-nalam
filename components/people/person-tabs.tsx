"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePhrases } from "@/hooks/use-phrases";

const TABS = ["medicines", "health", "visits", "doctors"] as const;

export function PersonTabs({ personId, name }: { personId: string; name: string }) {
  const phrases = usePhrases();
  const pathname = usePathname();

  return (
    <nav className="yn-tabs body-strong mt-2 flex-wrap gap-x-4!" aria-label={name}>
      {TABS.map((tab) => {
        const href = `/people/${personId}/${tab}`;

        return (
          <Link key={tab} href={href} aria-current={pathname === href ? "page" : undefined}>
            {phrases.titles[tab]}
          </Link>
        );
      })}
    </nav>
  );
}

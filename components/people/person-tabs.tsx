"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { phrases } from "@/shared/phrases/en";

const TABS = ["medicines", "health", "visits", "doctors"] as const;

export function PersonTabs({ personId, name }: { personId: string; name: string }) {
  const pathname = usePathname();

  return (
    <nav className="yn-tabs body-strong mt-2 flex-wrap" aria-label={name}>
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

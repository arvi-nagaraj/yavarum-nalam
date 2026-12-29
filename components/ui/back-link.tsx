import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { ICON_TIP } from "@/components/ui/round-button";
import type { ComponentProps } from "react";

/**
 * With an `aria-label` and no words, a laptop shows the label as a tooltip.
 * The margin puts the arrow itself on the page's edge, not the empty space around it.
 */
export function BackLink({ children, ...linkProps }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={`yn-back body -ml-2! ${children ? "" : `${ICON_TIP} min-w-(--tap-min)`}`}
      {...linkProps}
    >
      <Icon name="back" />
      {children}
    </Link>
  );
}

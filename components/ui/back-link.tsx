import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import type { ComponentProps } from "react";

export function BackLink({ children, ...linkProps }: ComponentProps<typeof Link>) {
  return (
    <Link className="yn-back body" {...linkProps}>
      <Icon name="back" size={20} />
      {children}
    </Link>
  );
}

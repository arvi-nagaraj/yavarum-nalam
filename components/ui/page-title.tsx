import { BackLink } from "@/components/ui/back-link";
import type { ReactNode } from "react";

type PageTitleProps = {
  children: ReactNode;
  backHref: string;
  backLabel: string;
};

/** The title of a page that opens from Home. Only a phone needs the arrow: a laptop has the menu. */
export function PageTitle({ children, backHref, backLabel }: PageTitleProps) {
  return (
    <div className="flex items-center">
      <div className="-mr-2 flex flex-none laptop:hidden [.yn-header_&]:pt-2">
        <BackLink href={backHref} aria-label={backLabel} />
      </div>
      <h1 className="title min-w-0 wrap-anywhere">{children}</h1>
    </div>
  );
}

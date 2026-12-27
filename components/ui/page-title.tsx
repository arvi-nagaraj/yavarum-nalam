import { BackLink } from "@/components/ui/back-link";
import type { ReactNode } from "react";

type PageTitleProps = {
  children: ReactNode;
  backHref: string;
  backLabel: string;
  /** For a page that goes back to Home, which a laptop has in its side menu. */
  isBackOnPhoneOnly?: boolean;
};

/** A title with the way back on the same line. On a laptop the arrow hangs in the page's margin. */
export function PageTitle(props: PageTitleProps) {
  const { children, backHref, backLabel, isBackOnPhoneOnly = false } = props;

  return (
    <div className="flex items-center">
      <div
        className={`-mr-2 -ml-2 flex flex-none laptop:-mr-3 laptop:-ml-[calc(var(--tap-min)-var(--space-3))] [.yn-header_&]:pt-2 ${isBackOnPhoneOnly ? "laptop:hidden" : ""}`}
      >
        <BackLink href={backHref} aria-label={backLabel} />
      </div>
      <h1 className="title min-w-0 wrap-anywhere">{children}</h1>
    </div>
  );
}

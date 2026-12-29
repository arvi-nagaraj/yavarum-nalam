import type { ReactNode } from "react";

type ReadPageProps = {
  children: ReactNode;
  /** For a page with two columns on a laptop. */
  isWide?: boolean;
};

/** A page to read, beside the menu on a laptop. */
export function ReadPage({ children, isWide = false }: ReadPageProps) {
  return (
    // On a laptop the space at the sides is added, so lists are as wide here as on a wide page.
    <div
      className={`${isWide ? "max-w-page" : "max-w-read-width laptop:max-w-[calc(var(--read-width)+var(--space-7)*2)]"} page-column flex w-full flex-1 flex-col gap-4 px-5 pt-5 pb-5 laptop:px-7 laptop:pt-[calc(var(--space-6)+6px)] print:p-0!`}
    >
      {children}
    </div>
  );
}

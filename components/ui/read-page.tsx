import type { ReactNode } from "react";

/** A page to read, beside the menu on a laptop. */
export function ReadPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full max-w-read-width flex-1 flex-col gap-4 px-5 pt-7 pb-5 laptop:px-7">
      {children}
    </div>
  );
}

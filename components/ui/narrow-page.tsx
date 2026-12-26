import type { ReactNode } from "react";

/** A page with one job, such as a form. On a laptop it keeps the width of a phone. */
export function NarrowPage({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-phone-width flex-1 flex-col gap-4 px-5 pt-7 pb-5">
      {children}
    </div>
  );
}

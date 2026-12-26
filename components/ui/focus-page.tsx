import type { ReactNode } from "react";

/** A page with one job and no menu, such as starting a family. */
export function FocusPage({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-page flex-1 flex-col gap-4 px-5 pt-7 pb-5 laptop:px-7 laptop:pb-7">
      {children}
    </div>
  );
}

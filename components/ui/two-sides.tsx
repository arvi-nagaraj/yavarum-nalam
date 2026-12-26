import type { ReactNode } from "react";

type TwoSidesProps = { about: ReactNode; children: ReactNode };

/** For a page with one job. On a laptop, what to know is on the left and what to do on the right. */
export function TwoSides({ about, children }: TwoSidesProps) {
  return (
    <div className="flex flex-1 flex-col gap-5 laptop:my-auto laptop:grid laptop:flex-none laptop:grid-cols-2 laptop:items-center laptop:gap-[calc(var(--space-7)*2)]">
      <div className="flex flex-col gap-4">{about}</div>
      <div className="flex flex-1 flex-col gap-5">{children}</div>
    </div>
  );
}

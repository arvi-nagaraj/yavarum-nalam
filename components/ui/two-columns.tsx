import type { ReactNode } from "react";

/** Two parts of a page, beside each other on a laptop and one after the other on a phone. */
export function TwoColumns({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6 laptop:grid laptop:grid-cols-2 laptop:items-start laptop:gap-x-[calc(var(--space-7)*1.5)]">
      {children}
    </div>
  );
}

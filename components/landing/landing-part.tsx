import type { ReactNode } from "react";

type LandingPartProps = { title: string; text: string; children: ReactNode };

/** One thing the app does: what it is, and beside it, how it looks. */
export function LandingPart({ title, text, children }: LandingPartProps) {
  return (
    <section className="flex flex-col gap-5 laptop:grid laptop:grid-cols-2 laptop:items-center laptop:gap-x-[calc(var(--space-7)*2)]">
      <div className="flex max-w-[400px] flex-col gap-2">
        <h2 className="title">{title}</h2>
        <p className="body yn-muted">{text}</p>
      </div>
      {children}
    </section>
  );
}

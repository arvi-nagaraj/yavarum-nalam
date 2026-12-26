import type { ReactNode } from "react";

/** One small task. On a laptop it sits together in the middle; on a phone it fills the screen. */
export function MiddleBlock({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-5 laptop:m-auto laptop:w-full laptop:max-w-phone-width laptop:flex-none">
      {children}
    </div>
  );
}

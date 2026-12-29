import type { ReactNode } from "react";

/** One small task. On a laptop it sits together in the middle; on a phone it fills the screen. */
export function MiddleBlock({
  children,
  isWide = false,
}: {
  children: ReactNode;
  isWide?: boolean;
}) {
  return (
    <div
      className={`middle-block flex flex-1 flex-col gap-5 laptop:m-auto laptop:w-full laptop:flex-none ${isWide ? "laptop:max-w-read-width" : "laptop:max-w-phone-width"}`}
    >
      {children}
    </div>
  );
}

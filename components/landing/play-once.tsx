"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Plays what is inside once, when someone scrolls to it. The movement itself is in the CSS. */
export function PlayOnce({ children }: { children: ReactNode }) {
  const element = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<"waiting" | "playing">();

  useEffect(() => {
    if (!element.current) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
        }

        setStep(entry.isIntersecting ? "playing" : "waiting");
      },
      // The first card already peeks into the screen on a laptop. Wait until it is well inside.
      { rootMargin: "0px 0px -30% 0px" },
    );
    observer.observe(element.current);

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={element} data-play={step} className="yn-play min-w-0">
      {children}
    </div>
  );
}

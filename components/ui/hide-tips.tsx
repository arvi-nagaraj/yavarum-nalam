"use client";

import { useEffect } from "react";

/** Escape hides the name of an icon button, because it can cover what is under it. */
export function HideTips() {
  useEffect(() => {
    const { dataset } = document.documentElement;

    function hide({ key }: KeyboardEvent) {
      if (key === "Escape") {
        dataset.tips = "hidden";
      }
    }

    function show() {
      delete dataset.tips;
    }

    window.addEventListener("keydown", hide);
    window.addEventListener("focusin", show);
    window.addEventListener("pointerover", show);

    return () => {
      window.removeEventListener("keydown", hide);
      window.removeEventListener("focusin", show);
      window.removeEventListener("pointerover", show);
    };
  }, []);

  return null;
}

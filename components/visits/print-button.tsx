"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { usePhrases } from "@/hooks/use-phrases";

/** Prints the page in black on white, whatever theme the screen has. */
export function PrintButton() {
  const { doctors } = usePhrases();

  useEffect(() => {
    const root = document.documentElement;
    let screenTheme = root.dataset.theme;

    // Printing from the browser's own menu comes through here too.
    function setPaperColors() {
      screenTheme = root.dataset.theme;
      root.dataset.theme = "contrast";
    }

    function setScreenColors() {
      root.dataset.theme = screenTheme;
    }

    window.addEventListener("beforeprint", setPaperColors);
    window.addEventListener("afterprint", setScreenColors);

    return () => {
      window.removeEventListener("beforeprint", setPaperColors);
      window.removeEventListener("afterprint", setScreenColors);
    };
  }, []);

  return (
    <Button look="second" icon="print" onClick={() => window.print()}>
      {doctors.printCard}
    </Button>
  );
}

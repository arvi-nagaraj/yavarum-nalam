"use client";

import { useState } from "react";
import { Kolam } from "@/components/ui/kolam";

type PlayableKolamProps = {
  className: string;
  /** Waits for a click before it draws itself, on a page that is opened every day. */
  isStillAtFirst?: boolean;
};

/** Draws itself again on a click. It is only a small pleasure, so nothing is read out or missed. */
export function PlayableKolam({ className, isStillAtFirst = false }: PlayableKolamProps) {
  const [playCount, setPlayCount] = useState(0);
  const isStill = isStillAtFirst && playCount === 0;

  return (
    <Kolam
      // A new key puts in a new drawing, which starts from its first dot.
      key={playCount}
      className={`${className} motion-safe:cursor-pointer ${isStill ? "[&_*]:animate-none!" : ""}`}
      onClick={() => setPlayCount((count) => count + 1)}
    />
  );
}

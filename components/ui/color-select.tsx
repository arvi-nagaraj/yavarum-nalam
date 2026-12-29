"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";
import { usePhrases } from "@/hooks/use-phrases";
import {
  COLOR_CHANGED,
  COLOR_CHOICES,
  readColorChoice,
  saveColorChoice,
} from "@/shared/color-choice";

/** High contrast has one set of colours, so there is nothing to choose there. */
export function ColorSelect() {
  const { settings } = usePhrases();
  const chosen = useSyncExternalStore(followChoice, readColorChoice, () => null);

  return (
    <fieldset className="border-b border-line pt-2 pb-3 in-data-[theme=contrast]:hidden">
      <legend className="body-strong">{settings.colors.title}</legend>
      <div className="grid w-fit grid-cols-3 gap-x-5 pt-2">
        {COLOR_CHOICES.map((choice) => (
          <label key={choice} className="flex cursor-pointer flex-col items-start gap-1">
            <input
              type="radio"
              name="color"
              className="peer sr-only"
              checked={choice === chosen}
              onChange={() => saveColorChoice(choice)}
            />
            {/* The colour is the button. Its own data-color keeps it, whichever one the page has. */}
            <span
              data-color={choice}
              data-theme="light"
              className="flex size-(--tap-main) items-center justify-center rounded-pill border border-on-header bg-header text-on-header peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus"
            >
              {choice === chosen && <Icon name="done" size={26} />}
            </span>
            <span className={choice === chosen ? "body-strong" : "body"}>
              {settings.colors[choice]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function followChoice(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(COLOR_CHANGED, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(COLOR_CHANGED, onChange);
  };
}

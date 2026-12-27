"use client";

import { Icon } from "@/components/ui/icon";
import { ICON_TIP, TIP_ON_LEFT } from "@/components/ui/round-button";
import { usePhrases } from "@/hooks/use-phrases";
import { switchTheme } from "@/shared/theme-choice";

/**
 * A moon in the light theme and a sun in the dark one. CSS picks which, because the server doesn't
 * know the theme. High contrast has one set of colours, so there is nothing to switch there.
 */
export function ThemeSwitch() {
  const { menu } = usePhrases();

  return (
    <button
      type="button"
      aria-label={menu.switchTheme}
      onClick={switchTheme}
      className={`${ICON_TIP} ${TIP_ON_LEFT} flex size-(--tap-min) flex-none cursor-pointer items-center justify-center rounded-pill border-0 bg-transparent p-0 text-inherit in-data-[theme=contrast]:hidden`}
    >
      <span className="in-data-[theme=dark]:hidden">
        <Icon name="dark" />
      </span>
      <span className="hidden in-data-[theme=dark]:block">
        <Icon name="light" />
      </span>
    </button>
  );
}

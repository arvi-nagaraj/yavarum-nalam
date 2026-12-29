import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { TwoColumns } from "@/components/ui/two-columns";
import { getPhrases } from "@/server/language/get-phrases";
import type { ReactNode } from "react";

/** Asks after everyone. It needs nothing from the database, so it shows at once. */
export async function HomeHeader({ children }: { children: ReactNode }) {
  const { home, menu } = await getPhrases();

  return (
    <header className="yn-header px-0! pt-5!">
      {/* The same width and columns as the page below, so their edges line up. */}
      <div className="relative w-full max-w-page px-5 laptop:px-7">
        <TwoColumns>
          <div className="flex flex-col gap-3">
            <div className="yn-split min-h-(--tap-min) items-start!">
              <h1 className="title pt-2!">{home.title}</h1>
              {/* A laptop has the first in its corner, and the second in its side menu. */}
              <div className="-mr-3 flex flex-none text-on-header laptop:hidden">
                <ThemeSwitch />
                <Link
                  href="/settings"
                  aria-label={menu.settings}
                  className={`${ROUND_BUTTON_CLASSES.onHeader} ${TIP_ON_LEFT}`}
                >
                  <Icon name="settings" />
                </Link>
              </div>
            </div>
            {children}
          </div>
        </TwoColumns>
      </div>
    </header>
  );
}

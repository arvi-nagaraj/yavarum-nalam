import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { TwoColumns } from "@/components/ui/two-columns";
import { getPhrases } from "@/server/language/get-phrases";
import type { ReactNode } from "react";

/** Asks after everyone. It needs nothing from the database, so it shows at once. */
export async function HomeHeader({ children }: { children: ReactNode }) {
  const { home, menu } = await getPhrases();

  return (
    <header className="yn-header px-0!">
      {/* The same width and columns as the page below, so their edges line up. */}
      <div className="relative w-full max-w-page px-5 laptop:px-7">
        <TwoColumns>
          <div className="flex flex-col gap-3">
            <div className="yn-split min-h-(--tap-min)">
              <h1 className="title">{home.title}</h1>
              {/* A laptop has this in its side menu. */}
              <Link
                href="/settings"
                aria-label={menu.settings}
                className={`${ROUND_BUTTON_CLASSES.onHeader} laptop:hidden!`}
              >
                <Icon name="settings" />
              </Link>
            </div>
            {children}
          </div>
        </TwoColumns>
      </div>
    </header>
  );
}

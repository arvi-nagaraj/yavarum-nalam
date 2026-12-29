import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/ui/logo";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { getPhrases } from "@/server/language/get-phrases";

/** Asks after everyone. It needs nothing from the database, so it shows at once. */
export async function HomeHeader() {
  const { home, menu } = await getPhrases();

  return (
    <header className="flex w-full max-w-app flex-col gap-3 px-5 pt-5 laptop:px-7 laptop:pt-6">
      {/* A laptop has all of these in its side menu and its corner. */}
      <div className="yn-split laptop:hidden!">
        <Logo />
        <div className="-mr-3 flex flex-none text-ink-muted">
          <ThemeSwitch />
          <Link
            href="/settings"
            aria-label={menu.settings}
            className={`${ROUND_BUTTON_CLASSES.muted} ${TIP_ON_LEFT}`}
          >
            <Icon name="settings" />
          </Link>
        </div>
      </div>
      <h1 className="title laptop:flex laptop:min-h-(--tap-min) laptop:items-center">
        {home.title}
      </h1>
    </header>
  );
}

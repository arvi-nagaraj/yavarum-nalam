import { Suspense } from "react";
import { CloseAfterSignOut } from "@/components/access/close-after-sign-out";
import { SignOut } from "@/components/access/sign-out";
import { Menu } from "@/components/ui/menu";
import { SideNav } from "@/components/ui/side-nav";
import { TabBar } from "@/components/ui/tab-bar";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import type { ReactNode } from "react";

type AppLayoutProps = {
  children: ReactNode;
  /** "side" shows it on a laptop only. */
  menu: "full" | "side" | "none";
};

/**
 * The menu sits at the bottom on a phone and on the left on a laptop.
 * Until the open page is known, Suspense shows the same menu with nothing marked.
 */
export function AppLayout({ children, menu }: AppLayoutProps) {
  // Its place is kept, so the links above it don't move when it appears.
  const signOutSpace = <span className="min-h-tap-min" />;
  const signOut = (
    <Suspense fallback={signOutSpace}>
      <SignOut place="menu" />
    </Suspense>
  );

  return (
    <div className="yn-app">
      <CloseAfterSignOut />
      {menu !== "none" && (
        <div className="hidden laptop:contents print:hidden!">
          <Suspense fallback={<SideNav openSection={null} signOut={signOutSpace} />}>
            <Menu place="left" signOut={signOut} />
          </Suspense>
        </div>
      )}
      <div className="yn-content relative">
        {/* A phone has it on Home, beside Settings, where it can't cover a long title. */}
        <div className="theme-corner absolute top-6 right-[calc(var(--space-7)-var(--space-3))] z-10 hidden text-ink-muted laptop:block print:hidden!">
          <ThemeSwitch />
        </div>
        <main className="flex flex-1 flex-col">{children}</main>
        {menu === "full" && (
          <div className="sticky bottom-0 bg-surface pt-2 laptop:hidden print:hidden">
            <Suspense fallback={<TabBar openSection={null} />}>
              <Menu place="bottom" />
            </Suspense>
          </div>
        )}
      </div>
    </div>
  );
}

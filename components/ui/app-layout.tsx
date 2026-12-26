import { Suspense } from "react";
import { Menu } from "@/components/ui/menu";
import { SideNav } from "@/components/ui/side-nav";
import { TabBar } from "@/components/ui/tab-bar";
import type { ReactNode } from "react";

type AppLayoutProps = {
  children: ReactNode;
  /** "side" shows it on a laptop only. */
  menu: "full" | "side" | "none";
};

/**
 * The menu sits at the bottom on a phone and on the left on a laptop, with Ask in the corner.
 * Until the open page is known, Suspense shows the same menu with nothing marked.
 */
export function AppLayout({ children, menu }: AppLayoutProps) {
  return (
    <div className="yn-app">
      {menu !== "none" && (
        <div className="hidden laptop:contents">
          <Suspense fallback={<SideNav openSection={null} />}>
            <Menu place="left" />
          </Suspense>
        </div>
      )}
      <div className="yn-content">
        <main className="flex flex-1 flex-col">{children}</main>
        {menu === "full" && (
          <div className="pointer-events-none sticky bottom-0 hidden justify-end px-7 py-5 *:pointer-events-auto laptop:flex">
            <Suspense>
              <Menu place="corner" />
            </Suspense>
          </div>
        )}
        {menu === "full" && (
          <div className="sticky bottom-0 bg-surface pt-6 laptop:hidden">
            <Suspense fallback={<TabBar openSection={null} />}>
              <Menu place="bottom" />
            </Suspense>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { needsLogin } from "@/server/access/page-access";

export const SIGNED_OUT_KEY = "signed-out-at";

/** Keeps a family's pages from coming back out of the browser's memory after someone signs out. */
export function CloseAfterSignOut() {
  const router = useRouter();

  useEffect(() => {
    // Only other tabs hear this. A reload sends them through the sign-in check.
    function reloadWhenSignedOut({ key }: StorageEvent) {
      if (key === SIGNED_OUT_KEY) {
        window.location.reload();
      }
    }

    // Back shows a remembered page without asking the server, so ask now.
    // Open pages are left alone, so emergency numbers still show without a connection.
    function askServerAgain() {
      if (needsLogin(window.location.pathname)) {
        router.refresh();
      }
    }

    function reloadWhenRestored({ persisted }: PageTransitionEvent) {
      if (persisted && needsLogin(window.location.pathname)) {
        window.location.reload();
      }
    }

    window.addEventListener("storage", reloadWhenSignedOut);
    window.addEventListener("popstate", askServerAgain);
    window.addEventListener("pageshow", reloadWhenRestored);

    return () => {
      window.removeEventListener("storage", reloadWhenSignedOut);
      window.removeEventListener("popstate", askServerAgain);
      window.removeEventListener("pageshow", reloadWhenRestored);
    };
  }, [router]);

  return null;
}

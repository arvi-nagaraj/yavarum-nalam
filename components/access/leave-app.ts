import { SIGNED_OUT_KEY } from "@/components/access/close-after-sign-out";
import { signOut } from "@/server/access/sign-in-actions";

/** Signs out and opens a page that needs no login. */
export async function leaveApp(nextPage: "/" | "/welcome") {
  await signOut();
  // Next.js keeps visited pages hidden in the tab. Only a full page load removes them.
  window.location.replace(nextPage);
  // Tells the other open tabs.
  localStorage.setItem(SIGNED_OUT_KEY, new Date().toISOString());
}

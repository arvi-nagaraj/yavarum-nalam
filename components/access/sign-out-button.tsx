"use client";

import { SIGNED_OUT_KEY } from "@/components/access/close-after-sign-out";
import { SubmitButton } from "@/components/ui/submit-button";
import { usePhrases } from "@/hooks/use-phrases";
import { signOut } from "@/server/access/sign-in-actions";

export function SignOutButton() {
  const { settings } = usePhrases();

  async function leave() {
    await signOut();
    // Next.js keeps visited pages hidden in the tab. Only a full page load removes them.
    window.location.replace("/");
    // Tells the other open tabs.
    localStorage.setItem(SIGNED_OUT_KEY, new Date().toISOString());
  }

  return (
    <form action={leave}>
      <SubmitButton look="second">{settings.signOut}</SubmitButton>
    </form>
  );
}

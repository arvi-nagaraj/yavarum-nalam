"use client";

import { useRef } from "react";
import { SIGNED_OUT_KEY } from "@/components/access/close-after-sign-out";
import { Button } from "@/components/ui/button";
import { QuestionDialog } from "@/components/ui/question-dialog";
import { SubmitButton } from "@/components/ui/submit-button";
import { usePhrases } from "@/hooks/use-phrases";
import { signOut } from "@/server/access/sign-in-actions";

type SignOutButtonProps = {
  /** What is lost by signing out. It is asked about first. */
  warning?: string;
};

export function SignOutButton({ warning }: SignOutButtonProps) {
  const { settings } = usePhrases();
  const dialog = useRef<HTMLDialogElement>(null);

  async function leave() {
    await signOut();
    // Next.js keeps visited pages hidden in the tab. Only a full page load removes them.
    window.location.replace("/");
    // Tells the other open tabs.
    localStorage.setItem(SIGNED_OUT_KEY, new Date().toISOString());
  }

  if (!warning) {
    return (
      <form action={leave}>
        <SubmitButton look="second">{settings.signOut}</SubmitButton>
      </form>
    );
  }

  return (
    <div>
      <Button look="second" onClick={() => dialog.current?.showModal()}>
        {settings.signOut}
      </Button>
      <QuestionDialog element={dialog} question={settings.signOutQuestion}>
        <p className="body">{warning}</p>
        <div className="flex flex-col gap-3">
          <Button look="second" isWide onClick={() => dialog.current?.close()}>
            {settings.staySignedIn}
          </Button>
          <form action={leave}>
            <SubmitButton isWide>{settings.signOut}</SubmitButton>
          </form>
        </div>
      </QuestionDialog>
    </div>
  );
}

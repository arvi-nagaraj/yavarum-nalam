"use client";

import { useRef } from "react";
import { leaveApp } from "@/components/access/leave-app";
import { Button } from "@/components/ui/button";
import { QuestionDialog } from "@/components/ui/question-dialog";
import { SubmitButton } from "@/components/ui/submit-button";
import { usePhrases } from "@/hooks/use-phrases";

type SignOutButtonProps = {
  /** What is lost by signing out. It is asked about first. */
  warning?: string;
};

export function SignOutButton({ warning }: SignOutButtonProps) {
  const { settings } = usePhrases();
  const dialog = useRef<HTMLDialogElement>(null);

  if (!warning) {
    return (
      <form action={() => leaveApp("/")}>
        <SubmitButton look="link">{settings.signOut}</SubmitButton>
      </form>
    );
  }

  return (
    <div>
      <Button look="link" onClick={() => dialog.current?.showModal()}>
        {settings.signOut}
      </Button>
      <QuestionDialog element={dialog} question={settings.signOutQuestion}>
        <p className="body">{warning}</p>
        <div className="flex flex-col gap-3">
          <Button look="second" isWide onClick={() => dialog.current?.close()}>
            {settings.staySignedIn}
          </Button>
          <form action={() => leaveApp("/")}>
            <SubmitButton isWide>{settings.signOut}</SubmitButton>
          </form>
        </div>
      </QuestionDialog>
    </div>
  );
}

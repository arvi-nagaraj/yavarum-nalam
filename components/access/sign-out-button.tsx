"use client";

import { useRef } from "react";
import { leaveApp } from "@/components/access/leave-app";
import { Button } from "@/components/ui/button";
import { QuestionDialog } from "@/components/ui/question-dialog";
import { SubmitButton } from "@/components/ui/submit-button";
import { Icon } from "@/components/ui/icon";
import { usePhrases } from "@/hooks/use-phrases";
import { useFormStatus } from "react-dom";
import type { ComponentProps } from "react";

type SignOutButtonProps = {
  place: "menu" | "settings";
  /** What is lost by signing out. It is asked about first. */
  warning?: string;
};

export function SignOutButton({ place, warning }: SignOutButtonProps) {
  const { settings } = usePhrases();
  const dialog = useRef<HTMLDialogElement>(null);

  if (!warning) {
    return (
      <form action={() => leaveApp("/")}>
        {place === "menu" ? (
          <MenuButton type="submit" />
        ) : (
          <SubmitButton look="link">{settings.signOut}</SubmitButton>
        )}
      </form>
    );
  }

  return (
    <div>
      {place === "menu" ? (
        <MenuButton type="button" onClick={() => dialog.current?.showModal()} />
      ) : (
        <Button look="link" onClick={() => dialog.current?.showModal()}>
          {settings.signOut}
        </Button>
      )}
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

/** Looks like the links above it in the side menu. */
function MenuButton(props: Pick<ComponentProps<"button">, "type" | "onClick">) {
  const { settings } = usePhrases();
  const { pending: isSending } = useFormStatus();

  return (
    <button
      disabled={isSending}
      className="flex min-h-tap-min w-full cursor-pointer items-center gap-3 text-left text-ink-muted hover:text-ink"
      {...props}
    >
      <Icon name="signOut" />
      {settings.signOut}
    </button>
  );
}

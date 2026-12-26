"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";

/** The link is shown once, because the database keeps only its hash. */
export function InviteLink({ link, name }: { link: string; name: string }) {
  const { family } = usePhrases();
  const [isCopied, setIsCopied] = useState(false);
  // This appears only after a tap, so the browser is always there to ask.
  const canShare = typeof navigator.share === "function";

  async function copyLink() {
    // If copying isn't allowed, the link is still on screen to copy by hand.
    await navigator.clipboard.writeText(link).then(
      () => setIsCopied(true),
      () => {},
    );
  }

  return (
    <div className="flex flex-col gap-3 pt-2 pb-3">
      <Field
        label={fill(family.linkLabel, { name })}
        value={link}
        readOnly
        onFocus={(event) => event.target.select()}
      />
      <div className="flex flex-wrap items-center gap-4">
        {canShare && (
          <Button
            onClick={() => {
              // Closing the share menu counts as an error, and needs no message.
              navigator.share({ text: fill(family.message, { link }) }).catch(() => {});
            }}
          >
            {family.share}
          </Button>
        )}
        <Button look={canShare ? "link" : "main"} onClick={() => void copyLink()}>
          <span role="status">{isCopied ? family.copied : family.copy}</span>
        </Button>
      </div>
      <p className="small yn-muted">{family.linkText}</p>
    </div>
  );
}

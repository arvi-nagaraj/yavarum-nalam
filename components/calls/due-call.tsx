"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { recordCall, remindTomorrow } from "@/server/calls/call-actions";
import { KolamMark } from "@/components/ui/kolam-mark";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import { reminderSchema } from "@/shared/schemas/call";
import { sendToApi } from "@/shared/send-to-api";

type DueCallProps = {
  personId: string;
  name: string;
  phone: string | null;
  /** Null means it must be written, which happens while the rest of Home shows. */
  reminder: string | null;
};

/** Who to call today, in Sarvam's own words. The buttons work before those words arrive. */
export function DueCall({ personId, name, phone, reminder }: DueCallProps) {
  const { calls, language } = usePhrases();
  const [written, setWritten] = useState(reminder);
  const [hasFailed, setHasFailed] = useState(false);
  const [isSaving, startSaving] = useTransition();
  const [tapped, setTapped] = useState<"called" | "tomorrow" | null>(null);
  const hasAsked = useRef(false);

  useEffect(() => {
    // React may run this twice, and each time would use some of the day's limit.
    if (written || hasAsked.current) {
      return;
    }

    hasAsked.current = true;
    void sendToApi("/api/reminders", {}, reminderSchema).then((result) =>
      // The name and the buttons are enough without it, so a failure needs no message.
      setWritten("data" in result ? result.data.reminder : ""),
    );
  });

  function save(button: "called" | "tomorrow", action: (personId: string) => Promise<boolean>) {
    setTapped(button);
    startSaving(async () => setHasFailed(await action(personId)));
  }

  const callLabel = fill(calls.call, { name });
  const calledLabel = fill(calls.called, { name });

  return (
    <article className="flex flex-col gap-4 pt-3 pb-4">
      <div className="yn-group" aria-live="polite">
        <h3 className="fact wrap-anywhere">
          <Link href={`/people/${personId}/medicines`} className="text-ink no-underline">
            {name}
          </Link>
        </h3>
        {written === null && (
          <p className="body yn-muted flex items-center gap-3">
            {/* One line is drawn at a time, and the button that was tapped matters more. */}
            <KolamMark isDrawing={!isSaving} size={28} />
            {calls.writing}
          </p>
        )}
        {written && (
          <p className="body wrap-anywhere" lang={language}>
            {written}
          </p>
        )}
        {phone && <p className="body-strong number hidden laptop:block">{phone}</p>}
        {hasFailed && <p className="body-strong">{calls.failed}</p>}
      </div>
      <div className="flex gap-5">
        {phone && (
          <a
            href={`tel:${phone}`}
            aria-label={callLabel}
            className={`${ROUND_BUTTON_CLASSES.main} laptop:hidden!`}
          >
            <Icon name="call" />
          </a>
        )}
        <button
          type="button"
          aria-label={calledLabel}
          disabled={isSaving}
          onClick={() => save("called", recordCall)}
          className={ROUND_BUTTON_CLASSES[phone ? "mainOnLaptop" : "main"]}
        >
          {isSaving && tapped === "called" ? (
            <KolamMark isDrawing size={28} />
          ) : (
            <Icon name="done" />
          )}
        </button>
        <button
          type="button"
          aria-label={calls.tomorrow}
          disabled={isSaving}
          onClick={() => save("tomorrow", remindTomorrow)}
          className={ROUND_BUTTON_CLASSES.second}
        >
          {isSaving && tapped === "tomorrow" ? (
            <KolamMark isDrawing size={28} />
          ) : (
            <Icon name="later" />
          )}
        </button>
      </div>
    </article>
  );
}

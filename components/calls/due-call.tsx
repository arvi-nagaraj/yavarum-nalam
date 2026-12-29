"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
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
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {phone && (
          <div className="w-full laptop:hidden">
            <a
              href={`tel:${phone}`}
              aria-label={callLabel}
              className="yn-btn yn-btn--wide body-strong"
            >
              <Icon name="call" size={22} />
              {calls.callWord}
            </a>
          </div>
        )}
        <Button
          icon="done"
          look="second"
          aria-label={calledLabel}
          disabled={isSaving}
          isWaiting={isSaving && tapped === "called"}
          onClick={() => save("called", recordCall)}
        >
          {calls.calledWord}
        </Button>
        <Button
          icon="later"
          look="quiet"
          aria-label={calls.tomorrow}
          disabled={isSaving}
          isWaiting={isSaving && tapped === "tomorrow"}
          onClick={() => save("tomorrow", remindTomorrow)}
        >
          {calls.tomorrowWord}
        </Button>
      </div>
    </article>
  );
}

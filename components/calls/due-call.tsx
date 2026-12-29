"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TimeInIndia } from "@/components/calls/time-in-india";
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
  /** "Your father". */
  relation: string | null;
  /** What the family last heard from them, to talk about. */
  lastNote: { text: string; source: string } | null;
};

/** Who to call today, in Sarvam's own words. The buttons work before those words arrive. */
export function DueCall(props: DueCallProps) {
  const { personId, name, phone, reminder, relation, lastNote } = props;
  const { calls, language, voice } = usePhrases();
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
    <article className="flex flex-col gap-2 laptop:grid laptop:grid-cols-[144px_minmax(0,1fr)] laptop:gap-x-5">
      <h3 className="fact flex min-w-0 flex-wrap items-baseline gap-x-2 wrap-anywhere laptop:flex-col">
        <Link
          href={`/people/${personId}/medicines`}
          className="flex items-center gap-1 text-ink no-underline"
        >
          {name}
          <span className="yn-muted">
            <Icon name="open" size={16} />
          </span>
        </Link>
        {relation && <span className="small yn-muted">{relation}</span>}
      </h3>
      <div className="flex flex-col gap-3">
        <div className="yn-group" aria-live="polite">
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
          {lastNote && (
            <p className="body pt-1 wrap-anywhere">
              {fill(voice.quote, { text: lastNote.text })}{" "}
              <span className="small yn-muted">{lastNote.source}</span>
            </p>
          )}
          <TimeInIndia />
          {hasFailed && <p className="body-strong">{calls.failed}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {phone && (
            // A phone gives it a whole row, so it is hard to miss.
            <a
              href={`tel:${phone}`}
              aria-label={callLabel}
              className="yn-btn yn-btn--wide body-strong laptop:w-auto!"
            >
              <Icon name="call" size={20} />
              {calls.callWord}
              <span className="hidden laptop:inline">{phone}</span>
            </a>
          )}
          <Button
            // Without a number to call, this is the main thing to do.
            look={phone ? "second" : "main"}
            aria-label={calledLabel}
            disabled={isSaving}
            isWaiting={isSaving && tapped === "called"}
            onClick={() => save("called", recordCall)}
          >
            {calls.calledWord}
          </Button>
          <Button
            look="second"
            aria-label={calls.tomorrow}
            disabled={isSaving}
            isWaiting={isSaving && tapped === "tomorrow"}
            onClick={() => save("tomorrow", remindTomorrow)}
          >
            {calls.tomorrowWord}
          </Button>
        </div>
      </div>
    </article>
  );
}

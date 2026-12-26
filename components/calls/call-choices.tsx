"use client";

import { useId, useState, useTransition } from "react";
import { Choice } from "@/components/ui/choice";
import { Icon } from "@/components/ui/icon";
import { InfoTip } from "@/components/ui/info-tip";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import { changeCallGap, pauseReminders } from "@/server/calls/call-actions";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import { CALL_GAPS } from "@/shared/schemas/call";

type CallChoicesProps = {
  people: { id: string; name: string; everyDays: number | null }[];
  isPaused: boolean;
};

/** Who to be reminded to call, and how often. Each change is saved at once. */
export function CallChoices({ people, isPaused }: CallChoicesProps) {
  const { calls } = usePhrases();
  const [hasFailed, setHasFailed] = useState(false);
  const [isSaving, startSaving] = useTransition();

  function save(change: () => Promise<boolean>) {
    startSaving(async () => setHasFailed(await change()));
  }

  return (
    <section className="flex flex-col gap-2 pt-4">
      <div className="flex items-center">
        <h2 className="fact">{calls.remindTitle}</h2>
        <InfoTip label={calls.aboutReminders} text={calls.remindText} />
      </div>
      <ul>
        {people.map(({ id, name, everyDays }) => (
          <PersonChoice
            key={id}
            id={id}
            name={name}
            everyDays={everyDays}
            isSaving={isSaving}
            onChange={(days) => save(() => changeCallGap(id, days))}
          />
        ))}
      </ul>
      <Choice
        type="checkbox"
        checked={isPaused}
        disabled={isSaving}
        onChange={(event) => {
          const { checked } = event.target;
          save(() => pauseReminders(checked));
        }}
      >
        {calls.pauseAll}
      </Choice>
      <div aria-live="polite">{hasFailed && <p className="body-strong">{calls.failed}</p>}</div>
    </section>
  );
}

type PersonChoiceProps = {
  id: string;
  name: string;
  everyDays: number | null;
  isSaving: boolean;
  onChange: (everyDays: number | null) => void;
};

function PersonChoice({ id, name, everyDays, isSaving, onChange }: PersonChoiceProps) {
  const { calls } = usePhrases();
  const selectId = useId();
  const calendarLabel = fill(calls.addToCalendar, { name });

  return (
    <li className="yn-split flex-wrap border-b border-line py-2">
      <label htmlFor={selectId} className="fact min-w-0 wrap-anywhere">
        {name}
      </label>
      <span className="ml-auto flex flex-none items-center gap-2">
        <span className="yn-field">
          <select
            id={selectId}
            className="body"
            value={everyDays ?? ""}
            disabled={isSaving}
            onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
          >
            <option value="">{calls.gaps.never}</option>
            {CALL_GAPS.map((days) => (
              <option key={days} value={days}>
                {calls.gaps[`days${days}`]}
              </option>
            ))}
          </select>
        </span>
        {/* The empty place keeps every list in line. */}
        <span className="flex size-(--tap-min) flex-none">
          {everyDays && (
            <a
              href={`/api/calendar/${id}`}
              aria-label={calendarLabel}
              className={`${ROUND_BUTTON_CLASSES.plain} ${TIP_ON_LEFT}`}
            >
              <Icon name="calendar" />
            </a>
          )}
        </span>
      </span>
    </li>
  );
}

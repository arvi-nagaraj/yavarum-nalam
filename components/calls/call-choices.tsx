"use client";

import { useId, useState, useTransition } from "react";
import { Choice } from "@/components/ui/choice";
import { Icon } from "@/components/ui/icon";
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
      <div>
        <h2 className="fact">{calls.remindersTitle}</h2>
        <p className="body yn-muted">{calls.remindText}</p>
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
      {/* With one person, Never does the same. Once paused, it stays, so it can be undone. */}
      {(people.length > 1 || isPaused) && (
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
      )}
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

  return (
    <li className="flex flex-col border-b border-line py-2">
      <div className="yn-split flex-wrap">
        <label htmlFor={selectId} className="body-strong min-w-0 wrap-anywhere">
          {fill(calls.call, { name })}
        </label>
        <span className="yn-field ml-auto flex-none">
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
      </div>
      {everyDays && (
        <a
          href={`/api/calendar/${id}`}
          aria-label={`${calls.addToCalendar}, ${name}`}
          className="body-strong flex min-h-tap-main items-center gap-3 self-start text-action no-underline"
        >
          <Icon name="calendar" size={22} />
          {calls.addToCalendar}
        </a>
      )}
    </li>
  );
}

"use client";

import { fill } from "@/shared/phrases/fill";
import { useState, useTransition, type SubmitEvent } from "react";
import { createNewPerson, prepareToSave, type NewPerson } from "@/components/family/new-person";
import { PersonFields } from "@/components/family/person-fields";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { addPeople } from "@/server/family/family-actions";
import { usePhrases } from "@/hooks/use-phrases";
import { MOST_NEW_PEOPLE } from "@/shared/schemas/family";

type Problem = Awaited<ReturnType<typeof addPeople>>;

type ReviewPeopleProps = {
  people: NewPerson[];
  onChange: (people: NewPerson[]) => void;
  onSayMore: () => void;
};

/** Everything here can be corrected, and nothing is saved until the button is tapped. */
export function ReviewPeople({ people, onChange, onSayMore }: ReviewPeopleProps) {
  const { setup, states } = usePhrases();
  const problemTexts: Record<Problem, string> = {
    phone: setup.phoneProblem,
    phone_taken: setup.phoneTaken,
    failed: `${states.errorTitle}. ${states.errorText}`,
  };
  const [hasAgreed, setHasAgreed] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isSaving, startSaving] = useTransition();

  function changePerson(id: string, change: Partial<NewPerson>) {
    onChange(people.map((person) => (person.id === id ? { ...person, ...change } : person)));
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem(null);
    startSaving(async () => {
      // The button is off until the box is ticked, so this is always true here.
      const result = await addPeople({ hasAgreed: true, people: prepareToSave(people) });
      setProblem(result);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
      <div className="grid gap-4 laptop:grid-cols-2 laptop:gap-x-7">
        {people.map((person, index) => (
          <PersonFields
            key={person.id}
            person={person}
            number={index + 1}
            onChange={(change) => changePerson(person.id, change)}
            onRemove={
              people.length > 1
                ? () => onChange(people.filter(({ id }) => id !== person.id))
                : undefined
            }
          />
        ))}
      </div>
      {people.length < MOST_NEW_PEOPLE && (
        <div className="flex flex-col items-start *:text-left laptop:flex-row laptop:gap-5">
          <Button
            look="link"
            icon="addPerson"
            onClick={() => onChange([...people, createNewPerson()])}
          >
            {setup.addAnother}
          </Button>
          <Button look="link" icon="ask" onClick={onSayMore}>
            {setup.sayMore}
          </Button>
        </div>
      )}
      <div className="yn-foot laptop:mt-5!">
        {problem && (
          <p role="alert" className="body-strong">
            {problemTexts[problem]}
          </p>
        )}
        <div className="flex flex-col gap-3 laptop:grid laptop:grid-cols-2 laptop:items-center laptop:gap-x-7">
          <Choice
            type="checkbox"
            required
            checked={hasAgreed}
            onChange={(event) => setHasAgreed(event.target.checked)}
          >
            {setup.agree}
          </Choice>
          <Button type="submit" isWide disabled={!hasAgreed || isSaving}>
            {isSaving
              ? setup.saving
              : people.length === 1
                ? setup.saveOne
                : fill(setup.save, { count: people.length })}
          </Button>
        </div>
      </div>
    </form>
  );
}

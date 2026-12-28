"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SelectField } from "@/components/ui/select-field";
import { savePersonDetails, type PersonDetailsProblem } from "@/server/family/save-person-details";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import {
  BLOOD_GROUPS,
  LONGEST_DETAIL_LETTERS,
  LONGEST_FULL_NAME_LETTERS,
  SEXES,
  type PersonDetails,
} from "@/shared/schemas/person-details";

type DetailsFormProps = { personId: string; name: string; saved: PersonDetails };

export function DetailsForm({ personId, name, saved }: DetailsFormProps) {
  const { details: words, setup } = usePhrases();
  const [details, setDetails] = useState(saved);
  // Kept as text, so a half-typed year isn't changed while someone types.
  const [birthYear, setBirthYear] = useState(saved.birth_year?.toString() ?? "");
  const [result, setResult] = useState<PersonDetailsProblem | "saved" | null>(null);
  const [isSaving, startSaving] = useTransition();

  function change(changes: Partial<PersonDetails>) {
    setResult(null);
    setDetails((current) => ({ ...current, ...changes }));
  }

  function save() {
    startSaving(async () => {
      const year = birthYear.trim() ? Number(birthYear) : null;
      const problem = await savePersonDetails(personId, { ...details, birth_year: year });
      setResult(problem ?? "saved");
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="flex flex-col gap-4"
    >
      <div className="grid gap-4 laptop:grid-cols-2 laptop:gap-x-7">
        {/* The first paper fills this in, so it can be wrong when that paper was someone else's. */}
        <Field
          label={setup.fullName}
          value={details.full_name ?? ""}
          maxLength={LONGEST_FULL_NAME_LETTERS}
          autoComplete="off"
          onChange={(event) => change({ full_name: event.target.value })}
        />
        <Field
          label={words.birthYear}
          value={birthYear}
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          onChange={(event) => {
            setResult(null);
            setBirthYear(event.target.value);
          }}
        />
        <SelectField
          label={words.sex}
          value={details.sex ?? ""}
          onChange={(event) =>
            change({ sex: SEXES.find((sex) => sex === event.target.value) ?? null })
          }
        >
          <option value="">{words.notFilled}</option>
          {SEXES.map((sex) => (
            <option key={sex} value={sex}>
              {words.sexes[sex]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label={words.bloodGroup}
          value={details.blood_group ?? ""}
          onChange={(event) =>
            change({
              blood_group: BLOOD_GROUPS.find((group) => group === event.target.value) ?? null,
            })
          }
        >
          <option value="">{words.notFilled}</option>
          {BLOOD_GROUPS.map((group) => (
            <option key={group} value={group}>
              {group}
            </option>
          ))}
        </SelectField>
        <Field
          label={words.allergies}
          value={details.allergies ?? ""}
          maxLength={LONGEST_DETAIL_LETTERS}
          autoComplete="off"
          onChange={(event) => change({ allergies: event.target.value })}
        />
        <Field
          label={words.conditions}
          value={details.conditions ?? ""}
          maxLength={LONGEST_DETAIL_LETTERS}
          autoComplete="off"
          onChange={(event) => change({ conditions: event.target.value })}
        />
      </div>
      <div aria-live="polite">
        {result && (
          <p className="body-strong">{result === "saved" ? words.saved : words.problems[result]}</p>
        )}
      </div>
      <div className="laptop:grid laptop:grid-cols-2 laptop:gap-x-7">
        <Button type="submit" isWide disabled={isSaving}>
          {isSaving ? words.saving : fill(words.save, { name })}
        </Button>
      </div>
    </form>
  );
}

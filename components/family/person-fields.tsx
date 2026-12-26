"use client";

import { useState } from "react";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { SelectField } from "@/components/ui/select-field";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import { RELATIONS } from "@/shared/relations";
import { LONGEST_FULL_NAME_LETTERS, LONGEST_NAME_LETTERS } from "@/shared/schemas/family";
import type { NewPerson } from "@/components/family/new-person";

type PersonFieldsProps = {
  person: NewPerson;
  number: number;
  onChange: (change: Partial<NewPerson>) => void;
  /** Missing when this is the only person, because the list can't be empty. */
  onRemove?: () => void;
};

export function PersonFields({ person, number, onChange, onRemove }: PersonFieldsProps) {
  const { relations, setup } = usePhrases();
  // A name that was heard must be seen, because prescriptions are matched by it.
  const [startsOpen] = useState(person.fullName !== "");
  const title = person.name.trim() || fill(setup.person, { number });

  return (
    <fieldset className="m-0 flex flex-col gap-3 border-0 border-b border-solid border-line p-0 pb-4">
      <legend className="sr-only">{title}</legend>
      <div className="grid grid-cols-2 items-end gap-3">
        <Field
          label={setup.personName}
          value={person.name}
          maxLength={LONGEST_NAME_LETTERS}
          required
          autoComplete="off"
          onChange={(event) => onChange({ name: event.target.value })}
        />
        <SelectField
          label={setup.relation}
          value={person.relation}
          required
          onChange={(event) => onChange({ relation: event.target.value as NewPerson["relation"] })}
        >
          <option value="" disabled>
            {setup.choose}
          </option>
          {RELATIONS.map((relation) => (
            <option key={relation} value={relation}>
              {relations[relation]}
            </option>
          ))}
          <option value="someone_else">{setup.someoneElse}</option>
        </SelectField>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-x-4">
        <details open={startsOpen} className="group min-w-0 flex-1">
          <summary className="yn-link body-strong gap-2">
            <span className="group-open:rotate-90">
              <Icon name="open" size={20} />
            </span>
            {setup.moreDetails}
          </summary>
          <div className="flex flex-col gap-3 pt-2">
            <Field
              label={setup.fullName}
              value={person.fullName}
              maxLength={LONGEST_FULL_NAME_LETTERS}
              autoComplete="off"
              onChange={(event) => onChange({ fullName: event.target.value })}
            />
            <Field
              label={setup.phone}
              type="tel"
              value={person.phone}
              maxLength={30}
              autoComplete="off"
              onChange={(event) => onChange({ phone: event.target.value })}
            />
          </div>
        </details>
        {onRemove && (
          <IconButton
            icon="remove"
            look="plain"
            label={fill(setup.removePerson, { name: title })}
            isTipOnLeft
            onClick={onRemove}
          />
        )}
      </div>
    </fieldset>
  );
}

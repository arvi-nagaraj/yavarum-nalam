"use client";

import { Choice } from "@/components/ui/choice";
import { Field } from "@/components/ui/field";
import { SelectField } from "@/components/ui/select-field";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import { FOODS, TIMES_OF_DAY, type MedicineDetails } from "@/shared/schemas/paper";

type MedicineFieldsProps = {
  medicine: MedicineDetails;
  showsMissing: boolean;
  onChange: (change: Partial<MedicineDetails>) => void;
};

export function MedicineFields({ medicine, showsMissing, onChange }: MedicineFieldsProps) {
  const { answers, check, medicines } = usePhrases();
  return (
    <>
      <Field
        label={check.medicineName}
        problem={showsMissing && !medicine.name.trim() ? check.missing.medicineName : null}
        value={medicine.name}
        maxLength={120}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onChange({ name: event.target.value })}
      />
      <Field
        label={check.strength}
        value={medicine.strength}
        maxLength={60}
        autoComplete="off"
        onChange={(event) => onChange({ strength: event.target.value })}
      />
      <fieldset className="m-0 border-0 p-0">
        <legend className="body">{check.whenToTake}</legend>
        {medicine.timesWritten && (
          <p className="body yn-muted">
            {fill(check.paperTimes, { times: medicine.timesWritten })}
          </p>
        )}
        <div className="grid grid-cols-2 gap-x-3">
          {TIMES_OF_DAY.map((time) => (
            <Choice
              key={time}
              type="checkbox"
              checked={medicine.times.includes(time)}
              onChange={(event) =>
                onChange({
                  // Kept in the order of the day, whichever was ticked first.
                  times: TIMES_OF_DAY.filter((other) =>
                    other === time ? event.target.checked : medicine.times.includes(other),
                  ),
                })
              }
            >
              <span className="inline-block first-letter:uppercase">{answers.times[time]}</span>
            </Choice>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 items-end gap-3">
        <SelectField
          label={check.food}
          value={medicine.food}
          onChange={(event) => onChange({ food: event.target.value as MedicineDetails["food"] })}
        >
          <option value="">{check.foodNotSaid}</option>
          {FOODS.map((food) => (
            <option key={food} value={food}>
              {medicines.food[food]}
            </option>
          ))}
        </SelectField>
        <Field
          label={check.days}
          value={medicine.days}
          inputMode="numeric"
          maxLength={3}
          autoComplete="off"
          onChange={(event) =>
            onChange({ days: event.target.value.replace(/\D/g, "").replace(/^0+/, "") })
          }
        />
      </div>
      <Field
        label={check.purpose}
        value={medicine.purpose}
        maxLength={120}
        autoComplete="off"
        onChange={(event) => onChange({ purpose: event.target.value })}
      />
      <Field
        label={check.usedOn}
        value={medicine.usedOn}
        maxLength={120}
        autoComplete="off"
        onChange={(event) => onChange({ usedOn: event.target.value })}
      />
    </>
  );
}

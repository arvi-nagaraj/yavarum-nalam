"use client";

import { namePaper } from "@/components/papers/describe-paper";
import { isOtherName, type PaperReview, type PersonChoice } from "@/components/papers/paper-review";
import { SelectField } from "@/components/ui/select-field";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import { removeTitle } from "@/shared/remove-title";

type WhosePaperProps = {
  review: PaperReview;
  people: PersonChoice[];
  onChoose: (personId: string) => void;
};

export function WhosePaper({ review, people, onChoose }: WhosePaperProps) {
  const phrases = usePhrases();
  const { check } = phrases;
  const { patientName, personId } = review;
  const person = people.find(({ id }) => id === personId);
  const nameOnPaper = removeTitle(patientName);

  return (
    <div className="flex flex-col gap-2">
      <SelectField
        label={check.whose}
        value={personId}
        onChange={(event) => onChoose(event.target.value)}
      >
        <option value="" disabled>
          {check.choose}
        </option>
        {people.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </SelectField>
      {patientName && (
        <p className="body yn-muted">
          {fill(check.paperSays, { paper: namePaper(review.type, phrases), name: patientName })}
        </p>
      )}
      {person && isOtherName(review, person) && (
        <div role="alert" className="yn-caution body-strong">
          {fill(check.otherName, { person: person.name, name: person.fullName ?? "" })}
        </div>
      )}
      {person && !person.fullName && nameOnPaper && (
        <p className="body yn-muted">
          {fill(check.rememberName, { person: person.name, name: nameOnPaper })}
        </p>
      )}
    </div>
  );
}

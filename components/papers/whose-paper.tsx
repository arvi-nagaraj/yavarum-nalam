import { namePaper } from "@/components/papers/describe-paper";
import { SelectField } from "@/components/ui/select-field";
import { couldBeSameName, removeTitle } from "@/shared/compare-names";
import { phrases } from "@/shared/phrases/en";
import type { PaperReview, PersonChoice } from "@/components/papers/paper-review";

const { check } = phrases;

type WhosePaperProps = {
  type: PaperReview["type"];
  patientName: string;
  people: PersonChoice[];
  personId: string;
  onChoose: (personId: string) => void;
};

export function WhosePaper({ type, patientName, people, personId, onChoose }: WhosePaperProps) {
  const person = people.find(({ id }) => id === personId);
  const nameOnPaper = removeTitle(patientName);
  const isOtherName =
    person?.fullName && nameOnPaper && !couldBeSameName(person.fullName, nameOnPaper);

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
        <p className="body yn-muted">{check.paperSays(namePaper(type), patientName)}</p>
      )}
      {isOtherName && (
        <div role="alert" className="yn-caution body-strong">
          {check.otherName(person.name, person.fullName ?? "")}
        </div>
      )}
      {person && !person.fullName && nameOnPaper && (
        <p className="body yn-muted">{check.rememberName(person.name, nameOnPaper)}</p>
      )}
    </div>
  );
}

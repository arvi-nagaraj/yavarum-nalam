import { Field } from "@/components/ui/field";
import { SelectField } from "@/components/ui/select-field";
import { phrases } from "@/shared/phrases/en";
import { READING_KINDS, type ResultDetails } from "@/shared/schemas/paper";

const { check, health } = phrases;

type ResultFieldsProps = {
  result: ResultDetails;
  showsMissing: boolean;
  onChange: (change: Partial<ResultDetails>) => void;
};

export function ResultFields({ result, showsMissing, onChange }: ResultFieldsProps) {
  return (
    <>
      <Field
        label={check.testName}
        problem={showsMissing && !result.label.trim() ? check.missing.testName : null}
        value={result.label}
        maxLength={120}
        autoComplete="off"
        onChange={(event) => onChange({ label: event.target.value })}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label={check.value}
          problem={showsMissing && !result.value.trim() ? check.missing.value : null}
          value={result.value}
          maxLength={60}
          autoComplete="off"
          onChange={(event) => onChange({ value: event.target.value })}
        />
        <Field
          label={check.unit}
          value={result.unit}
          maxLength={40}
          autoComplete="off"
          onChange={(event) => onChange({ unit: event.target.value })}
        />
      </div>
      <SelectField
        label={check.kind}
        problem={showsMissing && result.kind === "" ? check.sugarKind : null}
        value={result.kind}
        onChange={(event) => onChange({ kind: event.target.value as ResultDetails["kind"] })}
      >
        <option value="" disabled>
          {check.choose}
        </option>
        {READING_KINDS.map((kind) => (
          <option key={kind} value={kind}>
            {health.kinds[kind]}
          </option>
        ))}
      </SelectField>
    </>
  );
}

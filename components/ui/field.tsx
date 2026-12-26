import { useId, type ComponentProps } from "react";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  /** What is missing or wrong. Null when nothing is. */
  problem?: string | null;
};

export function Field({ label, problem, ...inputProps }: FieldProps) {
  const problemId = useId();

  return (
    <div className="yn-group">
      <label className="yn-field body" data-check={problem ? "" : undefined}>
        {label}
        <input
          className="body-strong"
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? problemId : undefined}
          {...inputProps}
        />
      </label>
      {problem && (
        <p id={problemId} className="body-strong">
          {problem}
        </p>
      )}
    </div>
  );
}

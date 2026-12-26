import { useId, type ComponentProps } from "react";

type SelectFieldProps = ComponentProps<"select"> & {
  label: string;
  /** What is missing. Null when nothing is. */
  problem?: string | null;
};

export function SelectField({ label, problem, ...selectProps }: SelectFieldProps) {
  const problemId = useId();

  return (
    <div className="yn-group">
      <label className="yn-field body">
        {label}
        <select
          className="body-strong"
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? problemId : undefined}
          {...selectProps}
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

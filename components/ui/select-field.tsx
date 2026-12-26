import type { ComponentProps } from "react";

export function SelectField({
  label,
  ...selectProps
}: ComponentProps<"select"> & { label: string }) {
  return (
    <label className="yn-field body">
      {label}
      <select className="body-strong" {...selectProps} />
    </label>
  );
}

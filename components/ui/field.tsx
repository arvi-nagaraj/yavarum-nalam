import type { ComponentProps } from "react";

export function Field({ label, ...inputProps }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="yn-field body">
      {label}
      <input className="body-strong" {...inputProps} />
    </label>
  );
}

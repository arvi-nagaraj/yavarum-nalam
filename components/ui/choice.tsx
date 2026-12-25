import type { ComponentProps } from "react";

export function Choice({ children, ...inputProps }: ComponentProps<"input">) {
  return (
    <label className="yn-choice body">
      <input type="radio" {...inputProps} />
      <span>{children}</span>
    </label>
  );
}
